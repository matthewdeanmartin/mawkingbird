//! Maintenance of one verified account's data in the shared archive.
use crate::archive_store::Archive;
use anyhow::{ensure, Result};
use rusqlite::{Connection, OptionalExtension, TransactionBehavior};
use serde::Serialize;
use std::{fs, path::Path, time::Duration};

// Children first. Identity and credential bindings also serve future collection.
const TABLES: &[&str] = &[
    "archive_post_analysis",
    "archive_post_count_snapshot",
    "archive_post_booster",
    "archive_post_booster_scan",
    "archive_post_source",
    "archive_read",
    "archive_interaction",
    "archive_relationship",
    "archive_seed",
    "archive_follow",
    "archive_follow_scan",
    "archive_cursor",
    "archive_collector_count",
    "archive_follower_snapshot",
    "archive_post",
    "archive_actor",
];

#[derive(Serialize, Debug, Default)]
#[serde(rename_all = "camelCase")]
pub struct Preview {
    rows: i64,
    posts: i64,
    profiles: i64,
    payload_bytes: i64,
    database_bytes: u64,
}

#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Outcome {
    deleted_rows: i64,
    before_bytes: u64,
    after_bytes: Option<u64>,
    compaction: &'static str,
}

fn disk_bytes(path: &Path) -> Result<u64> {
    let mut wal = path.as_os_str().to_owned();
    wal.push("-wal");
    let log = match fs::metadata(wal) {
        Ok(file) => file.len(),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => 0,
        Err(e) => return Err(e.into()),
    };
    Ok(fs::metadata(path)?.len() + log)
}

fn connect(path: &Path) -> Result<Connection> {
    drop(Archive::open(path)?);
    let db = Connection::open(path)?;
    db.busy_timeout(Duration::from_secs(5))?;
    db.execute_batch("PRAGMA foreign_keys=ON;")?;
    Ok(db)
}

fn identity(db: &Connection, handle: &str, origin: &str, remote: &str) -> Result<Option<i64>> {
    Ok(db
        .query_row(
            "SELECT i.id FROM archive_identity i JOIN archive_credential c ON c.identity_id=i.id
        WHERE c.handle=?1 AND i.provider='mastodon' AND i.origin=?2 AND i.remote_id=?3",
            [handle, origin, remote],
            |r| r.get(0),
        )
        .optional()?)
}

pub fn preview(path: &Path, handle: &str, origin: &str, remote: &str) -> Result<Preview> {
    let mut db = connect(path)?;
    let tx = db.transaction()?;
    let mut result = Preview {
        database_bytes: disk_bytes(path)?,
        ..Default::default()
    };
    if let Some(id) = identity(&tx, handle, origin, remote)? {
        for table in TABLES {
            let count = tx.query_row(
                &format!("SELECT count(*) FROM {table} WHERE identity_id=?1"),
                [id],
                |r| r.get::<_, i64>(0),
            )?;
            result.rows += count;
            match *table {
                "archive_post" => result.posts = count,
                "archive_actor" => result.profiles = count,
                _ => (),
            }
        }
        result.payload_bytes = payload_bytes(&tx, id)?;
    }
    Ok(result)
}

fn payload_bytes(db: &Connection, id: i64) -> Result<i64> {
    // Byte lengths of the principal stored values. SQLite pages, indexes,
    // and relational metadata are shared and cannot be assigned exactly.
    Ok(db.query_row("SELECT
          (SELECT coalesce(sum(length(cast(content AS blob))+coalesce(length(cast(raw_json AS blob)),0)
            +coalesce(length(cast(media_json AS blob)),0)+coalesce(length(cast(tags_json AS blob)),0)),0) FROM archive_post WHERE identity_id=?1)
          +(SELECT coalesce(sum(coalesce(length(cast(profile_json AS blob)),0)+length(cast(acct AS blob))+length(cast(display_name AS blob))),0) FROM archive_actor WHERE identity_id=?1)
          +(SELECT coalesce(sum(length(cast(result_json AS blob))),0) FROM archive_post_analysis WHERE identity_id=?1)",
          [id], |r| r.get(0))?)
}

fn compact(db: &Connection, path: &Path, free: Option<u64>) -> Result<&'static str> {
    let checkpoint = || {
        db.query_row("PRAGMA wal_checkpoint(TRUNCATE)", [], |r| {
            r.get::<_, i64>(0)
        })
    };
    if checkpoint()? != 0 {
        return Ok("busy");
    }
    let needed = fs::metadata(path)?.len().saturating_mul(2);
    if free.is_none_or(|bytes| bytes < needed) {
        return Ok("space");
    }
    db.execute_batch("VACUUM")?;
    Ok(if checkpoint()? == 0 {
        "complete"
    } else {
        "busy"
    })
}

pub fn purge(
    path: &Path,
    handle: &str,
    origin: &str,
    remote: &str,
    expected_rows: i64,
    expected_payload_bytes: i64,
) -> Result<Outcome> {
    let mut db = connect(path)?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let id = identity(&tx, handle, origin, remote)?
        .ok_or_else(|| anyhow::anyhow!("Archive account unavailable"))?;
    ensure!(
        payload_bytes(&tx, id)? == expected_payload_bytes,
        "Preview changed"
    );
    let before_bytes = disk_bytes(path)?;
    let mut deleted_rows = 0;
    for table in TABLES {
        deleted_rows +=
            tx.execute(&format!("DELETE FROM {table} WHERE identity_id=?1"), [id])? as i64;
    }
    ensure!(deleted_rows == expected_rows, "Preview changed");
    tx.commit()?;
    // Once deletion commits, even a failed VACUUM is a successful deletion.
    let compaction = compact(&db, path, fs2::available_space(path).ok()).unwrap_or("failed");
    drop(db);
    Ok(Outcome {
        deleted_rows,
        before_bytes,
        after_bytes: disk_bytes(path).ok(),
        compaction,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn archive_bridge_commands_are_granted_and_registered() {
        let bridge = include_str!("archive-maintenance.js");
        for name in ["archive_purge_preview", "archive_purge_confirm"] {
            assert!(bridge.contains(&format!("core.invoke('{name}'")));
            assert!(include_str!("../build.rs").contains(&format!("\"{name}\"")));
            assert!(include_str!("lib.rs").contains(&format!("archive::{name},")));
            let permission = format!("allow-{}", name.replace('_', "-"));
            let cap: serde_json::Value =
                serde_json::from_str(include_str!("../capabilities/main.json")).unwrap();
            assert!(cap["permissions"]
                .as_array()
                .unwrap()
                .iter()
                .any(|value| value == &permission));
        }
    }
    #[test]
    fn purge_reclaims_space_preserves_other_identity_and_reopens() -> Result<()> {
        let dir = tempfile::tempdir()?;
        let path = dir.path().join("archive.sqlite3");
        let origin = "https://example.com";
        let mut archive = Archive::open(&path)?;
        for (handle, id, content) in [
            ("a", "1", "large ".repeat(200_000)),
            ("b", "2", "other private post".into()),
        ] {
            archive.observe(
                handle,
                origin,
                "verify",
                &serde_json::json!({"id":id}).to_string(),
            )?;
            archive.observe(handle,origin,"home",&serde_json::json!([{"id":"123","created_at":"2026-01-01T00:00:00Z","visibility":"private","content":content,"account":{"id":"7","acct":"bird"}}]).to_string())?;
        }
        drop(archive);
        let backup = dir.path().join("archive.before-fixture.sqlite3");
        let source = connect(&path)?;
        let mut backup_db = Connection::open(&backup)?;
        rusqlite::backup::Backup::new(&source, &mut backup_db)?.run_to_completion(
            128,
            Duration::ZERO,
            None,
        )?;
        drop(backup_db);
        drop(source);
        let before = preview(&path, "a", origin, "1")?;
        assert!(before.payload_bytes > 1_000_000 && before.posts == 1);
        assert!(purge(&path, "a", origin, "2", before.rows, before.payload_bytes).is_err());
        let other = preview(&path, "b", origin, "2")?;
        assert!(purge(
            &path,
            "a",
            origin,
            "1",
            before.rows + 1,
            before.payload_bytes
        )
        .is_err());
        let outcome = purge(&path, "a", origin, "1", before.rows, before.payload_bytes)?;
        assert_eq!(outcome.deleted_rows, before.rows);
        assert_eq!(outcome.compaction, "complete");
        assert!(outcome.after_bytes.unwrap() < outcome.before_bytes);
        assert_eq!(preview(&path, "a", origin, "1")?.rows, 0);
        assert_eq!(
            preview(&path, "b", origin, "2")?.payload_bytes,
            other.payload_bytes
        );
        let db = connect(&path)?;
        let owned_tables = db.prepare("SELECT name FROM sqlite_schema s WHERE type='table'
            AND name != 'archive_credential' AND EXISTS(SELECT 1 FROM pragma_table_info(s.name) WHERE name='identity_id')")?
            .query_map([], |r| r.get::<_,String>(0))?.collect::<rusqlite::Result<std::collections::BTreeSet<_>>>()?;
        assert_eq!(
            owned_tables,
            TABLES.iter().map(|name| name.to_string()).collect()
        );
        assert_eq!(preview(&backup, "a", origin, "1")?.posts, 1);
        assert_eq!(compact(&db, &path, Some(0))?, "space");
        assert_eq!(
            db.query_row(
                "SELECT count(*) FROM archive_post_fts WHERE archive_post_fts MATCH 'large'",
                [],
                |r| r.get::<_, i64>(0)
            )?,
            0
        );
        Ok(())
    }
}

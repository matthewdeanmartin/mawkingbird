//! Local connectors: programs on this computer that speak the Mawkingbird
//! connector protocol (mawkingbird `connector/PROTOCOL.md`) on loopback.
//!
//! The webview cannot reach 127.0.0.1, so its connector calls cross here. This
//! forwards exactly one shape: a JSON POST to one of the five
//! `ConnectorService` methods on a loopback port the user paired. No other
//! host, path, method or header, no proxy (a system proxy would see the token
//! and could not reach loopback anyway) and no redirects.
use crate::public_mastodon::{failure, Failure, PublicResponse};
use std::collections::BTreeMap;
use std::time::Duration;
use tokio::sync::Semaphore;
use url::{Host, Url};

static REQUESTS: Semaphore = Semaphore::const_new(4);

const SERVICE: &str = "mawkingbird.connector.v1.ConnectorService";
const METHODS: [&str; 5] = [
    "GetInfo",
    "GetTimeline",
    "GetAccount",
    "ListAccountPosts",
    "GetPost",
];
const MAX_REQUEST_BYTES: usize = 64 * 1024;
const MAX_RESPONSE_BYTES: usize = 8 * 1024 * 1024;
const TIMEOUT: Duration = Duration::from_secs(15);

fn denied() -> Failure {
    failure("policy", "This connector request is not supported.")
}

/// The method URL on a paired loopback base, or a refusal.
fn target(base: &str, method: &str) -> Result<Url, Failure> {
    if base.len() > 64 || !METHODS.contains(&method) {
        return Err(denied());
    }
    let url = Url::parse(base).map_err(|_| denied())?;
    let loopback = match url.host() {
        Some(Host::Ipv4(ip)) => ip.is_loopback(),
        Some(Host::Ipv6(ip)) => ip.is_loopback(),
        Some(Host::Domain(name)) => name.eq_ignore_ascii_case("localhost"),
        None => false,
    };
    if url.scheme() != "http"
        || !loopback
        || url.port().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
        || !matches!(url.path(), "" | "/")
    {
        return Err(denied());
    }
    url.join(&format!("/{SERVICE}/{method}"))
        .map_err(|_| denied())
}

fn valid_token(token: &str) -> bool {
    !token.is_empty() && token.len() <= 512 && !token.chars().any(|c| c.is_control() || c == ' ')
}

fn valid_body(body: &str) -> bool {
    body.len() <= MAX_REQUEST_BYTES
        && serde_json::from_str::<serde_json::Value>(body).is_ok_and(|v| v.is_object())
}

#[tauri::command]
pub async fn local_connector_call(
    url: String,
    token: String,
    method: String,
    body: String,
) -> Result<PublicResponse, Failure> {
    let target = target(&url, &method)?;
    if !valid_token(&token) || !valid_body(&body) {
        return Err(denied());
    }
    let _permit = REQUESTS
        .try_acquire()
        .map_err(|_| failure("busy", "Too many connector requests."))?;
    let client = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(TIMEOUT)
        .build()
        .map_err(|_| failure("network", "Could not start the connector client."))?;
    let mut response = client
        .post(target)
        .header("Authorization", format!("Bearer {token}"))
        .header("Content-Type", "application/json")
        .header("Connect-Protocol-Version", "1")
        .body(body)
        .send()
        .await
        .map_err(|e| {
            if e.is_timeout() {
                failure("timeout", "The connector took too long to answer.")
            } else {
                failure("network", "Could not reach the connector.")
            }
        })?;
    let status = response.status().as_u16();
    if response.status().is_redirection() {
        return Err(failure("policy", "Connector redirects are blocked."));
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|_| failure("network", "The connector stopped answering."))?
    {
        if bytes.len() + chunk.len() > MAX_RESPONSE_BYTES {
            return Err(failure("protocol", "The connector sent too much data."));
        }
        bytes.extend_from_slice(&chunk);
    }
    let body = String::from_utf8(bytes)
        .map_err(|_| failure("protocol", "The connector sent something that is not text."))?;
    Ok(PublicResponse {
        status,
        headers: BTreeMap::new(),
        body,
    })
}

#[cfg(test)]
mod tests {
    use super::{target, valid_body, valid_token};

    #[test]
    fn only_paired_loopback_methods() {
        assert_eq!(
            target("http://127.0.0.1:7460", "GetTimeline").unwrap().as_str(),
            "http://127.0.0.1:7460/mawkingbird.connector.v1.ConnectorService/GetTimeline"
        );
        assert!(target("http://localhost:9000/", "GetInfo").is_ok());
        assert!(target("http://[::1]:7460", "GetPost").is_ok());
        for (base, method) in [
            ("http://127.0.0.1:7460", "DeleteEverything"),
            ("http://127.0.0.1:7460", "GetInfo/../x"),
            ("https://127.0.0.1:7460", "GetInfo"),
            ("http://127.0.0.1", "GetInfo"),
            ("http://192.168.1.4:7460", "GetInfo"),
            ("http://connector.local:7460", "GetInfo"),
            ("http://localhost.evil.example:7460", "GetInfo"),
            ("http://user:pw@127.0.0.1:7460", "GetInfo"),
            ("http://127.0.0.1:7460/other", "GetInfo"),
            ("http://127.0.0.1:7460/?q=1", "GetInfo"),
            ("http://127.0.0.1:7460/#f", "GetInfo"),
            ("file:///etc/passwd", "GetInfo"),
        ] {
            assert!(target(base, method).is_err(), "{base} {method}");
        }
    }

    #[test]
    fn token_and_body_shapes() {
        assert!(valid_token("abc123"));
        for bad in ["", "a b", "a\nb", &"x".repeat(513)] {
            assert!(!valid_token(bad), "{bad:?}");
        }
        assert!(valid_body("{}"));
        assert!(valid_body(r#"{"cursor":"x","limit":20}"#));
        for bad in ["", "[]", "1", "not json", &format!("{{\"a\":\"{}\"}}", "x".repeat(70_000))] {
            assert!(!valid_body(bad));
        }
    }
}

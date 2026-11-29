//! Anonymous Radio search and recording metadata. Media bytes use the player.
use url::Url;

fn item_id(s: &str) -> bool {
    !s.is_empty()
        && s.len() <= 256
        && s != "."
        && s != ".."
        && s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
}

pub(crate) fn catalogue_url(raw: &str) -> Option<Url> {
    if raw.len() > 4096 || raw.chars().any(char::is_control) {
        return None;
    }
    let url = Url::parse(raw).ok()?;
    if url.scheme() != "https"
        || !url.username().is_empty()
        || url.password().is_some()
        || url.port().is_some()
        || url.fragment().is_some()
    {
        return None;
    }
    let segments: Vec<_> = url.path().trim_matches('/').split('/').collect();
    // Every parameter below belongs to one of the shared client's seven request shapes.
    let allowed: &[&str] = match (url.host_str()?, segments.as_slice()) {
        ("www.loc.gov", ["audio"]) => &["q", "fo", "c", "sp", "fa", "at"],
        ("www.loc.gov", ["item", ids @ ..])
            if !ids.is_empty() && ids.iter().all(|s| item_id(s)) =>
        {
            &["fo", "at"]
        }
        ("archive.org", ["advancedsearch.php"]) => &["q", "fl[]", "rows", "page", "output"],
        ("archive.org", ["metadata", id, "files"]) if item_id(id) => &[],
        ("api.openverse.org", ["v1", "audio"]) => &["q", "page_size", "page"],
        ("api.audius.co", ["v1", "tracks", "search"]) => &["query", "limit", "offset", "app_name"],
        ("commons.wikimedia.org", ["w", "api.php"]) => &[
            "action",
            "format",
            "origin",
            "generator",
            "gsrsearch",
            "gsrnamespace",
            "gsrlimit",
            "gsroffset",
            "prop",
            "iiprop",
            "iiextmetadatafilter",
        ],
        _ => return None,
    };
    let mut seen = std::collections::BTreeSet::new();
    for (key, value) in url.query_pairs() {
        if !allowed.contains(&key.as_ref()) || (!seen.insert(key.to_string()) && key != "fl[]") {
            return None;
        }
        let valid = match key.as_ref() {
            "q" | "query" | "gsrsearch" => {
                !value.is_empty() && value.len() <= 1024 && !value.chars().any(char::is_control)
            }
            "action" => value == "query",
            "fo" | "format" | "output" => value == "json",
            "origin" => value == "*",
            "generator" => value == "search",
            "prop" => value == "imageinfo",
            "gsrnamespace" => value == "6",
            "iiprop" => value == "url|extmetadata",
            "iiextmetadatafilter" => value == "LicenseShortName|Artist|DateTimeOriginal",
            "fa" => value == "online-format:audio",
            "at" => matches!(value.as_ref(), "results,pagination" | "item,resources"),
            "fl[]" => matches!(
                value.as_ref(),
                "identifier" | "title" | "creator" | "date" | "licenseurl"
            ),
            "c" | "rows" | "page_size" | "limit" | "gsrlimit" => {
                value.parse::<u8>().is_ok_and(|v| (1..=50).contains(&v))
            }
            "page" | "sp" | "gsroffset" | "offset" => value.parse::<u32>().is_ok(),
            "app_name" => value == "mawkingbird",
            _ => false,
        };
        if !valid {
            return None;
        }
    }
    if seen.len() != allowed.len() {
        return None;
    }
    Some(url)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn permits_the_seven_catalogue_reads() {
        for url in [
            "https://www.loc.gov/audio/?q=bird&fo=json&c=20&sp=1&fa=online-format:audio&at=results,pagination",
            "https://www.loc.gov/item/podcasts/2021/bird/?fo=json&at=item,resources",
            "https://archive.org/advancedsearch.php?q=birds&fl[]=title&fl[]=identifier&rows=20&page=1&output=json",
            "https://archive.org/metadata/bird-1/files",
            "https://api.openverse.org/v1/audio/?q=bird&page_size=20&page=1",
            "https://api.audius.co/v1/tracks/search?query=bird&limit=20&offset=0&app_name=mawkingbird",
            "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=bird&gsrnamespace=6&gsrlimit=20&gsroffset=0&prop=imageinfo&iiprop=url%7Cextmetadata&iiextmetadatafilter=LicenseShortName%7CArtist%7CDateTimeOriginal",
        ] { assert!(catalogue_url(url).is_some(),"{url}"); }
    }
    #[test]
    fn rejects_credentials_callbacks_other_hosts_and_other_actions() {
        for url in [
            "https://api.openverse.org/v1/audio/?q=a&q=b&page_size=20&page=1",
            "https://api.openverse.org/v1/audio/?q=a&page_size=200&page=1",
            "https://api.openverse.org/v1/audio/?q=a&page_size=20&page=1&callback=example",
            "https://anonymous@archive.org/metadata/bird/files",
            "https://archive.org.example/metadata/bird/files",
            "https://commons.wikimedia.org/w/api.php?action=edit",
            "https://archive.org/download/bird/file.mp3",
        ] {
            assert!(catalogue_url(url).is_none(), "{url}");
        }
    }
}

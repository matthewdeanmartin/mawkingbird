//! AT Protocol OAuth, with SDK-managed proofs and an OS-only session store.
use crate::{
    diagnostics::record,
    public_mastodon::{client_for, failure, Failure, PublicResponse},
    social,
};
use atrium_api::{
    agent::{Configure, SessionManager},
    types::string::Did,
};
use atrium_common::store::Store;
use atrium_identity::{
    did::{CommonDidResolver, CommonDidResolverConfig},
    handle::{AppViewHandleResolver, AppViewHandleResolverConfig},
};
use atrium_oauth::{
    store::{
        session::{MemorySessionStore, Session, SessionStore},
        state::MemoryStateStore,
    },
    AtprotoLocalhostClientMetadata, AuthorizeOptions, KnownScope, OAuthClient, OAuthClientConfig,
    OAuthResolverConfig, Scope,
};
use atrium_xrpc::{
    http::{Method, Request, Response},
    HttpClient, InputDataOrBytes, OutputDataOrBytes, XrpcClient, XrpcRequest,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::BTreeMap,
    sync::{Arc, Mutex},
    time::Duration,
};
use tauri_plugin_opener::OpenerExt;
use tokio::sync::Semaphore;

pub static ACCOUNT_LOCK: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());
static LOGIN: Semaphore = Semaphore::const_new(1);
static REQUESTS: Semaphore = Semaphore::const_new(24);
type BoxError = Box<dyn std::error::Error + Send + Sync>;
fn safe_error(message: &'static str) -> BoxError {
    std::io::Error::other(message).into()
}
fn sdk_error(_: impl std::fmt::Display) -> Failure {
    failure("oauth", "Bluesky OAuth failed. Retry sign-in; see Help > Open logs for the failing step and HTTP status.")
}

#[derive(Clone, Default)]
pub struct SafeHttp {
    pending: Arc<Mutex<Option<String>>>,
}
impl HttpClient for SafeHttp {
    async fn send_http(&self, request: Request<Vec<u8>>) -> Result<Response<Vec<u8>>, BoxError> {
        let url = social::target(&request.uri().to_string())
            .map_err(|_| safe_error("OAuth destination blocked"))?;
        let image_upload =
            url.path() == "/xrpc/com.atproto.repo.uploadBlob" && request.method() == Method::POST;
        let limit = if image_upload { 1_000_000 } else { 65536 };
        if request.body().len() > limit || !matches!(*request.method(), Method::GET | Method::POST)
        {
            return Err(safe_error("OAuth request blocked"));
        }
        // The SDK generates the PAR state. Keep it in Rust for strict loopback filtering.
        let pairs: Vec<_> = url::form_urlencoded::parse(if image_upload {
            &[]
        } else {
            request.body().as_slice()
        })
        .collect();
        if pairs.iter().any(|(k, _)| k == "code_challenge") {
            if let Some((_, state)) = pairs.iter().find(|(k, _)| k == "state") {
                *self.pending.lock().unwrap() = Some(state.to_string());
            }
        }
        let result = tokio::time::timeout(Duration::from_secs(15), async {
            let client = client_for(&url)
                .await
                .map_err(|_| safe_error("OAuth DNS/network policy failed"))?;
            let (parts, bytes) = request.into_parts();
            let mut response = client
                .request(parts.method, url)
                .headers(parts.headers)
                .body(bytes)
                .send()
                .await
                .map_err(|_| safe_error("OAuth HTTPS request failed"))?;
            let status = response.status();
            record("bluesky_http", "response", Some(status.as_u16()));
            if status.is_redirection()
                || response
                    .content_length()
                    .is_some_and(|n| n > 4 * 1024 * 1024)
            {
                return Err(safe_error("OAuth redirect or size rejected"));
            }
            let mut out = Response::builder().status(status);
            *out.headers_mut().unwrap() = response.headers().clone();
            let mut bytes = Vec::new();
            while let Some(chunk) = response
                .chunk()
                .await
                .map_err(|_| safe_error("OAuth response interrupted"))?
            {
                if bytes.len() + chunk.len() > 4 * 1024 * 1024 {
                    return Err(safe_error("OAuth response too large"));
                }
                bytes.extend_from_slice(&chunk);
            }
            out.body(bytes)
                .map_err(|_| safe_error("OAuth response invalid"))
        })
        .await
        .map_err(|_| safe_error("OAuth request timed out"))?;
        if result.is_err() {
            record("bluesky_http", "failed", None);
        }
        result
    }
}

#[derive(Serialize, Deserialize)]
struct Credential {
    redirect: String,
    session: Session,
}
#[derive(Clone)]
struct OsStore {
    handle: String,
    redirect: String,
    memory: MemorySessionStore,
}
impl Store<Did, Session> for OsStore {
    type Error = std::io::Error;
    async fn get(&self, key: &Did) -> Result<Option<Session>, Self::Error> {
        self.memory
            .get(key)
            .await
            .map_err(|_| std::io::Error::other("Session lookup failed"))
    }
    async fn set(&self, key: Did, value: Session) -> Result<(), Self::Error> {
        if key != value.token_set.sub {
            return Err(std::io::Error::other("Session subject mismatch"));
        }
        social::save(
            &self.handle,
            &Credential {
                redirect: self.redirect.clone(),
                session: value.clone(),
            },
        )
        .map_err(|_| std::io::Error::other("OS session persistence failed"))?;
        self.memory
            .set(key, value)
            .await
            .map_err(|_| std::io::Error::other("Session update failed"))
    }
    async fn del(&self, key: &Did) -> Result<(), Self::Error> {
        self.memory
            .del(key)
            .await
            .map_err(|_| std::io::Error::other("Session removal failed"))
    }
    async fn clear(&self) -> Result<(), Self::Error> {
        self.memory
            .clear()
            .await
            .map_err(|_| std::io::Error::other("Session removal failed"))
    }
}
impl SessionStore for OsStore {}
type Client = OAuthClient<
    MemoryStateStore,
    OsStore,
    CommonDidResolver<SafeHttp>,
    AppViewHandleResolver<SafeHttp>,
    SafeHttp,
>;
const REPORT_SCOPE: &str = "rpc:com.atproto.moderation.createReport?aud=*";
fn login_scopes() -> Vec<Scope> {
    vec![
        Scope::Known(KnownScope::Atproto),
        Scope::Known(KnownScope::TransitionGeneric),
        Scope::Known(KnownScope::TransitionChatBsky),
        Scope::Unknown(REPORT_SCOPE.into()),
    ]
}
fn client(store: OsStore, http: SafeHttp) -> Result<Client, Failure> {
    let shared = Arc::new(http.clone());
    OAuthClient::new(OAuthClientConfig {
        client_metadata: AtprotoLocalhostClientMetadata {
            redirect_uris: Some(vec![store.redirect.clone()]),
            scopes: Some(login_scopes()),
        },
        keys: None,
        state_store: MemoryStateStore::default(),
        session_store: store,
        resolver: OAuthResolverConfig {
            did_resolver: CommonDidResolver::new(CommonDidResolverConfig {
                plc_directory_url: "https://plc.directory".into(),
                http_client: shared.clone(),
            }),
            handle_resolver: AppViewHandleResolver::new(AppViewHandleResolverConfig {
                service_url: "https://public.api.bsky.app".into(),
                http_client: shared,
            }),
            authorization_server_metadata: Default::default(),
            protected_resource_metadata: Default::default(),
        },
        http_client: http,
    })
    .map_err(sdk_error)
}

async fn login(app: tauri::AppHandle, identifier: String) -> Result<Value, Failure> {
    if identifier.len() > 2048 || identifier.chars().any(char::is_control) {
        return Err(failure("policy", "Invalid Bluesky identifier."));
    }
    let (listener, redirect) = social::listener().await?;
    let handle = format!("native-bluesky:{}", social::random());
    let mut pending = social::PendingCredential(handle.clone(), false);
    let store = OsStore {
        handle: handle.clone(),
        redirect,
        memory: MemorySessionStore::default(),
    };
    let http = SafeHttp::default();
    let client = client(store.clone(), http.clone())?;
    record("bluesky_login", "discovery_par", None);
    let authorize = client
        .authorize(
            identifier,
            AuthorizeOptions {
                scopes: login_scopes(),
                ..Default::default()
            },
        )
        .await
        .map_err(sdk_error)?;
    let authorize = social::target(&authorize)?;
    let state = http
        .pending
        .lock()
        .unwrap()
        .clone()
        .ok_or_else(|| failure("oauth", "Bluesky provider did not complete PAR."))?;
    app.opener()
        .open_url(authorize.as_str(), None::<&str>)
        .map_err(|_| failure("browser", "Could not open the system browser."))?;
    record("bluesky_login", "browser_waiting", None);
    let query = social::callback(listener, "state", &state).await?;
    if url::form_urlencoded::parse(query.as_bytes()).any(|(k, _)| k == "error") {
        return Err(failure("cancelled", "Bluesky sign-in was declined."));
    }
    let params = serde_html_form::from_str(&query).map_err(sdk_error)?;
    record("bluesky_login", "callback_exchange", None);
    let (session, _) = client.callback(params).await.map_err(sdk_error)?;
    let did = session
        .did()
        .await
        .ok_or_else(|| failure("oauth", "Bluesky returned no identity."))?;
    let profile = session
        .send_xrpc::<_, Value, Value, Value>(&XrpcRequest {
            method: Method::GET,
            nsid: "app.bsky.actor.getProfile".into(),
            parameters: Some(vec![("actor", did.as_str())]),
            input: None,
            encoding: None,
        })
        .await
        .map_err(sdk_error)?;
    let OutputDataOrBytes::Data(profile) = profile else {
        return Err(failure("response", "Bluesky returned an invalid profile."));
    };
    // SDK verifies the token subject's DID document/PDS/issuer before creating session.
    if profile["did"].as_str() != Some(did.as_str()) {
        return Err(failure(
            "response",
            "Bluesky profile identity did not match the authorized account.",
        ));
    }
    pending.1 = true;
    Ok(
        json!({ "nativeHandle": handle, "profile": { "service": session.base_uri(), "did": did.as_str(), "handle": profile["handle"], "displayName": profile["displayName"], "avatar": profile["avatar"] } }),
    )
}
#[tauri::command]
pub async fn bluesky_login(app: tauri::AppHandle, identifier: String) -> Result<Value, Failure> {
    let _permit = LOGIN
        .try_acquire()
        .map_err(|_| failure("busy", "Bluesky sign-in is already open."))?;
    let result = tokio::time::timeout(Duration::from_secs(300), login(app, identifier))
        .await
        .unwrap_or_else(|_| {
            Err(failure(
                "timeout",
                "Bluesky sign-in timed out; start again.",
            ))
        });
    record(
        "bluesky_login",
        result
            .as_ref()
            .map(|_| "complete")
            .unwrap_or_else(|e| e.kind),
        None,
    );
    result
}

fn writable_collection(collection: Option<&str>) -> bool {
    matches!(
        collection,
        Some(
            "app.bsky.feed.like"
                | "app.bsky.feed.repost"
                | "app.bsky.feed.post"
                | "app.bsky.graph.follow"
                | "app.bsky.graph.block"
                | "app.bsky.graph.list"
                | "app.bsky.graph.listitem"
                | "app.bsky.graph.starterpack"
                | "app.bsky.graph.referencelistoptout"
                | "app.bsky.feed.threadgate"
                | "app.bsky.feed.postgate"
                | "app.bsky.graph.listblock"
        )
    )
}

fn batch_write(value: &Value) -> bool {
    if !value.is_object() || !writable_collection(value["collection"].as_str()) {
        return false;
    }
    let key = value["rkey"].as_str();
    if key.is_some_and(|k| {
        k.is_empty()
            || k.len() > 512
            || k == "."
            || k == ".."
            || !k
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"._~:-".contains(&b))
    }) {
        return false;
    }
    match value["$type"].as_str() {
        Some("com.atproto.repo.applyWrites#delete") => {
            key.is_some() && value.get("value").is_none()
        }
        Some("com.atproto.repo.applyWrites#create" | "com.atproto.repo.applyWrites#update") => {
            (value["$type"] != "com.atproto.repo.applyWrites#update" || key.is_some())
                && value["value"].is_object()
                && value["value"]["$type"].as_str() == value["collection"].as_str()
        }
        _ => false,
    }
}

fn operation(
    url: &url::Url,
    method: &str,
    body: &Option<Value>,
    did: Option<&str>,
) -> Result<String, Failure> {
    let nsid = url.path().strip_prefix("/xrpc/").unwrap_or("");
    let read = matches!(
        nsid,
        "app.bsky.feed.getTimeline"
            | "app.bsky.feed.getAuthorFeed"
            | "app.bsky.feed.getPostThread"
            | "app.bsky.feed.getPosts"
            | "app.bsky.feed.getLikes"
            | "app.bsky.feed.getQuotes"
            | "app.bsky.feed.getRepostedBy"
            | "app.bsky.feed.getActorLikes"
            | "app.bsky.feed.searchPosts"
            | "app.bsky.actor.getProfile"
            | "app.bsky.actor.getProfiles"
            | "app.bsky.actor.searchActors"
            | "app.bsky.actor.searchActorsTypeahead"
            | "app.bsky.actor.getPreferences"
            | "app.bsky.actor.getSuggestions"
            | "app.bsky.feed.getActorFeeds"
            | "app.bsky.feed.getFeedGenerators"
            | "app.bsky.feed.getFeedGenerator"
            | "app.bsky.feed.getSuggestedFeeds"
            | "app.bsky.feed.getFeed"
            | "app.bsky.feed.getListFeed"
            | "app.bsky.graph.getList"
            | "app.bsky.graph.getLists"
            | "app.bsky.graph.getStarterPack"
            | "app.bsky.graph.getActorStarterPacks"
            | "app.bsky.graph.getListsWithMembership"
            | "app.bsky.graph.getListMutes"
            | "app.bsky.graph.getListBlocks"
            | "app.bsky.bookmark.getBookmarks"
            | "app.bsky.graph.getFollows"
            | "app.bsky.graph.getFollowers"
            | "app.bsky.graph.getSuggestedFollowsByActor"
            | "app.bsky.graph.getRelationships"
            | "app.bsky.graph.getBlocks"
            | "app.bsky.graph.getMutes"
            | "app.bsky.notification.listNotifications"
            | "app.bsky.notification.getUnreadCount"
            | "app.bsky.labeler.getServices"
            | "app.bsky.unspecced.getPopularFeedGenerators"
            | "app.bsky.unspecced.getTrendingTopics"
            | "app.bsky.unspecced.getTrends"
            | "com.atproto.identity.resolveHandle"
            | "com.atproto.repo.getRecord"
            | "com.atproto.repo.listRecords"
    );
    let private_read = matches!(
        nsid,
        "app.bsky.draft.getDrafts"
            | "app.bsky.contact.getSyncStatus"
            | "app.bsky.contact.getMatches"
    );
    if method == "GET" && body.is_none() && (read || (private_read && did.is_some())) {
        return Ok(nsid.into());
    }
    if method == "POST" && did.is_some() && url.query().is_none() {
        if let Some(body) = body
            .as_ref()
            .filter(|b| b.is_object() && b.to_string().len() <= 65536)
        {
            if matches!(
                nsid,
                "app.bsky.notification.updateSeen"
                    | "app.bsky.draft.createDraft"
                    | "app.bsky.draft.updateDraft"
                    | "app.bsky.draft.deleteDraft"
                    | "app.bsky.contact.startPhoneVerification"
                    | "app.bsky.contact.verifyPhone"
                    | "app.bsky.contact.importContacts"
                    | "app.bsky.contact.dismissMatch"
                    | "app.bsky.contact.removeData"
                    | "com.atproto.moderation.createReport"
                    | "app.bsky.graph.muteActor"
                    | "app.bsky.graph.unmuteActor"
                    | "app.bsky.graph.muteActorList"
                    | "app.bsky.graph.unmuteActorList"
                    | "app.bsky.graph.muteThread"
                    | "app.bsky.graph.unmuteThread"
                    | "app.bsky.bookmark.createBookmark"
                    | "app.bsky.bookmark.deleteBookmark"
            ) {
                return Ok(nsid.into());
            }
            if nsid == "app.bsky.actor.putPreferences" && body["preferences"].is_array() {
                return Ok(nsid.into());
            }
            if nsid == "com.atproto.repo.putRecord"
                && body["repo"].as_str() == did
                && body["rkey"] == "self"
                && matches!(
                    body["collection"].as_str(),
                    Some("app.bsky.actor.profile" | "chat.bsky.actor.declaration")
                )
                && body["record"]["$type"] == body["collection"]
            {
                return Ok(nsid.into());
            }
            if nsid == "com.atproto.repo.applyWrites"
                && body["repo"].as_str() == did
                && body["writes"].as_array().is_some_and(|writes| {
                    !writes.is_empty() && writes.len() <= 200 && writes.iter().all(batch_write)
                })
            {
                return Ok(nsid.into());
            }
            if matches!(
                nsid,
                "com.atproto.repo.createRecord"
                    | "com.atproto.repo.deleteRecord"
                    | "com.atproto.repo.putRecord"
            ) && body["repo"].as_str() == did
                && writable_collection(body["collection"].as_str())
            {
                return Ok(nsid.into());
            }
        }
    }
    Err(failure(
        "policy",
        "This Bluesky operation is not supported by native transport. See Help > Open logs.",
    ))
}
// The PDS receives the OAuth request. Only the named service for this NSID
// may appear in the SDK proxy header; an arbitrary header never crosses IPC.
fn service_route(
    nsid: &str,
    method: &str,
    selector: Option<&str>,
) -> Result<Option<(Did, String)>, Failure> {
    let denied = || failure("policy", "Invalid Bluesky service selection.");
    let required = match (method, nsid) {
        (
            "GET",
            "chat.bsky.convo.getConvoForMembers"
            | "chat.bsky.convo.getConvoMembers"
            | "chat.bsky.convo.getLog"
            | "chat.bsky.convo.getMessages"
            | "chat.bsky.convo.listConvos"
            | "chat.bsky.group.getJoinLinkPreviews"
            | "chat.bsky.group.listJoinRequests",
        )
        | (
            "POST",
            "chat.bsky.convo.acceptConvo"
            | "chat.bsky.convo.addReaction"
            | "chat.bsky.convo.deleteMessageForSelf"
            | "chat.bsky.convo.leaveConvo"
            | "chat.bsky.convo.lockConvo"
            | "chat.bsky.convo.muteConvo"
            | "chat.bsky.convo.removeReaction"
            | "chat.bsky.convo.sendMessage"
            | "chat.bsky.convo.unlockConvo"
            | "chat.bsky.convo.unmuteConvo"
            | "chat.bsky.convo.updateRead"
            | "chat.bsky.group.addMembers"
            | "chat.bsky.group.approveJoinRequest"
            | "chat.bsky.group.createGroup"
            | "chat.bsky.group.createJoinLink"
            | "chat.bsky.group.disableJoinLink"
            | "chat.bsky.group.editGroup"
            | "chat.bsky.group.enableJoinLink"
            | "chat.bsky.group.rejectJoinRequest"
            | "chat.bsky.group.removeMembers"
            | "chat.bsky.group.requestJoin",
        ) => Some(("bsky_chat", Some("did:web:api.bsky.chat"))),
        ("GET", "tools.ozone.inbox.listReports" | "tools.ozone.inbox.getAccountStatus") => {
            Some(("atproto_labeler", Some("did:plc:ar7c4by46qjdydhdevvrndac")))
        }
        ("POST", "app.bsky.feed.sendInteractions") => Some(("bsky_fg", None)),
        ("POST", "com.atproto.moderation.createReport") if selector.is_some() => {
            Some(("atproto_labeler", None))
        }
        _ => None,
    };
    match (required, selector) {
        (None, None) => Ok(None),
        (Some((kind, fixed)), Some(value)) if value.len() <= 512 => {
            let (did, service) = value.split_once('#').ok_or_else(denied)?;
            if service != kind || fixed.is_some_and(|v| v != did) {
                return Err(denied());
            }
            Ok(Some((did.parse().map_err(|_| denied())?, kind.into())))
        }
        _ => Err(denied()),
    }
}
fn image_input(body: Option<&Value>) -> Result<(Vec<u8>, String), Failure> {
    let denied = || {
        failure(
            "policy",
            "Choose a JPEG, PNG, GIF or WebP image up to 1 MB.",
        )
    };
    let body = body.ok_or_else(denied)?;
    let mime = body["mime"]
        .as_str()
        .filter(|m| m.starts_with("image/"))
        .ok_or_else(denied)?;
    let data = body["data"]
        .as_str()
        .filter(|s| s.len() <= 1_333_336)
        .ok_or_else(denied)?;
    let bytes = STANDARD.decode(data).map_err(|_| denied())?;
    if bytes.len() > 1_000_000 || crate::mastodon_write::media_extension(mime, &bytes).is_none() {
        return Err(denied());
    }
    Ok((bytes, mime.to_owned()))
}
async fn request(
    url: String,
    method: String,
    body: Option<Value>,
    handle: Option<String>,
    labelers: Vec<String>,
    service: Option<String>,
) -> Result<PublicResponse, Failure> {
    let url = social::target(&url)?;
    if labelers.len() > 20 || labelers.iter().any(|v| v.len() > 256) {
        return Err(failure("policy", "Invalid labeler selection."));
    }
    let nsid = url.path().strip_prefix("/xrpc/").unwrap_or("");
    let route = service_route(nsid, &method, service.as_deref())?;
    let Some(handle) = handle else {
        if route.is_some() {
            return Err(failure("policy", "Sign in to use this Bluesky service."));
        }
        operation(&url, &method, &body, None)?;
        if url.origin().ascii_serialization() != "https://public.api.bsky.app" {
            return Err(failure(
                "policy",
                "Anonymous Bluesky reads use its public AppView.",
            ));
        }
        return social::json_request(url, None).await;
    };
    if !handle.starts_with("native-bluesky:") {
        return Err(failure(
            "policy",
            "Expected a native Bluesky account reference.",
        ));
    }
    let credential: Credential = social::load(&handle)?;
    let did = credential.session.token_set.sub.clone();
    if url.origin() != social::origin(&credential.session.token_set.aud)?.origin() {
        return Err(failure(
            "policy",
            "Bluesky credentials belong to another PDS.",
        ));
    }
    let image =
        if nsid == "com.atproto.repo.uploadBlob" && method == "POST" && url.query().is_none() {
            Some(image_input(body.as_ref())?)
        } else {
            None
        };
    let nsid = if image.is_some() {
        nsid.to_owned()
    } else if route.is_some() {
        if !((method == "GET" && body.is_none())
            || (method == "POST"
                && url.query().is_none()
                && body
                    .as_ref()
                    .is_some_and(|b| b.is_object() && b.to_string().len() <= 65536)))
        {
            return Err(failure("policy", "Invalid Bluesky service request."));
        }
        nsid.to_owned()
    } else {
        operation(&url, &method, &body, Some(did.as_str()))?
    };
    let required = if nsid.starts_with("chat.bsky.") {
        Some("transition:chat.bsky")
    } else if nsid == "com.atproto.moderation.createReport" {
        Some(REPORT_SCOPE)
    } else {
        None
    };
    if required.is_some_and(|scope| {
        !credential
            .session
            .token_set
            .scope
            .as_deref()
            .unwrap_or("")
            .split_ascii_whitespace()
            .any(|s| s == scope)
    }) {
        return Err(failure(
            "reauthorize",
            "Reconnect your Bluesky account to grant access to this service.",
        ));
    }
    let store = OsStore {
        handle,
        redirect: credential.redirect,
        memory: MemorySessionStore::default(),
    };
    store
        .memory
        .set(did.clone(), credential.session)
        .await
        .map_err(sdk_error)?;
    let client = client(store, SafeHttp::default())?;
    let session = client.restore(&did).await.map_err(sdk_error)?;
    let labelers = labelers
        .into_iter()
        .map(|d| d.parse::<Did>().map(|d| (d, false)))
        .collect::<Result<Vec<_>, _>>()
        .map_err(|_| failure("policy", "Invalid labeler DID."))?;
    if let Some((did, kind)) = route {
        session.configure_proxy_header(did, kind);
    } else {
        session.configure_labelers_header(Some(labelers));
    }
    send_operation(&session, &url, &method, nsid, body, image).await
}

async fn send_operation(
    session: &(impl XrpcClient + Sync),
    url: &url::Url,
    method: &str,
    nsid: String,
    body: Option<Value>,
    image: Option<(Vec<u8>, String)>,
) -> Result<PublicResponse, Failure> {
    let (input, encoding) = match image {
        Some((bytes, mime)) => (Some(InputDataOrBytes::Bytes(bytes)), mime),
        None => (
            body.map(InputDataOrBytes::Data),
            "application/json".to_owned(),
        ),
    };
    let result = session
        .send_xrpc::<_, Value, Value, Value>(&XrpcRequest {
            method: if method == "GET" {
                Method::GET
            } else {
                Method::POST
            },
            nsid,
            parameters: url.query().map(|_| {
                url.query_pairs()
                    .map(|(k, v)| (k.into_owned(), v.into_owned()))
                    .collect::<Vec<_>>()
            }),
            input,
            encoding: Some(encoding),
        })
        .await;
    let (status, body) = match result {
        Ok(OutputDataOrBytes::Data(body)) => (200, body.to_string()),
        Ok(OutputDataOrBytes::Bytes(bytes)) if bytes.is_empty() => (204, "null".into()),
        Ok(_) => return Err(failure("response", "Expected Bluesky JSON.")),
        Err(atrium_xrpc::Error::XrpcResponse(error)) => (
            error.status.as_u16(),
            serde_json::to_string(&error.error).unwrap_or("null".into()),
        ),
        Err(atrium_xrpc::Error::Authentication(_)) => {
            (401, json!({"error":"AuthenticationRequired"}).to_string())
        }
        Err(error) => return Err(sdk_error(error)),
    };
    Ok(PublicResponse {
        status,
        body,
        headers: BTreeMap::new(),
    })
}
#[tauri::command]
pub async fn bluesky_request(
    url: String,
    method: String,
    body: Option<Value>,
    handle: Option<String>,
    labelers: Vec<String>,
    service: Option<String>,
) -> Result<PublicResponse, Failure> {
    let _permit = REQUESTS
        .try_acquire()
        .map_err(|_| failure("busy", "Too many Bluesky requests; retry shortly."))?;
    // One refresh owner across all IPC requests, including logout. No token races.
    let result = tokio::time::timeout(Duration::from_secs(60), async {
        let _guard = ACCOUNT_LOCK.lock().await;
        request(url, method, body, handle, labelers, service).await
    })
    .await
    .unwrap_or_else(|_| Err(failure("network", "Bluesky request timed out.")));
    record(
        "bluesky_request",
        result
            .as_ref()
            .map(|_| "complete")
            .unwrap_or_else(|e| e.kind),
        result.as_ref().ok().map(|r| r.status),
    );
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn image_upload_preserves_bytes_and_rejects_wrong_containers() {
        let body = json!({"mime":"image/jpeg","data":"/9j/"});
        assert_eq!(
            image_input(Some(&body)).unwrap(),
            (vec![255, 216, 255], "image/jpeg".to_owned())
        );
        assert!(image_input(Some(&json!({"mime":"image/png","data":"/9j/"}))).is_err());
        assert!(image_input(Some(&json!({"mime":"video/mp4","data":"MDAwMGZ0eXA="}))).is_err());
    }
    #[test]
    fn sdk_fixture_roundtrips_drafts_and_preserves_provider_failures() {
        #[derive(Default)]
        struct Pds(Mutex<Vec<Value>>);
        impl XrpcClient for Pds {
            fn base_uri(&self) -> String {
                "https://fixture.example".into()
            }
        }
        impl HttpClient for Pds {
            async fn send_http(
                &self,
                request: Request<Vec<u8>>,
            ) -> Result<Response<Vec<u8>>, BoxError> {
                let mut drafts = self.0.lock().unwrap();
                let (status, body) = match (request.method(), request.uri().path()) {
                    (&Method::POST, "/xrpc/app.bsky.draft.createDraft") => {
                        let input: Value = serde_json::from_slice(request.body())?;
                        drafts.push(input["draft"].clone());
                        (200, json!({"id":"bird"}))
                    }
                    (&Method::GET, "/xrpc/app.bsky.draft.getDrafts") => {
                        assert_eq!(request.uri().query(), Some("limit=20"));
                        (200, json!({"drafts":*drafts}))
                    }
                    (&Method::POST, "/xrpc/com.atproto.repo.uploadBlob") => {
                        assert_eq!(request.headers()["content-type"], "image/jpeg");
                        assert_eq!(request.body(), &[255, 216, 255]);
                        (200, json!({"blob":{"size":3}}))
                    }
                    (&Method::POST, "/xrpc/app.bsky.draft.deleteDraft") => {
                        (401, json!({"error":"ExpiredToken"}))
                    }
                    _ => (503, json!({"error":"Unavailable"})),
                };
                Ok(Response::builder()
                    .status(status)
                    .header("content-type", "application/json")
                    .body(serde_json::to_vec(&body)?)?)
            }
        }
        tauri::async_runtime::block_on(async {
            let pds = Pds::default();
            let draft = json!({"post":{"text":"Fixture bird"}});
            let calls = [
                (
                    "POST",
                    "app.bsky.draft.createDraft",
                    Some(json!({"draft":draft})),
                    200,
                ),
                ("GET", "app.bsky.draft.getDrafts?limit=20", None, 200),
                (
                    "POST",
                    "app.bsky.draft.deleteDraft",
                    Some(json!({"id":"bird"})),
                    401,
                ),
                (
                    "POST",
                    "app.bsky.draft.updateDraft",
                    Some(json!({"draft":draft})),
                    503,
                ),
            ];
            for (method, path, body, status) in calls {
                let url = url::Url::parse(&format!("https://fixture.example/xrpc/{path}")).unwrap();
                let nsid = operation(&url, method, &body, Some("did:plc:me")).unwrap();
                let result = send_operation(&pds, &url, method, nsid, body, None)
                    .await
                    .unwrap();
                assert_eq!(result.status, status);
                if method == "GET" {
                    assert_eq!(
                        serde_json::from_str::<Value>(&result.body).unwrap()["drafts"],
                        json!([draft])
                    );
                }
            }
            let url = url::Url::parse("https://fixture.example/xrpc/com.atproto.repo.uploadBlob")
                .unwrap();
            let bytes = image_input(Some(&json!({"mime":"image/jpeg","data":"/9j/"}))).unwrap();
            assert_eq!(
                send_operation(
                    &pds,
                    &url,
                    "POST",
                    "com.atproto.repo.uploadBlob".into(),
                    None,
                    Some(bytes)
                )
                .await
                .unwrap()
                .status,
                200
            );
        });
    }

    #[test]
    fn service_selection_matches_the_method_and_audience() {
        let chat = Some("did:web:api.bsky.chat#bsky_chat");
        assert!(service_route("chat.bsky.convo.sendMessage", "POST", chat)
            .unwrap()
            .is_some());
        assert!(service_route("chat.bsky.convo.sendMessage", "GET", chat).is_err());
        assert!(service_route("chat.bsky.convo.sendMessage", "POST", None).is_err());
        assert!(service_route(
            "chat.bsky.convo.sendMessage",
            "POST",
            Some("did:web:other.example#bsky_chat")
        )
        .is_err());
        assert!(service_route("com.atproto.repo.applyWrites", "POST", chat).is_err());
        assert!(service_route(
            "app.bsky.feed.sendInteractions",
            "POST",
            Some("did:plc:feed#bsky_fg")
        )
        .unwrap()
        .is_some());
        assert!(service_route(
            "com.atproto.moderation.createReport",
            "POST",
            Some("did:plc:labeler#atproto_labeler")
        )
        .unwrap()
        .is_some());
    }

    #[test]
    fn draft_and_contact_reads_need_an_account_and_pack_batches_stay_owned() {
        for name in ["app.bsky.draft.getDrafts", "app.bsky.contact.getMatches"] {
            let url = url::Url::parse(&format!("https://pds.example/xrpc/{name}")).unwrap();
            assert!(operation(&url, "GET", &None, None).is_err());
            assert!(operation(&url, "GET", &None, Some("did:plc:me")).is_ok());
        }
        let url = url::Url::parse("https://pds.example/xrpc/com.atproto.repo.applyWrites").unwrap();
        let write = json!({"$type":"com.atproto.repo.applyWrites#create","collection":"app.bsky.graph.starterpack","rkey":"pack","value":{"$type":"app.bsky.graph.starterpack","name":"Birds"}});
        let body = Some(json!({"repo":"did:plc:me","writes":[write]}));
        assert!(operation(&url, "POST", &body, Some("did:plc:me")).is_ok());
        assert!(operation(&url, "POST", &body, Some("did:plc:other")).is_err());
    }
    #[test]
    fn sdk_http_cannot_contact_private_destinations() {
        tauri::async_runtime::block_on(async {
            for url in [
                "https://127.0.0.1/xrpc/a",
                "http://example.com/",
                "https://user:secret@example.com/",
                "https://example.com:8443/",
            ] {
                assert!(SafeHttp::default()
                    .send_http(Request::builder().uri(url).body(Vec::new()).unwrap())
                    .await
                    .is_err());
            }
        });
    }
    #[test]
    #[ignore = "Explicit live provider preflight; creates an unapproved PAR, never opens a browser or signs in"]
    fn live_oauth_discovery_and_par() {
        tauri::async_runtime::block_on(async {
            let (_, redirect) = social::listener().await.unwrap();
            let http = SafeHttp::default();
            let store = OsStore {
                handle: format!("native-bluesky:{}", social::random()),
                redirect,
                memory: MemorySessionStore::default(),
            };
            let client = client(store, http.clone()).unwrap();
            let url = client
                .authorize(
                    "https://bsky.social",
                    AuthorizeOptions {
                        scopes: login_scopes(),
                        ..Default::default()
                    },
                )
                .await;
            // Failure debug output from SDK can contain URLs/state, so do not print it.
            assert!(
                url.is_ok(),
                "Live Bluesky discovery/PAR failed; inspect sanitized HTTP-stage diagnostics"
            );
            let url = social::target(&url.unwrap()).unwrap();
            assert_eq!(url.host_str(), Some("bsky.social"));
            assert!(http
                .pending
                .lock()
                .unwrap()
                .as_ref()
                .is_some_and(|s| !s.is_empty()));
        });
    }
    #[test]
    fn restricts_xrpc_writes_to_owned_social_records() {
        let put = url::Url::parse("https://pds.example/xrpc/com.atproto.repo.putRecord").unwrap();
        for collection in ["app.bsky.actor.profile", "chat.bsky.actor.declaration"] {
            let mut body = json!({"repo":"did:plc:mine","rkey":"self","collection":collection,"record":{"$type":collection}});
            assert!(operation(&put, "POST", &Some(body.clone()), Some("did:plc:mine")).is_ok());
            assert!(operation(&put, "POST", &Some(body.clone()), Some("did:plc:other")).is_err());
            body["rkey"] = json!("other");
            assert!(operation(&put, "POST", &Some(body), Some("did:plc:mine")).is_err());
        }
        let url =
            url::Url::parse("https://pds.example/xrpc/com.atproto.repo.createRecord").unwrap();
        assert!(operation(
            &url,
            "POST",
            &Some(json!({"repo":"did:plc:mine", "collection":"app.bsky.feed.like"})),
            Some("did:plc:mine")
        )
        .is_ok());
        assert!(operation(
            &url,
            "POST",
            &Some(json!({"repo":"did:plc:other", "collection":"app.bsky.feed.like"})),
            Some("did:plc:mine")
        )
        .is_err());
        assert!(operation(
            &url,
            "POST",
            &Some(json!({"repo":"did:plc:mine", "collection":"app.bsky.actor.profile"})),
            Some("did:plc:mine")
        )
        .is_err());
        assert!(operation(&url, "GET", &None, Some("did:plc:mine")).is_err());
    }

    #[test]
    fn supports_preferences_bookmarks_and_list_management_without_service_proxying() {
        for nsid in [
            "app.bsky.bookmark.getBookmarks",
            "app.bsky.graph.getListsWithMembership",
            "app.bsky.graph.getListBlocks",
            "app.bsky.graph.getListMutes",
        ] {
            let url = url::Url::parse(&format!("https://pds.example/xrpc/{nsid}")).unwrap();
            assert!(operation(&url, "GET", &None, Some("did:plc:mine")).is_ok());
        }
        for (nsid, body) in [
            ("app.bsky.actor.putPreferences", json!({"preferences": []})),
            (
                "app.bsky.bookmark.createBookmark",
                json!({"uri":"at://did:plc:other/app.bsky.feed.post/abc", "cid":"cid"}),
            ),
            (
                "app.bsky.bookmark.deleteBookmark",
                json!({"uri":"at://did:plc:other/app.bsky.feed.post/abc"}),
            ),
            (
                "app.bsky.graph.muteActorList",
                json!({"list":"at://did:plc:other/app.bsky.graph.list/abc"}),
            ),
        ] {
            let url = url::Url::parse(&format!("https://pds.example/xrpc/{nsid}")).unwrap();
            assert!(
                operation(&url, "POST", &Some(body.clone()), Some("did:plc:mine")).is_ok(),
                "{nsid}"
            );
            assert!(operation(&url, "POST", &Some(body), None).is_err());
        }
        for collection in [
            "app.bsky.graph.list",
            "app.bsky.graph.listitem",
            "app.bsky.graph.listblock",
        ] {
            let url =
                url::Url::parse("https://pds.example/xrpc/com.atproto.repo.createRecord").unwrap();
            assert!(operation(
                &url,
                "POST",
                &Some(json!({"repo":"did:plc:mine", "collection":collection})),
                Some("did:plc:mine")
            )
            .is_ok());
        }
    }

    #[test]
    fn atomic_replacement_and_list_batches_cannot_escape_owned_reviewed_collections() {
        let url = url::Url::parse("https://pds.example/xrpc/com.atproto.repo.applyWrites").unwrap();
        let create = json!({"$type":"com.atproto.repo.applyWrites#create", "collection":"app.bsky.feed.post", "rkey":"new", "value":{"$type":"app.bsky.feed.post", "text":"replacement"}});
        let delete = json!({"$type":"com.atproto.repo.applyWrites#delete", "collection":"app.bsky.feed.post", "rkey":"old"});
        let allowed =
            |body: Value| operation(&url, "POST", &Some(body), Some("did:plc:mine")).is_ok();
        assert!(allowed(
            json!({"repo":"did:plc:mine", "writes":[create.clone(), delete.clone()]})
        ));
        assert!(!allowed(
            json!({"repo":"did:plc:other", "writes":[delete.clone()]})
        ));
        assert!(!allowed(json!({"repo":"did:plc:mine", "writes":[]})));
        assert!(!allowed(
            json!({"repo":"did:plc:mine", "writes":vec![delete.clone();201]})
        ));
        for change in [
            json!({"$type":"com.atproto.repo.applyWrites#delete", "collection":"app.bsky.actor.profile", "rkey":"self"}),
            json!({"$type":"com.atproto.repo.applyWrites#delete", "collection":"app.bsky.feed.post", "rkey":"../bad"}),
            json!({"$type":"com.atproto.repo.applyWrites#create", "collection":"app.bsky.feed.post", "value":{"$type":"app.bsky.actor.profile"}}),
            json!({"$type":"unknown", "collection":"app.bsky.feed.post"}),
        ] {
            assert!(!allowed(
                json!({"repo":"did:plc:mine", "writes":[delete.clone(), change]})
            ));
        }
        assert!(allowed(
            json!({"repo":"did:plc:mine", "writes":[{"$type":"com.atproto.repo.applyWrites#delete", "collection":"app.bsky.graph.listitem", "rkey":"member"}, {"$type":"com.atproto.repo.applyWrites#delete", "collection":"app.bsky.graph.list", "rkey":"list"}]})
        ));
    }
}

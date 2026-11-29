# Mastodon and Misskey desktop acceptance

Run from the shared mawkingbird checkout with its private sibling present. Record both source revisions and the installed candidate version. Use a disposable profile.

## Automated transport checks

```powershell
uv run --python 3.13 --isolated --no-project --no-config --default-index https://pypi.org/simple --no-build-package mastodon-mock --with-requirements ui/integration/requirements.txt python -I -X utf8 ../mawkingbird_native/scripts/test-provider-fixtures.py
```

The runner starts and stops two loopback servers. Rust validates production operations and scopes before the test redirects the approved request to the fixture. The Misskey endpoint decodes multipart and checks the resulting note's file ID. Production host restrictions on plain HTTP and loopback stay in effect.

## Windows candidate

1. Provide a disposable, production-policy-compatible HTTPS endpoint serving the pinned Mastodon mock and a controlled Misskey fixture. Keep writes on those servers. Record any missing mock endpoint or unsupported response. Public mastodon.social reads are optional.
2. Use the WebView2 automation harness with the installed candidate and repeat the shared web flows with the same fixture. Connect read-only and write-capable Mastodon accounts. Check post, reply, edit, vote, boost, bookmark, follow, mute and delete through the UI. Assert the saved server values. Relaunch the same profile and check account selection and deleted-post behavior.
3. Upload a picture with alt text and supported audio/video. Check metadata, processing, and playback or download. Change avatar and header together with display name and fetch the profile again. Exercise rejected media and a 429 with Retry-After.
4. With two Misskey accounts, create a note with a sensitive file and a description. Verify its author and attachment on the fixture. Switch accounts or close the editor during upload and verify no subsequent note was created. Exercise translation success, empty translation and a server error. Reopen the profile and check saved account selection.
5. Record each installed-app and web result separately. Include fixture version, build and failed assertions. The host-only fixture run does not certify these steps.

## 2026-11-29

The Windows Rust fixture and shared-client subset ran on working changes based on shared 194613a21d and private d767369. Candidate and browser end-to-end checks remain open.

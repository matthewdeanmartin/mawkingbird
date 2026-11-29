# Update Mawkingbird Help

Help lives in `docs/` and uses the navigation in `mkdocs.yml`. The canonical site at mawkingbird.com/help/ is built by `scripts/build_help.py`. Read the Docs uses the same Markdown. Put contributor procedures here in `ops/` and product plans in `spec/`.

## Find what needs a guide

1. Read the relevant help pages before editing. Search for both the feature name and the task a reader would type, such as “cancel a scheduled post.” Extend an existing page if it already answers the same question.
2. Read `ui/src/app/app.routes.ts`, `shell/shell.html`, `shell/mode-nav.ts`, and `shell/even-more/even-more-links.ts` under `ui/src/app/`. Follow the route to its template and check the English labels, feature flags, and account guards. Search the help tree for other pages that repeat the same path.
3. Follow the action from the template into the handler and its tests. Check which account owns the result, where it is saved, and what happens when the action fails or only partly succeeds. Read the tests alongside the implementation. RSS imported folder paths even while its help text in Settings said the folders were flattened.
4. For desktop claims, start with `NATIVE_CHANGELOG.md` and check the corresponding `native-v*` tag. The sibling checkout `../mawkingbird_native` has the Rust host and its registered commands in `src-tauri/src/lib.rs`. Use it to trace behavior that Angular delegates to the desktop app. Check the release tag before using sibling code as evidence for a shipped capability. Keep the sibling and the generated `native/` copy read-only.
5. Verify claims about external providers from their own docs when the claim matters to the reader. When server behavior varies, describe what the reader sees and what they can try. A template or unit test alone may leave a real account flow unverified.

Start with a path readers can follow. During this pass, the composer’s success message still pointed to Drafts, but ordinary scheduled posts were managed under **More → Scheduled posts**. The live menu and the scheduling page’s cancellation handler established the correct path. The old Videos entry had also split into **YouTube** and **Fedi Video** in **Apps**.

## Edit the smallest useful passage

Lead with what the page lets someone do. Use the exact label where the reader needs to click. Keep menu paths and old slugs stable in the docs except where the app has moved or a path is wrong. Register every new page in `mkdocs.yml` and link to it from the relevant guide. A Markdown link to a sibling guide should use its relative `.md` path. See the [help-site notes](engineering/seo.md#help-site-help) and the [public-pages skill](../.claude/skills/public-pages/SKILL.md).

Use the [Mawkingbird copyediting skill](../.claude/skills/no-ai-slop/SKILL.md) on help edits. It covers what to cut, what to keep in a warning, and how to handle explanations that started in the UI.

For each warning, ask what the reader would do differently. “Continue only if you are comfortable” added nothing after the Mataroa guide explained that the proxy can read the key. By contrast, the public Bluesky copy changes which destination to choose, and an access key in a feed URL changes how to import it. Put those facts beside the relevant steps.

Keep inaccurate in-app copy in the handoff if the request is for help pages only. When the owner asks to change UI copy, use the [UI copy runbook](COPYEDIT_RUNBOOK.md).

## Regular docs checks

Run these from the repository root in Git Bash:

```bash
export PYTHONUTF8=1
L=$(node ui/scripts/artifacts.mjs logs)
make -s markdown-check help-site-test help-site-check help-site > "$L/help-docs.log" 2>&1
```

The builder catches missing nav entries, missing guides, duplicate titles, and missing local images. The offline quality gate checks rendered heading IDs, image alt attributes, one H1 per guide, and local links in both directions. It reads literal Help URLs in app templates and TypeScript, and checks Help links against app route declarations and page registries. The gate reports concrete failures and prints one line on success.

Open the generated HTML for new pages to check how the navigation and content read on the page. To build into a scratch directory, set `HELP_OUT` to a dedicated path. The builder replaces the output directory.

The Markdown check reads changed `.md` files across the repo, including local untracked files. It catches unclosed top-level code fences, conflict markers outside fenced examples, and invalid UTF-8. CI compares the PR or push against its base and skips the linter when no Markdown changed. Locally, set `MARKDOWN_BASE` to a branch or commit to check changes since that point.

## Occasional docs checks

Before a major release or a docs reorganization, build the Read the Docs variant with MkDocs and check its diagnostics separately. Its config warns about missing navigation files and broken links or anchors. For a strict local check in Git Bash, use a scratch output directory:

```bash
PYTHONUTF8=1 uv run --no-project --no-build --with-requirements docs/requirements.txt \
  mkdocs build --strict --site-dir "$(mktemp -d)"
```

Run `make -s help-link-report` to refresh the [outbound link inventory](HELP_EXTERNAL_LINKS.md). It records the HTTP result, redirect destination when one is returned, and the guides that use each URL. Open questionable destinations to verify the content and any linked heading. The snapshot stays in the repository and live requests run outside the CI gate.

Report which pages you added, the most consequential corrections, and which behavior you verified from code or tested in a live app. Follow the repository’s heavy-gate and publishing rules.

## Guide ideas for the next pass

- **Read one person at a time in Native.** Explain **Home → Profiles**, unread counts, **Update posts**, and **Rescan who you follow**. Start with the Native release notes and the `home/profiles` route.
- **Share your screen without showing private views.** Explain what **Settings → Content → Screen share mode** hides and how its header badge turns it off. Start with `settings/content/settings-content.ts` and the views that honor the switch.
- **Keep reading with a spotty connection.** Show how to recognize a saved copy, try the live page again, and find the Outbox after a failed send. Start with `platform/offline/archive-fallback.ts` and the Native release notes.
- **Set up Local AI in Native.** Cover the connection test, model choice, and where translations, suggestions, and image descriptions go. Start with `settings/connections/local-ai/connection-local-ai.ts` and the Native host’s `local_ai.rs`.

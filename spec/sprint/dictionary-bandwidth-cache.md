# Dictionary bandwidth cache

The live English response measured 715,311 decoded bytes and 196,658 gzip bytes,
with `Cache-Control: max-age=600` and `CF-Cache-Status: DYNAMIC`. Conditional GET
returned 304 with no body. The owner reports about 4 GB/month for English and
about 20 users. These observations identify avoidable downloads, but do not
attribute all traffic to app users; request-level analytics remain necessary.

Production builds generate minified JSON assets with SHA-256 content filenames
and a small manifest compiled into the app. The loader uses a deployment-scoped
Cache API store with no timed expiry, bounded to 12 dictionary versions. Only
requested languages load. Cache errors fall back to ordinary HTTP. Unrelated
releases keep identical dictionary URLs. A 404 for a retired deployment falls
back to the current unhashed file without storing it under the missing hash.

Development and Native retain their existing unhashed local files. No new
external Native network operation or host permission is required. Server-side
rendering still reads source dictionaries directly. The service worker leaves
hashed dictionaries to the loader and checks for saved legacy shell files
before its startup save step fetches them again.

Build entry points: `npm run build`, `build:mockingbird`, and `build:seo` pack
dictionaries before Angular starts. Direct production `ng build` invocations
must first run `node scripts/pack-i18n.mjs`; generated assets are ignored.

Validation: 40 focused loader/cache/offline tests and three Node generator/worker
tests passed; `check:static`, scoped Angular lint and `git diff --check` passed.
No tests were removed. Production builds and full browser suites are
left to Actions. Live acceptance: [dictionary bandwidth test plan](../../test_plans/dictionary-bandwidth-cache.md).

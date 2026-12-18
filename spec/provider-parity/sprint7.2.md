# P7.2 · Public account timelines and local paging

Goal is the chronological merge of 20 to 6,000 selected public accounts. The [P7.1](sprint7.1.md) build reads a bundled feeds/timelines.jsonl or individual JSON files keyed by stable account ID. The private checkout owns the source contract, parser, synthetic examples, snapshot and frontend tests. No live fetcher, personal Home login, protected content, browser automation or connector redesign.

## Boundaries

- Keep source continuations and local page positions separate. A filtered page can have a successor. Reject a mismatched owner and missing visibility. Preserve string IDs, actor and original post, timestamps, reply references, nested quote, media and sensitivity.
- Merge once into a stable local snapshot. Deduplicate by event ID, preserve distinct reposts and break timestamp ties deterministically. A visit reads 20 rows at a time. More has no network or spending capability. P6's commercial reader remains terminal.
- Reuse the shared status mapper, card renderer, thread and profile paths. The overlay uses an independent reader binding. Only the temporary build changes. No key setup or health work.

## Evidence

Seven Rust tests passed including 6,000 synthetic accounts with duplicate events, equal timestamps, filtered results, protected records, media selection and unsupported IPC queries. Cargo fmt, Clippy with warnings denied, bridge formatting and Prettier passed. The staged Angular check uses 30 generated public response files, actual Rust decoding and mock IPC returning that Rust output. Three tests passed covering rendered Home and More, mixed ordering, local profiles, a post lookup, reset and no paid fallback. The compiled Windows Native app passed the same 20 + 10 page boundary over real IPC. The smoke test verified precise large IDs, author lookup, invalid operation rejection, Home rendering, More, restart with the same temporary profile, and opening and reloading the final thread.

With one synthetic post per account, the separate-file run took 41,891 ms to start. The bundled run took 840 ms to start and 725 ms to read 300 pages over IPC, returning 6,000 unique IDs and 6,000 authors. Startup includes local import, WebView2 startup, test attachment and DOMContentLoaded. It excludes sample generation and does not measure time to first visible post. These are individual debug runs on one Windows machine. Repeat with `node scripts/launch.mjs scale` in the private checkout for the bundled case.

## Follow-up

The 6,000-account result covers local paging only. The current in-memory snapshot and file loader are deliberately bounded. No remote throughput, production memory or live schema compatibility claims. For the next phase, select a permitted public account source, test response shapes and measure a refresh budget with a small set of accounts. Design an indexed local store and incremental refresh independently of the feed loop. Preserve previous good records through partial failure. See [P8](sprint8.md).

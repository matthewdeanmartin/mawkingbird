# P7 · Native Twitter feasibility experiment

## Decision to make

Can an opt-in local reader reliably observe content the user can already see, with acceptable resource use, privacy and maintenance costs? Review applicable service permissions and distribution constraints before live experimentation. Browser access alone does not settle these questions.

## Work

1. Review native-transport and server-data guidance, spec/native-transport-gaps.md and the private sibling host. Keep the generated native/ mirror untouched. Start with local fixtures. Compare an isolated system webview and a separately managed browser including packaging, updates, memory and cleanup.
2. Prototype a visible sign-in session isolated from the application webview. Keep session material inside its own browser profile. Do not collect credentials, cookies or raw page dumps in Angular, logs or fixtures. Keep the existing CSP and expose only narrowly typed commands.
3. Test one user-requested timeline observation. Return bounded normalized records, freshness, completeness and recoverable errors. Treat page text as untrusted. Stop on sign-in, verification or access challenges. No writes, unattended collection, generic browser control from the UI or automatic paid fallback.
4. Measure startup, refresh latency, duplicates, incomplete posts, memory, idle activity, cancellation, logout and orphan processes. Test offline, layout drift, account switch and app restart. Use the live-test-plan skill for owner-facing procedures.

## Exit

Record measured evidence, outstanding permissions, platform support, operational cost and a go or no-go recommendation in this folder. No shipping flag changes. If isolation, access or cleanup fails, stop before [P8](sprint8.md). A positive decision still requires the owner's approval to ship.

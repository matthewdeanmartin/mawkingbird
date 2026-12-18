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

## Proposal for review

**Status on 2026-12-18. No experiment started.** The owner requested a new pitch before implementation.

[X's automation rules](https://help.x.com/en/rules-and-policies/x-automation) explicitly prohibit scripting the site and warn of permanent suspension. [X's terms](https://x.com/tos?lang=en) restrict scraping without express written permission, subject to applicable law. Personal login and local execution do not resolve those restrictions. Recommend a local fixture experiment only until an authorized path exists.

1. Compare a separate, unprivileged webview with an isolated browser process on Windows. Prefer the webview if it provides reliable profile separation, cancellation and process cleanup. Reject any design that grants remote content app IPC, access to the main profile or generic command execution. A separate browser costs more memory and brings packaging and update obligations.
2. Demonstrate interactive sign-in against a local test site. The browser owns its session. The UI receives only an opaque connection ID and state. No token extraction, password form in Angular, page dumps, cookie export, arbitrary navigation command or shared debugging port.
3. On a user refresh, simulate one bounded background observation with the test site. Use a typed result containing a viewer reference, timestamp, completeness and bounded post fields. Validate links and text before adaptation. Stop on sign-in, verification, viewer change, missing fields or cancellation. Show the last successful refresh and why updates stopped. Home and More only read the saved snapshot.
4. Prove no cross-account or restart leakage. Test stale results, duplicates, layout changes, interrupted refresh, idle cost, resource consumption and crash cleanup. Compare measured performance with the existing client. Stop for review before live access. A fallback option is a user-selected local file import from a permitted source, with no background refresh.

### Before sign-in

The owner wants a prominent warning before anyone connects an account. Show it before creating a browser profile or opening the login window. Offer Cancel as the default and require a separate affirmative choice to proceed. Link to the current rules. Acknowledgement records the reader's decision and does not establish permission from X.

Proposed wording for review

> X prohibits automated use of its website and may permanently suspend your account. Do not use an account you care about. Only continue if you can afford to lose access to the account and its posts.

Explain separately what stays on the device, what appears in merged Home and how to disconnect and remove saved data. Revisit the wording if the permitted scope changes.

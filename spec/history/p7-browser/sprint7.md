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

**Reviewed on 2026-12-18.** The owner approved the local fixture comparison. See [results](#fixture-results).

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

## Fixture results

2026-12-18, Windows x64. [Harness and reproduction](fixture/README.md). **Go for a local proof of concept. Hold live access and P8.** Local session handling worked. A real provider's permissions, login compatibility and reliability remain unresolved. The pre-login warning is present in interactive mode. No real account, Twitter traffic, paid read, Native build, production UI change or new transport grant was involved in P7.

### Measurements

The visible demo pressed a synthetic sign-in button, hid the WebView2 window or minimized managed Chromium, and refreshed the same in-memory document five times. The hidden run used a fresh profile with no visible window. Both used the same layout and a Windows .NET 9 harness. Startup includes browser creation through the first sign-in state check. Refresh includes navigation, extraction and host validation. Times in milliseconds.

| Run | Startup | Median refresh | Browser processes | Working set MiB | CPU ms in 2 s idle | Normal / crash cleanup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WebView2 demo | 2464 | 2015 | 5 | 318 | 16 | 411 / 6608 |
| Chromium demo | 942 | 32 | 7 | 469 | 328 | 383 / 295 |
| WebView2 hidden | 2628 | 2030 | 5 | 290 | 0 | 423 / 399 |
| Chromium hidden | 963 | 23 | 7 | 460 | 0 | 270 / 215 |

A separate production Home journey with a synthetic signed-in Mastodon account reached its first visible card in 1,657 ms from navigation and used 356 MiB across four Chromium processes. This excludes launch and uses a different workload. Working sets can count shared pages twice and exclude the .NET harness and Playwright driver. Idle CPU is a short sample after five seconds of settling. Neither engine requested another document in the sample. These measurements do not establish a cause for the hidden WebView2 delay, long-term battery use or live service timings.

### Automated checks

- Each normal snapshot kept three records from six rows, counted one duplicate and rejected an empty post and an off-origin link. Markup remained text. A larger page stopped at 20 records. A partial result stayed marked incomplete.
- An offline gate skipped navigation. Layout changes preserved the last good timestamp and posts. A verification state, viewer change or logout cleared the snapshot. Cancelling a refresh discarded its result. This tests delivery cancellation only. A production host must also interrupt outstanding navigation.
- Reopening the signed-out profile returned to login. Both engines reported a forced renderer crash. No sampled browser process remained after disposal and no temporary fixture profiles remained. This does not prove recovery from a killed parent process or app restart while signed in. The manual warning, human sign-in, real MFA and remote origin behavior remain untested.
- Standalone build passed without warnings. Hidden and demo scenarios passed, as did the separate Home baseline. The browser adapters intercept requests for the reserved local fixture. The script is fixed and returns typed, validated fields. No external script, URL or browser control comes from Angular.

### Recommendation and open gates

Prefer a short-lived, isolated WebView2 window on Windows for the next **authorized** trial if a few seconds per explicit refresh is acceptable. It uses the installed runtime and avoids distributing another browser. Investigate the roughly two-second hidden refresh and slow crash shutdown first. Managed Chromium gives much faster fixture reads with a higher working set, a driver and a separate browser distribution and patch cycle. The minimized demo can still leave a taskbar entry. Neither result establishes macOS or Linux support.

The private host grants its existing capability to main only. Its app window restricts navigation and injects app-specific initialization scripts. Twitter handlers exist but the main-window grants are absent, consistent with spec/native-transport-gaps.md. Leave that hold in place. A future reader must have a distinct profile and no access to those scripts or capabilities. Limit app commands to connection state, explicit connect, refresh, cancel and disconnect. Keep browser state inside the host. Pass only validated plain data, completeness, time and recoverable status to the P6 boundary. Check all downstream caches before private observations. No paid fallback or automatic background collection.

Before any live work, establish permission and distribution terms, design crash-safe profile deletion and prove signed-in account isolation across full application restarts. If permission remains unavailable, evaluate user-selected permitted imports. Do not retire the current supplier on this evidence alone.

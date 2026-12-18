# Retired P7 local browser comparison

Historical evidence only. Superseded by the public account reader.

Windows only. The console harness uses .NET 9, WinForms, the installed WebView2 runtime and the Chromium matching the UI Playwright package. It is independent of Tauri. No deployment or Native build is required. With the repository's UI dependencies and Chromium installed, run from the repository root in PowerShell.

```powershell
./spec/history/p7-browser/fixture/run.ps1
./spec/history/p7-browser/fixture/run.ps1 -Mode demo
./spec/history/p7-browser/fixture/run.ps1 -Mode interactive
```

The default run is hidden. Demo briefly shows each sign-in page and presses the synthetic sign-in button. Interactive first displays the warning with Cancel selected. Choose OK to try both engines, then choose **Sign in as Robin** once per window within two minutes. The page should disappear. A simulated layout failure shows the last successful refresh time. Dismiss the message to continue. No typing or account is required. The final restart intentionally crashes each isolated test renderer through its local debugging API to check detection and cleanup.

Each launch uses a fresh temporary profile per engine and reopens that profile after logout. The only page is `fixture.html`, served in memory at the reserved garden.invalid origin. No listener runs. Page resource requests are intercepted. Normal SDK downloads and browser background services may use the network. Only fictional viewer state is stored. Profiles are deleted on normal test exit. A killed harness may leave a garden-reader-* directory in OS temp. Check for this before considering any real session persistence.

Results go to `log/p7-<mode>.log`, with build output under the repository's OS temp artifact directory. A nonzero exit indicates a failed check. The harness checks normalized data, stale state, an offline gate, limited records, a late response, viewer changes, verification, logout and process cleanup. It does not automate a public website.

## Production Home comparison

Use an existing production root build in ui/dist-mockingbird/browser. The fixture intercepts social traffic with the same data as the provider journeys. This separate Playwright run measures the running app in headless Chromium. Use the appropriate heavy gate authorization before building or running it.

```powershell
$logs = node ui/scripts/artifacts.mjs logs
Set-Location ui
npx playwright test --config ../spec/history/p7-browser/fixture/baseline.config.mjs *> "$logs/p7-baseline.log"
```

The baseline measures time from navigation to a visible Home card and sums browser working sets after five seconds. Browser startup is excluded. Treat it as a scale reference only. The synthetic reader and the Angular app render very different pages.

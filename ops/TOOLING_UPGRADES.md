# Upgrade the web and desktop toolchains

Use this runbook when refreshing the shared Angular app or the Tauri host. Start in the public Mawkingbird checkout with the private host alongside it. The release workflow owns application version numbers. A tooling refresh changes the compiler, libraries and build inputs.

## 1. Record the starting versions

Check each working tree and preserve edits already in progress. Run these commands from the public root in PowerShell.

```powershell
git status -sb
git -C ../mawkingbird_native status -sb
Get-Command node,npm,cargo,rustc -All | Select-Object Name,Source
node --version
npm --version
rustup show
cargo --version
rg -n 'node-version|rustup toolchain|@tauri-apps/cli@|FROM rust:|ubuntu-24.04' .github ../mawkingbird_native/.github ../mawkingbird_native/Dockerfile
node -p "require('./ui/package.json').packageManager"
npm --prefix ui outdated
```

An exit code of 1 from `npm outdated` means updates are available. Compare the Angular compatibility table, Node LTS schedule, Rust stable release, Tauri crate and CLI releases. Check the Ubuntu support window separately from the runner behind GitHub’s moving `ubuntu-latest` label. Native installers target Ubuntu 24.04 LTS. [Angular compatibility](https://angular.dev/reference/versions) · [Node releases](https://nodejs.org/en/about/previous-releases) · [Rust](https://rust-lang.org/) · [Tauri releases](https://github.com/tauri-apps/tauri/releases) · [Ubuntu lifecycle](https://ubuntu.com/about/release-cycle)

## 2. Set the Windows defaults

- For an existing machine-wide Node MSI installation, download the matching architecture from the official Node distribution. Compare its SHA-256 with the release’s `SHASUMS256.txt`, then check `Get-AuthenticodeSignature` for a valid OpenJS Foundation signature. Upgrade in place with Windows Installer. Tell the owner when the signed installer needs UAC consent. [Node distributions](https://nodejs.org/dist/)
- Test `node -v` and `npm -v` in newly started PowerShell, Windows PowerShell, Command Prompt and Git Bash. Check `where.exe node` and `type -a node` if they disagree. A preexisting global npm can take precedence even after Node’s MSI succeeds. When npm differs from `ui/package.json`’s `packageManager`, invoke the matching npm explicitly for the lockfile and clean install. For this installation, `node "$env:ProgramFiles/nodejs/node_modules/npm/bin/npm-cli.js" --version` reports the bundled version.
- On the Windows build machine run `rustup update stable-x86_64-pc-windows-msvc --no-self-update`. Check `rustup show active-toolchain`, `rustc -V` and `rustup target list --installed`. The machine also has a GNU toolchain and embedded targets. A bare version argument can select GNU when rustup’s default host differs from its active compiler.

The earlier Angular migration and Node-major checklist are recorded separately. [Node upgrade history](upgrade_node.md)

## 3. Refresh Angular dependencies

Work in `ui/`. Compare installed, wanted and latest versions, keeping Angular core, its compiler, CLI and builders aligned. Check peers before selecting TypeScript. Upgrade the Storybook packages together and match Vitest with its coverage provider. Use Angular’s updater and inspect its migrations for framework-major changes. For routine compatible updates, preserve each dependency’s exact, caret or tilde pinning convention.

```sh
angular_version=$(node -p "require('./package.json').dependencies['@angular/core']")
npm view "@angular/compiler-cli@$angular_version" peerDependencies
npm view "@angular/build@$angular_version" peerDependencies
# After editing package.json, run these with the project's npm version.
npm install --package-lock-only --strict-peer-deps
npm ci --strict-peer-deps
npm ls --all
npm audit
```

Review the lockfile diff, including optional binaries for Linux and macOS when regenerating on Windows. Investigate peer or platform failures directly. Preserve the existing install-script policy. For Playwright updates, install the browser revision required by the new package before running its browser checks. Record deferred major upgrades and unresolved advisories.

A clean install can succeed with an invalid optional peer. During 0.4.0 preparation, `npm ls --all` found Angular DevKit 22.3 resolving Chokidar 5. Updating the locked DevKit core and Chokidar together selected Chokidar 6 for Angular while Sass kept its required 5.x copy. Trace similar reports with `npm explain <package>`, then repeat the clean install and tree check. After `npm audit fix --package-lock-only --strict-peer-deps`, repeat both checks against the resulting lockfile.

## 4. Refresh the native source and mirror

Edit host dependencies in `../mawkingbird_native/src-tauri/Cargo.toml`. Resolve a targeted lockfile update with `cargo update -p tauri --precise <version>` from that crate. Update CLI pins in the public release/candidate workflows and private desktop/Android workflows. Update Rust pins in those workflows, the public Windows host gate, the private security job, and the private Dockerfile. Confirm the exact Docker tag exists and verify its manifest digest. If the official image lags a compiler patch, pin an available bootstrap image and install the exact toolchain in that stage.

Resolve the locked Cargo graph for Windows, Linux and macOS. Check native library linkage when changing Tauri’s GTK or WebKit dependencies. Tauri 2.13 uses the dialog plugin’s XDG portal backend on Linux. Include opening and cancelling a save dialog in Linux runtime acceptance when changing that backend.

Before a requested source refresh, review public changes since the last published native tag, port any public-only host fixes, and run `make deploy-source` in the private checkout. Compare the generated manifests and lockfiles with the source. Check the public transport inventory. The release runbook covers snapshot ownership and release automation. [Native release](NATIVE_RELEASE.md)

## 5. Verify and hand off

Run light checks as the dependency groups settle. At the agreed checkpoint, use a clean npm install to build the web and native configurations, exercise the affected shared UI and browser paths, and run locked Rust tests on Windows. For an upgraded desktop runtime, launch the newly built executable with the disposable WebView2 smoke. Recheck `cargo audit` against the final lockfile. Keep logs under the ignored public `log/` directory.

Run at least one Angular component spec on the selected Node version. The Angular unit and integration Vitest configurations set `--no-experimental-webstorage` for workers. On Node 26 this lets jsdom supply its per-worker storage. A missing flag can make every spec fail at `localStorage.clear()` even while production builds and browser tests pass.

Record the compiler, Node/npm, Tauri crate/CLI versions, source revisions, tests, unresolved advisories and hosted checks still due in the active sprint. A public push tests the changed Rust mirror on Windows. The release-candidate workflow exercises the installer matrix separately. Leave commits, pushes, dispatches and publication to the owner unless explicitly authorized.

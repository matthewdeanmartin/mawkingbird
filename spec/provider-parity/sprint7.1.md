# P7.1 · Removable local Native build

The separate private checkout contains an original Rust library, a small Tauri command adapter and the TypeScript overlay. No Nim or copied Nitter implementation. The public repo contains only the plan and historical experiment. Never edit the generated Native mirror. The private Native export includes untracked sources, so keep the plugin entirely outside both existing source trees.

## Build boundary

The private launcher stages the shared frontend, design tokens and the current private host in OS temp. It adds a path dependency, one typed read command and a main-window grant only to this staging directory. No change to CSP, navigation or networking. Local and demo app identifiers are distinct. The normal launcher and export process have no dependency on this reader.

Each source patch requires exactly one matching anchor. If upstream changes, review and update the private launcher. The build consumes working-tree edits in the two siblings. Never publish these staged assets. The launcher shares the UI dependency installation and removes its temporary workspace on exit.

## Evidence and acceptance

The staged Cargo manifest resolved the private crate. The staged Angular subset passed. The final run removed the workspace and preserved the shared UI dependencies. The ordinary source scan found no private command or Cargo dependency. The ordinary reader and aggregator subset passed all 53 cases without the overlay. No Native host, generated mirror, paid connector or account setup changes.

The approved Windows debug build passed. The private main window successfully called the reader and rejected an invalid operation. The existing ordinary development executable rejected the private command. A fresh ordinary build with the plugin directory physically absent remains untested.

In the private checkout, use `node scripts/launch.mjs demo` for the visible demo or `node scripts/launch.mjs smoke` for automated checks. Both use the existing executable. Only run `node scripts/stage.mjs build` when authorized and Rust or embedded app assets need rebuilding. Changes to docs, sample data and launch scripts need no rebuild. The private README covers prerequisites and removal.

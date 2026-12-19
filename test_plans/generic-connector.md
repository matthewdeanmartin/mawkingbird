# Generic connector: pair the example connector and read it

Build: local `ng serve`, `/canary/`, or Native built from the private host after `make deploy-source`. Accounts: any, including Anonymous. Nothing posts.

Automated tests already cover the client, adapter, store, pager, settings page, thread and profile loading, the Rust command's origin and path checks, and `connector-check` against the example. This plan covers what only a real browser and process can: CORS and the Private Network Access prompt, the Native IPC path, and the screens.

## Setup

- From the repository root run `make connector-example`. Note the token it prints.

## Steps: web

- [ ] 1. Open **Settings → Connections**. Expect a **Connectors** card.
- [ ] 2. Open it. Enter `http://127.0.0.1:7460` and the token, choose **Pair**. If Chrome asks to allow access to devices on your local network, allow it. Expect "Paired with Fakefeed." and a row showing Fakefeed with **Show in Home**, **Check** and **Remove**.
- [ ] 3. Enter a wrong token and choose **Pair**. Expect "The connector refused this pairing token."
- [ ] 4. Open Home. Expect posts marked **🔌 Fakefeed** mixed with the others, with counts but no like, boost or reply buttons.
- [ ] 5. Scroll to the end of Home. Expect older Fakefeed posts to keep arriving until the feed ends.
- [ ] 6. Select a Fakefeed post. Expect its own page with "Replies are not available here." and a link to the original.
- [ ] 7. Select a Fakefeed author. Expect a profile with posts and **Open profile on original site ↗**.
- [ ] 8. Stop the connector (Ctrl+C) and reload Home. Expect the other sources to load and a notice below the feed naming Fakefeed, with a **Connections** link.
- [ ] 9. In Settings, choose **Check**. Expect "Couldn't reach the connector…".
- [ ] 10. Turn **Show in Home** off. Expect no Fakefeed posts and no connector requests on Home.
- [ ] 11. Choose **Remove**. Expect the row to disappear and Home to behave as before pairing.

## Steps: Native

- [ ] 12. Repeat steps 1, 2, 4 and 6 in the desktop app. Expect the same results and no local network prompt.

## Steps: upgrade from built-in Twitter

- [ ] 13. In a browser profile that had the old Twitter connection set up, load this build. Expect no Twitter card in Connections, no Twitter section in Feeds, and `mockingbird_twitter_keys` gone from site storage.

## Findings

(Owner fills this in.)

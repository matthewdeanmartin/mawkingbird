# Import or export RSS subscriptions

Use an OPML file to move your RSS subscriptions between Mawkingbird and another feed reader. The file contains feed addresses and folder names. Saved articles and reading history stay in the reader you exported from.

## Import subscriptions

1. Export your subscriptions as OPML from your old reader.
2. In Mawkingbird, open **Apps → RSS → Manage**.
3. Under **Import & export (OPML)**, choose **Import OPML** and select the file.
4. Wait for the import report. It lists feeds added, feeds you already follow, feeds left out because you reached the limit, and feeds Mawkingbird could not read.

Mawkingbird checks each feed before adding it and keeps its folder path. Folder names below the third level are combined into the third level’s name. If you hit the subscription limit, raise it on the same page and import the same file again. Mawkingbird skips subscriptions you already have.

In the web app, an import can retry feeds through a configured proxy when a direct read fails. If the file includes private feed URLs with access keys, [turn off the proxy](../connections/cors-proxy.md#stop-using-it) before importing.

## Export subscriptions

On the same page, choose **Export OPML**. Open the resulting file in another reader to import the subscriptions.

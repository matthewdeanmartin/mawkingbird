# Check a connection with Connection Doctor

Connection Doctor checks whether your current browser and network can reach services Mawkingbird may use. Run it before opening a paid account or buying credits for a connection.

The check uses public addresses. It does not need a login or key and does not use credentials you already saved.

## Run the check

1. Open **Settings → Connections**.
2. Choose **Check what this network allows**.
3. Choose **Check all connections**.
4. Wait for the summary and review the service you care about.

Results may say that a service works, needs a proxy, or is blocked or unreachable.

## If the control check fails

Treat the other results as unreliable. Your browser may be offline, or the network or an extension may be blocking all checks. Confirm that an ordinary website opens, then choose **Check again**.

## If one service fails

1. Check the service's status-page link when one is available.
2. Choose **Open _host_ in a tab**.
3. Report what the tab shows: a human check, block page, security warning, missing server, timeout, or something else.
4. Read the interpretation Mawkingbird provides.

A successful page load does not always mean Mawkingbird can read the service. The result may tell you that a [CORS proxy](cors-proxy.md) is needed.

## How the check works

Each service is checked in up to three steps:

1. **Reachable.** Can the browser contact the service? If this check fails, try the service in a tab to see whether it is down or something is blocking it.
2. **Readable.** Can Mawkingbird read the reply? A service can open in a tab while its browser permissions prevent Mawkingbird from reading it directly. The result shows when a [CORS proxy](cors-proxy.md) may help.
3. **Through your proxy.** If you have a proxy, services that fail step 2 are tried
   through it. If the proxy works but the connection still fails, check your API key,
   your credit balance, or a permission you haven't granted yet.

A browser doesn't tell a web page why a request failed. That's why Connection Doctor
asks you to open the service in a tab and say what you see.

If the tab shows a “verify you are human” check, your browser reached the service. Mawkingbird’s background request can still be blocked after you finish the check in the tab.

Status-page links go to each service's own status page where it has one. Third-party
outage sites are often out of date for small services, so some rows have no link.

## Results can change

Run the check again after changing networks, disabling a suspected blocker, configuring a proxy, or waiting out a service outage. A result describes this browser on this network at that moment.

Related: [Connections](index.md).

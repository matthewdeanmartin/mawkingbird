# Read other networks with a connector

A connector is a small program on your computer that reads posts from a network Mawkingbird does not support itself. Pair one with Mawkingbird and its posts appear in Home, marked with the network's name.

Mawkingbird does not include connectors for specific networks. You write one yourself or use one someone else wrote. The [connector protocol](https://github.com/matthewdeanmartin/mawkingbird/blob/main/connector/PROTOCOL.md) explains how they work, and includes an example to start from.

## Pair a connector

1. Start the connector. It prints its address, such as `http://127.0.0.1:7460`, and a pairing token.
2. In Mawkingbird, open **Settings → Connections → Connectors**.
3. Enter the address and the token, then choose **Pair**.

The pairing is saved in this browser and shared by all your accounts in it. A connector only answers on the computer it runs on, so pair it again on each device where you run it.

## What you can do

- Read the connector's posts in Home. Turn **Show in Home** off to keep a connector paired without mixing its posts in.
- Open a post or a profile, if the connector supports it. Otherwise the post links to its original page.
- Like, reply and boost are not available. Use the post's original page for those.

## When it stops working

Choose **Check** next to the connector. The message says what went wrong:

- **Couldn't reach the connector:** it is not running, or it does not allow this site. Start it, and check that its allowed origins include the address you use Mawkingbird at.
- **Refused this pairing token:** the connector has a new token. Pair it again with the current one.
- **Needs a different version:** the connector speaks a newer protocol than this version of Mawkingbird.

Home also lists a connector that failed while loading posts, with a link to Connections.

To stop using a connector, choose **Remove**.

Related: [Connections](index.md).

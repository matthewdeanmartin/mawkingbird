# Connect Bluesky

A Bluesky connection merges posts from your Bluesky timeline into Home. You can reply, like, and repost Bluesky posts without leaving Mawkingbird.

## Link the account

1. Open **Settings → Connections → Bluesky**.
2. Choose **Continue with Bluesky**.
3. Sign in on Bluesky's own page with your usual Bluesky login, then approve access.

Bluesky sends you back to the connection page, now linked. Mawkingbird never sees your password, and the link includes your Bluesky direct messages in Chat.

If your account is on a server other than Bluesky's own, open **Use a specific handle or another PDS**, enter your handle, and choose **Continue**.

This also works while browsing anonymously. In that mode you can read and respond to Bluesky posts, but Chat is not available.

## If approval does not work: use an app password

Some self-hosted servers cannot do the approval step yet. Only then, use an app password. Never use your regular Bluesky password.

1. On Bluesky, open **Settings → Privacy and security → App Passwords** and create one.
2. If you want Bluesky direct messages in Mawkingbird Chat, allow direct-message access while creating it.
3. On the connection page, open **Use an app password instead**, enter your handle and the app password, and choose **Link Bluesky**.

## Moderation

Open **Settings → Bluesky moderation**. These settings are saved to your Bluesky account, so bsky.app uses the same ones.

- **Muted words and tags:** posts containing them are collapsed behind a notice you can open. Choose whether to look in text and tags or tags only, for how long, and whether to skip people you follow.
- **Moderation lists:** paste the bsky.app address of a list someone keeps, then mute or block everyone on it.
- **Moderation services:** add a service by its handle. Its labels then apply, and labelled media stays covered.
- **Who can message you:** choose everyone, people you follow, or no one. People you already chat with can keep writing.

To stop notifications from a busy thread, open a post's ••• menu and choose **Mute notifications from this thread**.

## Chat

Bluesky direct messages appear in **Chat** beside your other conversations.

- **Message requests:** messages from people you haven't chatted with wait under **Requests**, apart from your chats. Open one, then choose **Accept** or **Decline**. Replying also accepts it.
- **Reactions:** choose the reaction button under a message and pick an emoji. Choose a reaction to remove your own. Bluesky limits how many reactions you can add to one message.
- **Mute or leave:** use the ••• menu at the top of a conversation. Muting stops its notifications. Leaving removes it from your chats; it comes back if the other person writes again.
- **Delete for me:** use a message's ••• menu. The message is removed from your view only; the other person keeps their copy.

When **New Bluesky group** is available in **Chat**, choose it, enter a group name and the Bluesky handles of the people to add, then choose **Create group**. You can also open a group join link from the same dialog.

## Unlink

Return to the connection page and choose **Unlink**. Mawkingbird forgets the Bluesky link in this browser and, for an approved link, asks Bluesky to revoke its access. If you used an app password, also delete it in Bluesky's settings.

Related: [Choose where a post is published](../posting/destinations.md) and [Add or switch accounts](accounts.md).

# Mastodon 5 delivery plan

1. **Collections.** Add the fourth Mastodon search type and a separate optional topic hashtag on create and edit. Check empty results and clearing the topic.
2. **Media.** Load English browser OCR on demand. Pick cover art for new audio and video in Radio Studio, mini compose and post editing. Existing published attachments keep their artwork.
3. **Polls.** Honor instance limits when writing and editing. Verify six-choice polls, restrictive instances and fallback defaults.

### Acceptance checks

- From Collections search, open a signed-in exact URL result when the origin and signed-in server assign different IDs. Search by title for bundled collections. On create or edit, choose or type one topic. Clearing it sends `tag_name: null` and preserves the collection title.
- Use “Read text from image” on a screenshot in the web composer. The first use loads the English model and OCR engine. Review and edit the resulting description. Radio Studio stages cover art until Attach. Mini compose and post editing update the newly uploaded attachment on the posting server. Native uses OS OCR. Native cover uploads are tracked in [transport gaps](../native-transport-gaps.md).
- On a server advertising six poll options, edit the sixth option and respect its option-length limit. Restrict the duration menu to the instance range. If instance configuration is missing, use fallback limits. Source inputs remain editable when a restored poll exceeds the current limits.

Use scoped checks between sprints and the heavy gates after integration.

[Live acceptance procedure](../../test_plans/mastodon-5.md)

Curator lookup and collection URL retest: [Notifications, Chat and collection discovery](../../test_plans/notification-chat-collections.md).

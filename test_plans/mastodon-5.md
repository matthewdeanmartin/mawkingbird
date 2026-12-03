# Mastodon 5 publishing and collections

Use a web build containing the three sprints, two test accounts, and a server that advertises more than four poll options. Record the build, server version and browser with each run.

| Action | Expected result |
| --- | --- |
| Create a discoverable collection with topic #Radio. From the other signed-in account paste its URL into Collections search. | The result opens the collection members. The topic appears separately from the title. |
| Clear the topic in Mawkingbird and reopen it in Mastodon web. | The title and members remain. The topic is empty. |
| In Radio Studio choose a recording and cover art, attach and publish. | A second client receives a playable recording with the selected thumbnail. |
| In mini compose upload a video, choose different artwork and publish. | The second client shows the new poster. |
| Edit an existing post and attach a new audio or video file. Pick cover art and save. | The new file shows the chosen artwork. Previously published attachments have no cover picker. |
| From a cold browser cache, read text from a screenshot and correct the description before posting. | OCR assets download at first use. The published alt text includes the correction. |
| Create a six-choice poll on the test instance. Edit its sixth choice and save. | All six choices survive. Option length and duration follow the instance configuration. |

### Findings

Awaiting a candidate build and test accounts.

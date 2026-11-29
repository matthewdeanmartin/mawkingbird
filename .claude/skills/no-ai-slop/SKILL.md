---
name: no-ai-slop
description: Edit Mawkingbird help pages or in-app text. Use for docs updates, copy cleanup, fear text, and explanations that have grown into essays inside the app.
---

# Edit Mawkingbird help and UI copy

Write for the person using Mawkingbird. Name the thing they can do, the control they need, or the result they should expect. Use the same ordinary language on a settings screen and in its help page.

## In the app

- Read the string in its template before editing. A button names the action. A hint gives the missing fact. An error says what happened and what the reader can try when there is a next step.
- Cut paragraphs that repeat the heading, explain why the feature was built, or narrate what the code does. If a longer explanation helps someone use the feature or understand a result, put it in the relevant help page and link to it. Load [ui-copy](../ui-copy/SKILL.md) for label, control, and translation rules.
- Keep a disclosure when it changes a decision. “The Bluesky copy is public. Choose Fedi alone for a followers-only post.” gives the reader something to do. “Continue only if you are comfortable” gives them nothing after you’ve already said what the proxy can read.

## In the help docs

- Start with the task. Use the labels and menu paths a reader sees. Check the route, template, and action handler before repeating a path or behavior. For example, ordinary scheduled posts are under **More → Scheduled posts**, even if a confirmation still mentions Drafts.
- State which platform, account, or setting makes a difference when it changes the steps. Say where something is saved or what a proxy sees when that affects the reader’s choice. Keep implementation detail when it helps someone interpret a result or recover from a failure.
- Extend the closest guide before adding a new page. Use the [help docs runbook](../../../ops/HELP_DOCS_RUNBOOK.md) for checking Native behavior, navigation, and the help build.

## Check the edited text in context

- Cut pep talks, generic reassurances, sales claims, throat-clearing, and endings that repeat the page. If a line could be pasted into any app, give it a concrete job or delete it.
- Watch for invented drama, repeated sentence shapes, ornamental dashes and bold, and sentences built around a contrast that adds no information. Use punctuation and formatting that help someone scan or follow the steps.
- Use the same term for the same thing. With the surrounding text visible, check that each sentence adds a fact or helps the reader act. Cut repeated points and split sentences that bury the action.

Adapted from Peter Yang’s No AI Slop. See the [MIT license](LICENSE).

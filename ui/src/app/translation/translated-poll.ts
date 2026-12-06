import { Poll, Translation } from '../platform/api/models';

/** Text translators receive poll choices as the final checkbox-marked lines. */
function pollLines(text: string, count: number): string[] | null {
  if (!count) return null;
  const lines = text.trimEnd().split(/\r?\n/);
  const choices = lines.slice(-count);
  return choices.length === count && choices.every((line) => /^\s*☐\s*\S/.test(line))
    ? lines
    : null;
}

export function translatedBody(text: string, poll?: Poll | null): string {
  if (!poll) return text;
  const lines = pollLines(text, poll.options.length);
  return lines ? lines.slice(0, -poll.options.length).join('\n').trimEnd() : text;
}

export function translatedPoll(
  poll: Poll | null,
  server: Translation['poll'],
  text?: string,
): Poll | null {
  if (!poll) return null;
  const titles =
    server?.id === poll.id
      ? server.options.map((option) => option.title)
      : text
        ? pollLines(text, poll.options.length)
            ?.slice(-poll.options.length)
            .map((line) => line.trim().slice(1).trim())
        : undefined;
  if (titles?.length !== poll.options.length || titles.some((title) => !title)) return poll;
  return { ...poll, options: poll.options.map((option, i) => ({ ...option, title: titles[i] })) };
}

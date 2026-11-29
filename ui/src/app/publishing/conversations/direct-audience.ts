import type { Status } from '../../platform/api/models';

/** Mastodon context can include public replies and DMs with a different audience. */
export function directParticipants(post: Status, ownId: string | undefined) {
  const people = new Map([post.account, ...(post.mentions ?? [])].map((a) => [a.id, a.acct]));
  if (ownId) people.delete(ownId);
  return people;
}

export function sameDirectAudience(
  post: Status,
  ownId: string | undefined,
  expected: ReadonlySet<string>,
): boolean {
  if (post.visibility !== 'direct') return false;
  const audience = directParticipants(post, ownId);
  return audience.size === expected.size && [...audience.keys()].every((id) => expected.has(id));
}

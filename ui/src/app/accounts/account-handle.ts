import { Account } from '../platform/api/models';

/**
 * A fully-qualified `user@host` handle for an account, or null when one cannot
 * be derived.
 *
 * Mastodon returns `acct` as a bare username for accounts local to whichever
 * server answered ("alice") and as a qualified handle for everyone else
 * ("alice@other.social"). The bare form is only meaningful next to the server
 * that produced it — ask a different server about "alice" and you get a
 * different person, or nobody.
 *
 * Anything that has to survive leaving its origin server therefore wants this
 * rather than `acct`: the account's profile URL supplies the missing host, and
 * the result is the one identifier that means the same thing everywhere. Used
 * for the `?handle=` recovery hint on profile links, where the whole point is
 * that the id in the URL may be worthless on arrival.
 *
 * Returns null rather than guessing when there is no URL to take a host from —
 * a wrong handle would send a lookup to the wrong person, which is worse than
 * no hint at all.
 */
export function qualifiedHandle(account: Pick<Account, 'acct' | 'url'>): string | null {
  const acct = account.acct?.replace(/^@/, '').trim();
  if (!acct) {
    return null;
  }
  if (acct.includes('@')) {
    return acct;
  }
  try {
    const host = new URL(account.url).host;
    return host ? `${acct}@${host}` : null;
  } catch {
    return null;
  }
}

/**
 * The handle to show a person, without the leading "@".
 *
 * Mastodon sends accounts on your own server as a bare username, so printing
 * `acct` hides the server for exactly one server: yours. Someone who is
 * "johndoe" on three servers then can't tell their accounts apart.
 *
 * Every non-Mastodon id here carries a `network:` prefix and its adapter has
 * already built the complete handle (a Bluesky handle has no separate host), so
 * those pass through. `host` covers saved accounts with no profile URL.
 */
export function displayHandle(
  account: Pick<Account, 'id' | 'username' | 'acct' | 'url'>,
  host = '',
): string {
  const acct = (account.acct || account.username || '').replace(/^@/, '').trim();
  if (!acct || acct.includes('@') || account.id?.includes(':') || account.id === 'anonymous') {
    return acct;
  }
  return qualifiedHandle({ acct, url: account.url }) ?? (host ? `${acct}@${host}` : acct);
}

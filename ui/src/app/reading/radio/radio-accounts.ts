import { inject, Injectable, Injector } from '@angular/core';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { lacksMastodonServer } from '../../platform/http/mastodon-route.interceptor';
import { Server } from '../../platform/http/server';
import { Auth } from '../../platform/session/auth';

/** A network Radio can publish to: playlist threads, Studio uploads. */
export type RadioNetwork = 'mastodon' | 'bluesky';

/**
 * Where Radio can post for the account in use. Mastodon means a signed-in
 * Mastodon account: the identity itself, or a Bluesky sign-in's Mastodon
 * connector (its token routes `Api` calls to the connector's server). Bluesky
 * means a Bluesky session: the identity, or a Mastodon sign-in's connector.
 */
@Injectable({ providedIn: 'root' })
export class RadioAccounts {
  private readonly auth = inject(Auth);
  private readonly server = inject(Server);
  // Read only when asked: Studio needs the Mastodon answer alone, and the Bluesky
  // session restores itself from storage the first time it is created.
  private readonly injector = inject(Injector);

  get mastodon(): boolean {
    return (
      !this.auth.isAnonymous && !!this.auth.token() && !lacksMastodonServer(this.auth, this.server)
    );
  }

  get blueskyAvailable(): boolean {
    return !!this.injector.get(BlueskySession).session();
  }

  /** Every network this account can post a playlist thread to, its own network first. */
  get networks(): RadioNetwork[] {
    const all: RadioNetwork[] = [
      ...(this.mastodon ? (['mastodon'] as const) : []),
      ...(this.blueskyAvailable ? (['bluesky'] as const) : []),
    ];
    return this.auth.isBlueskyPrimary ? [...all].reverse() : all;
  }
}

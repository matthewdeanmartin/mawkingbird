import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { MASTODON_CONNECTOR_PROFILE_KEY } from '../../connections/mastodon/mastodon-connector';
import { scopedKey } from '../../platform/session/account-scope';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { Server } from '../../platform/http/server';
import { Auth } from '../../platform/session/auth';
import { RadioAccounts } from './radio-accounts';

/** A Bluesky sign-in's Mastodon connector, stored where the app keeps it. */
function connectMastodon(server: string): void {
  localStorage.setItem(
    scopedKey(MASTODON_CONNECTOR_PROFILE_KEY),
    JSON.stringify({ state: 'signed-in', server }),
  );
}

describe('RadioAccounts', () => {
  let auth: Record<string, unknown>;
  let session: ReturnType<typeof signal<object | null>>;

  beforeEach(() => {
    localStorage.clear();
    session = signal(null);
    auth = { isAnonymous: false, isBlueskyPrimary: false, token: signal('t') };
    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: auth },
        { provide: Server, useValue: { baseUrl: signal('https://sea.example') } },
        { provide: BlueskySession, useValue: { session } },
      ],
    });
  });

  it('posts to Mastodon from a Mastodon sign-in, and to Bluesky too once connected', () => {
    const accounts = TestBed.inject(RadioAccounts);
    expect(accounts.networks).toEqual(['mastodon']);
    session.set({ did: 'did:plc:me' });
    expect(accounts.networks).toEqual(['mastodon', 'bluesky']);
  });

  it('puts Bluesky first for a Bluesky sign-in, with Mastodon only through its connector', () => {
    Object.assign(auth, { isBlueskyPrimary: true, token: signal(null) });
    session.set({ did: 'did:plc:me' });
    const accounts = TestBed.inject(RadioAccounts);
    expect(accounts.mastodon).toBe(false);
    expect(accounts.networks).toEqual(['bluesky']);
    Object.assign(auth, { token: signal('connector') });
    connectMastodon('https://sea.example');
    expect(accounts.mastodon).toBe(true);
    expect(accounts.networks).toEqual(['bluesky', 'mastodon']);
  });

  it('posts nowhere signed out', () => {
    Object.assign(auth, { isAnonymous: true });
    expect(TestBed.inject(RadioAccounts).networks).toEqual([]);
  });
});

import { HttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import { Api } from '../../platform/api/api';
import { Account, Status } from '../../platform/api/models';
import { Auth } from '../../platform/session/auth';
import { Server } from '../../platform/http/server';
import { EXTERNAL_FETCH } from '../../platform/http/external-fetch';
import { LanguageDiscoveryService } from './language-discovery-service';

const account = (id: string): Account =>
  ({
    id,
    acct: 'owl@example.test',
    username: 'owl',
    url: 'https://example.test/@owl',
    display_name: 'Owl',
    followers_count: 2,
  }) as Account;
const posts = (): Status[] =>
  [
    'This is the book that we read with our friends.',
    'These are the things which we have been reading about this week.',
  ].map(
    (content, index) =>
      ({
        id: String(index),
        content: `<p>${content}</p>`,
        spoiler_text: '',
        visibility: 'public',
        language: 'en',
        created_at: new Date(Date.now() - (index + 1) * 86400000).toISOString(),
      }) as Status,
  );

describe('LanguageDiscoveryService', () => {
  let service: LanguageDiscoveryService;
  const auth = { kind: signal('mastodon'), token: signal('token'), account: signal(null) };
  const api = {
    directory: vi.fn(),
    resolveReplyMention: vi.fn(),
    relationships: vi.fn(),
    getAccountStatuses: vi.fn(),
    getAccount: vi.fn(),
    follow: vi.fn(),
    unfollow: vi.fn(),
  };
  const http = { get: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    auth.kind.set('mastodon');
    auth.token.set('token');
    api.directory.mockReturnValue(of([account('foreign')]));
    http.get.mockReturnValue(of([]));
    api.resolveReplyMention.mockReturnValue(of({ accounts: [account('home')] }));
    api.relationships.mockReturnValue(of([{ id: 'home' }]));
    api.getAccountStatuses.mockImplementation(() => of(posts()));
    api.getAccount.mockReturnValue(of(account('home')));
    api.follow.mockReturnValue(of({ id: 'home', following: true }));
    TestBed.configureTestingModule({
      providers: [
        { provide: Api, useValue: api },
        { provide: HttpClient, useValue: http },
        { provide: Auth, useValue: auth },
        { provide: Server, useValue: { baseUrl: signal('https://home.test') } },
      ],
    });
    service = TestBed.inject(LanguageDiscoveryService);
    TestBed.tick();
  });
  it('resolves foreign IDs, checks relationships and returns followable home-server cards', () => {
    service.search('en');
    expect(service.people().map((p) => p.account.id)).toEqual(['home']);
    expect(api.getAccountStatuses).toHaveBeenCalledWith('home', {
      limit: 40,
      excludeReblogs: true,
    });
    expect(api.follow).not.toHaveBeenCalled();
    expect(http.get.mock.calls.every(([, options]) => options.context.get(EXTERNAL_FETCH))).toBe(
      true,
    );
  });
  it('preserves successful results when another source fails and does not pad them', () => {
    http.get.mockReturnValue(throwError(() => new Error('unavailable')));
    service.search('en');
    expect(service.partial()).toBe(true);
    expect(service.people()).toHaveLength(1);
    expect(service.busy()).toBe(false);
  });
  it('deduplicates identities and migration targets across directories', () => {
    http.get.mockImplementation((url: string) =>
      of(
        url.includes('directory')
          ? [account('remote'), { ...account('old'), moved: account('new') }]
          : [],
      ),
    );
    service.search('en');
    expect(api.resolveReplyMention).toHaveBeenCalledTimes(1);
    expect(service.people()).toHaveLength(1);
  });
  it('fails closed on missing relationships and excludes blocked or muted people', () => {
    for (const relationships of [
      [],
      [{ id: 'home', blocking: true }],
      [{ id: 'home', muting: true }],
    ]) {
      api.relationships.mockReturnValue(of(relationships));
      service.search('en', true);
      expect(service.people()).toHaveLength(0);
    }
    expect(api.getAccountStatuses).not.toHaveBeenCalled();
  });
  it('retains the search when returning from a profile and clears it on language changes', () => {
    service.search('en');
    service.select('en');
    expect(service.people()).toHaveLength(1);
    service.select('th');
    expect(service.people()).toHaveLength(0);
    expect(service.searched()).toBe(false);
  });
  it('cancels obsolete requests and clears results when accounts change', () => {
    const response = new Subject<Status[]>();
    api.getAccountStatuses.mockReturnValue(response);
    service.search('en');
    expect(response.observed).toBe(true);
    service.select('th');
    expect(response.observed).toBe(false);
    auth.token.set('other-token');
    TestBed.tick();
    expect(service.people()).toEqual([]);
  });
  it('does no discovery for anonymous visitors', () => {
    auth.kind.set('anonymous');
    TestBed.tick();
    service.search('en');
    expect(api.directory).not.toHaveBeenCalled();
    expect(http.get).not.toHaveBeenCalled();
  });
  it('rechecks relationships before following and respects a newly blocked account', () => {
    api.relationships.mockReturnValue(of([{ id: 'home', blocking: true }]));
    service.follow(account('home')).subscribe();
    expect(api.follow).not.toHaveBeenCalled();
    api.relationships.mockReturnValue(of([{ id: 'home' }]));
    service.follow(account('home')).subscribe();
    expect(api.follow).toHaveBeenCalledWith('home');
  });
  it('bounds the candidate checks and concurrency', () => {
    api.directory.mockReturnValue(
      of(
        Array.from({ length: 80 }, (_, index) => ({
          ...account(String(index)),
          acct: `user${index}@example.test`,
        })),
      ),
    );
    const lookup = new Subject<{ accounts: Account[] }>();
    api.resolveReplyMention.mockReturnValue(lookup);
    service.search('en');
    expect(api.resolveReplyMention).toHaveBeenCalledTimes(4);
    lookup.complete();
    expect(api.resolveReplyMention).toHaveBeenCalledTimes(40);
    expect(service.more()).toBe(true);
  });
});

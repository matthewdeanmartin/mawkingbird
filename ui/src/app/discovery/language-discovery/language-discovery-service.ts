import { HttpClient } from '@angular/common/http';
import { effect, inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  defer,
  finalize,
  forkJoin,
  from,
  map,
  mergeMap,
  Observable,
  of,
  Subscription,
  switchMap,
  timeout,
  toArray,
} from 'rxjs';
import { qualifiedHandle } from '../../accounts/account-handle';
import { Api } from '../../platform/api/api';
import { Account, Relationship, Status } from '../../platform/api/models';
import { Auth } from '../../platform/session/auth';
import { Server } from '../../platform/http/server';
import { externalFetch } from '../../platform/http/external-fetch';
import { AccountWithMatches } from '../search/account-refine';
import { discoveryPerson, discoveryPostConfidence, discoveryRelationship, postingEvidence } from './language-evidence';
import { discoverySources } from './discovery-sources';

export interface LanguagePerson extends AccountWithMatches {
  possible: boolean;
}

/** One bounded, session-only search, retained when returning from a profile. */
@Injectable({ providedIn: 'root' })
export class LanguageDiscoveryService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly server = inject(Server);
  readonly people = signal<LanguagePerson[]>([]);
  readonly relationships = signal<Record<string, Relationship>>({});
  readonly busy = signal(false);
  readonly partial = signal(false);
  readonly searched = signal(false);
  readonly more = signal(false);
  private language = '';
  private identity = '';
  private pending: Account[] = [];
  private seen = new Set<string>();
  private round = 0;
  private cursors = new Map<string, string>();
  private ended = new Set<string>();
  private work?: Subscription;

  constructor() {
    effect(() => {
      const key = `${this.auth.kind()}:${this.server.baseUrl()}:${this.auth.token()}`;
      if (key !== this.identity) {
        this.identity = key;
        this.reset('');
      }
    });
  }

  select(language: string): void {
    if (language !== this.language) this.reset(language);
  }

  private reset(language: string): void {
    this.work?.unsubscribe();
    this.language = language;
    this.pending = [];
    this.seen.clear();
    this.cursors.clear();
    this.ended.clear();
    this.round = 0;
    this.people.set([]);
    this.relationships.set({});
    this.partial.set(false);
    this.searched.set(false);
    this.busy.set(false);
    this.more.set(false);
  }

  private read<T>(request: Observable<T>, fallback: T): Observable<T> {
    return request.pipe(
      timeout(12000),
      catchError(() => {
        this.partial.set(true);
        return of(fallback);
      }),
    );
  }

  private sources(): Observable<Account[]> {
    const { hosts, tags } = discoverySources(this.language);
    const tagged = new Set<string>();
    const offset = this.round++ * 80;
    const directories = [
      this.read(this.api.directory({ order: 'active', local: false, limit: 80, offset }), []),
    ];
    for (const host of hosts) {
      if (`https://${host}` === this.server.baseUrl()) continue;
      directories.push(
        this.read(
          this.http.get<Account[]>(`https://${host}/api/v1/directory`, {
            context: externalFetch(),
            params: { order: 'active', local: 'true', limit: 80, offset },
          }),
          [],
        ),
      );
    }
    // Two independent federation views; a failed source never erases another.
    for (const host of ['mastodon.social', 'mastodon.world']) {
      for (const tag of tags) {
        const url = `https://${host}/api/v1/timelines/tag/${encodeURIComponent(tag)}`;
        if (this.ended.has(url)) continue;
        const cursor = this.cursors.get(url);
        directories.push(
          this.read(
            this.http
              .get<Status[]>(url, {
                context: externalFetch(),
                params: { limit: 40, ...(cursor ? { max_id: cursor } : {}) },
              })
              .pipe(
                map((posts) => {
                  const next = posts.at(-1)?.id;
                  if (!next || next === cursor) this.ended.add(url);
                  else this.cursors.set(url, next);
                  return posts
                    .filter(
                      (post) => !post.reblog && !!discoveryPostConfidence(post, this.language),
                    )
                    .map((post) => {
                      const handle = qualifiedHandle(post.account)?.toLowerCase();
                      if (handle) tagged.add(handle);
                      return post.account;
                    });
                }),
              ),
            [],
          ),
        );
      }
    }
    return from(directories).pipe(
      mergeMap((request) => request, 3),
      toArray(),
      map((groups) =>
        groups
          .flat()
          .sort(
            (a, b) =>
              Number(tagged.has(qualifiedHandle(b)?.toLowerCase() ?? '')) -
              Number(tagged.has(qualifiedHandle(a)?.toLowerCase() ?? '')),
          ),
      ),
    );
  }

  search(language: string, restart = false): void {
    if (this.busy() || this.auth.kind() !== 'mastodon' || !this.auth.token()) return;
    if (!restart && language === this.language && this.round >= 3 && !this.pending.length) return;
    if (restart) {
      const people = language === this.language ? this.people() : [];
      const relationships = language === this.language ? this.relationships() : {};
      this.reset(language);
      this.people.set(people);
      this.relationships.set(relationships);
    } else this.select(language);
    this.busy.set(true);
    this.searched.set(true);
    this.partial.set(false);
    this.work = (this.pending.length ? of([] as Account[]) : this.sources())
      .pipe(
        map((accounts) => {
          for (const candidate of accounts) {
            if (this.pending.length >= 160) break;
            const account = candidate.moved ?? candidate;
            const handle = qualifiedHandle(account)?.toLowerCase();
            if (!handle || this.seen.has(handle) || !discoveryPerson(account)) continue;
            this.seen.add(handle);
            this.pending.push(account);
          }
          // A click checks at most 40 people, with at most four requests in flight.
          return this.pending.splice(0, 40);
        }),
        switchMap((accounts) =>
          from(accounts).pipe(
            mergeMap((account) => {
              const handle = qualifiedHandle(account)!;
              return this.read(
                this.api
                  .resolveReplyMention(handle)
                  .pipe(
                    map(
                      (result) =>
                        result.accounts.find(
                          (a) => qualifiedHandle(a)?.toLowerCase() === handle.toLowerCase(),
                        ) ?? null,
                    ),
                  ),
                null,
              );
            }, 4),
            toArray(),
          ),
        ),
        map((accounts) => [
          ...new Map(
            accounts.filter((a): a is Account => !!a && discoveryPerson(a)).map((a) => [a.id, a]),
          ).values(),
        ]),
        switchMap((accounts) =>
          accounts.length
            ? this.read(this.api.relationships(accounts.map((a) => a.id)), []).pipe(
                map((rels) => {
                  const relationships = Object.fromEntries(rels.map((rel) => [rel.id, rel]));
                  this.relationships.update((current) => ({ ...current, ...relationships }));
                  const checked = new Set(accounts.map((account) => account.id));
                  this.people.update((current) =>
                    current.filter(
                      (item) =>
                        !checked.has(item.account.id) ||
                        discoveryRelationship(relationships[item.account.id]),
                    ),
                  );
                  // Fail closed when relationship checks fail: never show an unchecked block/mute.
                  return accounts.filter(
                    (a) =>
                      a.id !== this.auth.account()?.id &&
                      discoveryRelationship(relationships[a.id]),
                  );
                }),
              )
            : of([]),
        ),
        switchMap((accounts) =>
          from(accounts).pipe(
            mergeMap(
              (account) =>
                this.read(
                  this.api.getAccountStatuses(account.id, { limit: 40, excludeReblogs: true }).pipe(
                    map((posts) => {
                      const evidence = postingEvidence(posts, language);
                      return evidence
                        ? { account, matchingPosts: evidence.posts, possible: evidence.possible }
                        : null;
                    }),
                  ),
                  null,
                ),
              4,
            ),
            toArray(),
          ),
        ),
        finalize(() => {
          this.busy.set(false);
          this.more.set(this.pending.length > 0 || this.round < 3);
        }),
      )
      .subscribe((items) => {
        this.people.update((current) =>
          [
            ...new Map(
              [...current, ...items.filter((item): item is LanguagePerson => !!item)].map(
                (item) => [item.account.id, item],
              ),
            ).values(),
          ].sort(
            (a, b) =>
              Number(a.possible) - Number(b.possible) ||
              Date.parse(b.matchingPosts[0].created_at) -
                Date.parse(a.matchingPosts[0].created_at) ||
              b.account.followers_count - a.account.followers_count,
          ),
        );
      });
  }

  /** Recheck availability and the reader's relationship immediately before writing. */
  follow(account: Account, unfollow = false): Observable<Relationship | null> {
    const token = this.auth.token();
    const server = this.server.baseUrl();
    return defer(() =>
      forkJoin([this.api.getAccount(account.id), this.api.relationships([account.id])]),
    ).pipe(
      switchMap(([fresh, rels]) =>
        !!token &&
        token === this.auth.token() &&
        server === this.server.baseUrl() &&
        this.auth.kind() === 'mastodon' &&
        discoveryPerson(fresh) &&
        discoveryRelationship(rels[0])
          ? unfollow
            ? this.api.unfollow(fresh.id)
            : this.api.follow(fresh.id)
          : of(null),
      ),
      map((rel) => {
        if (rel && token === this.auth.token() && server === this.server.baseUrl())
          this.relationships.update((current) => ({ ...current, [rel.id]: rel }));
        return rel;
      }),
    );
  }
}

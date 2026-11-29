import { Injectable, inject } from '@angular/core';
import { ReadCache } from '../platform/offline/read-cache';
import type { PagedState, ValueState } from './lite-store';

/** Loaded reading only: no search, writing, speculative requests or separate quota. */
export function readingKey(key: string): string | null {
  return key === 'home' || /^(profile-posts|status|context|profile):/.test(key)
    ? `/lite-reading/v1/${encodeURIComponent(key)}`
    : null;
}

export const MAX_READING_POSTS = 200;

/** Keep a bounded window around the reader, with a cursor matching its last post. */
export function readingWindow<T>(state: PagedState<T>): PagedState<T> {
  const anchor = state.items.findIndex((item) => (item as { id: string }).id === state.anchorId);
  let end = Math.min(
    state.items.length,
    Math.max(MAX_READING_POSTS, anchor + MAX_READING_POSTS / 2),
  );
  // An AT Protocol cursor belongs to a page, never to an individual post.
  // End the saved window at an actual page boundary so Load more can resume.
  const boundaries = state.pageEnds;
  if (boundaries && end < state.items.length) {
    let boundary = end - 1;
    while (
      boundary >= Math.max(0, anchor) &&
      !Object.hasOwn(boundaries, (state.items[boundary] as { id: string }).id)
    )
      boundary--;
    end = boundary >= Math.max(0, anchor) ? boundary + 1 : state.items.length;
  }
  const start = Math.max(0, end - MAX_READING_POSTS);
  const items = state.items.slice(start, end);
  const trimmedOlder = end < state.items.length;
  const lastId = (items.at(-1) as { id: string } | undefined)?.id;
  const continuation = lastId && boundaries ? boundaries[lastId] : lastId;
  const retained = new Set(items.map((item) => (item as { id: string }).id));
  return {
    ...state,
    ...(boundaries && {
      pageEnds: Object.fromEntries(Object.entries(boundaries).filter(([id]) => retained.has(id))),
    }),
    items,
    incoming: state.incoming.slice(0, MAX_READING_POSTS),
    cursor: trimmedOlder ? (continuation ?? undefined) : state.cursor,
    done: trimmedOlder ? !continuation : state.done,
    loading: false,
    refreshing: false,
    failed: false,
    fromSaved: true,
  };
}

@Injectable({ providedIn: 'root' })
export class LiteReadingCache {
  private readonly cache = inject(ReadCache);

  async page<T>(scope: string, key: string): Promise<PagedState<T> | null> {
    const value = await this.read(scope, key);
    if (!value || !Array.isArray(value['items']) || !Array.isArray(value['incoming'])) return null;
    if (
      ![...value['items'], ...value['incoming']].every(
        (item) => item && typeof item.id === 'string',
      )
    )
      return null;
    if (typeof value['loadedAt'] !== 'number') return null;
    return readingWindow(value as unknown as PagedState<T>);
  }

  async value<T>(scope: string, key: string): Promise<ValueState<T> | null> {
    const value = await this.read(scope, key);
    if (!value || value['value'] == null || typeof value['loadedAt'] !== 'number') return null;
    return {
      ...(value as unknown as ValueState<T>),
      loading: false,
      failed: false,
      fromSaved: true,
    };
  }

  savePage<T>(scope: string, key: string, state: PagedState<T>): void {
    if (!state.items.length || state.loading || state.refreshing || state.loadedAt === null) return;
    this.save(scope, key, readingWindow(state));
  }

  saveValue<T>(scope: string, key: string, state: ValueState<T>): void {
    if (state.value === null || state.loading || state.loadedAt === null) return;
    this.save(scope, key, state);
  }

  private async read(scope: string, key: string): Promise<Record<string, unknown> | null> {
    const path = readingKey(key);
    if (!scope || !path) return null;
    const saved = await this.cache.get(scope, path);
    if (!saved) return null;
    try {
      const value: unknown = JSON.parse(saved.body);
      return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }

  private save(scope: string, key: string, value: unknown): void {
    const path = readingKey(key);
    if (scope && path) void this.cache.save(scope, path, value, null);
  }
}

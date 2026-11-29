import {
  DestroyRef,
  ElementRef,
  Signal,
  WritableSignal,
  afterRenderEffect,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { LiteStore, PagedState, applyIncoming } from './lite-store';

/**
 * Keeps the reader's place in a Lite list (spec/lite-next-hour.md, Sprint B).
 *
 * - Newer posts found by a refresh go straight on top only while the reader
 *   is at the top already; anywhere else they wait behind the "new posts"
 *   pill, so nothing shifts under the post being read.
 * - Leaving the screen records the first post in view; coming back scrolls to
 *   it, so Home → a thread → Home lands where the reader was.
 *
 * Items must carry `data-lite-item="<id>"`. Call from a constructor.
 */
export function keepPlace<T>(held: Signal<WritableSignal<PagedState<T>>>): {
  showIncoming: () => void;
} {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const store = inject(LiteStore);
  const atTop = () => typeof window === 'undefined' || window.scrollY < TOP_SLACK_PX;

  effect(() => {
    const state = held();
    if (state().incoming.length && atTop()) {
      untracked(() => state.update(applyIncoming));
    }
  });

  const restored = new WeakSet<object>();
  afterRenderEffect(() => {
    const state = held();
    const value = state();
    if (value.loading || restored.has(state)) return;
    restored.add(state);
    const anchor = value.anchorId;
    if (!anchor) return;
    const escaped = typeof CSS !== 'undefined' ? CSS.escape(anchor) : anchor;
    const element = host.querySelector(`[data-lite-item="${escaped}"]`);
    if (element && typeof window !== 'undefined') {
      window.scrollBy({
        top: element.getBoundingClientRect().top - (value.anchorOffset ?? CHROME_PX),
        behavior: 'instant',
      });
    }
  });

  const capture = () => {
    const state = held();
    if (state().loading || !state().items.length) return;
    const first = [...host.querySelectorAll<HTMLElement>('[data-lite-item]')].find(
      (element) => element.getBoundingClientRect().bottom > CHROME_PX,
    );
    if (!first) return;
    const id = first.dataset['liteItem'] ?? null;
    const offset = first.getBoundingClientRect().top;
    if (state().anchorId !== id || state().anchorOffset !== offset) {
      state.update((s) => ({ ...s, anchorId: id, anchorOffset: offset }));
      store.savePlace(state);
    }
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onScroll = () => {
    clearTimeout(timer);
    timer = setTimeout(capture, 200);
  };
  const onHidden = () => {
    if (document.visibilityState === 'hidden') capture();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pagehide', capture);
  document.addEventListener('visibilitychange', onHidden);
  inject(DestroyRef).onDestroy(() => {
    clearTimeout(timer);
    capture();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pagehide', capture);
    document.removeEventListener('visibilitychange', onHidden);
  });

  return {
    showIncoming: () => {
      held().update(applyIncoming);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
    },
  };
}

/** Within this many pixels of the top counts as "at the top". */
const TOP_SLACK_PX = 120;
/** Roughly Lite's sticky top bar; posts under it are not "in view". */
const CHROME_PX = 60;

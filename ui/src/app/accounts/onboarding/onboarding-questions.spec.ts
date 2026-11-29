import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Auth } from '../../platform/session/auth';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { FeatureFlags } from '../../platform/build/feature-flags';
import { UiLocale } from '../../i18n/locale';
import { SupporterStatus } from '../mawkingbird/supporter-status';
import { AnonymousFollows } from '../anonymous/anonymous-follows';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { MastodonConnector } from '../../connections/mastodon/mastodon-connector';
import { Pseudonymity } from '../pseudonymity';
import { KnownLanguages } from '../../language/trend-language-filter';
import { TrustedAccounts } from '../trusted-accounts';
import {
  ONBOARDING_QUESTIONS,
  OnboardingContext,
  OnboardingServer,
  ServerSettings,
} from './onboarding-questions';

const question = (id: string) => {
  const found = ONBOARDING_QUESTIONS.find((q) => q.id === id);
  if (!found) throw new Error(`no question ${id}`);
  return found;
};

function context(server: ServerSettings | null = null): OnboardingContext {
  const state = signal(server);
  return {
    auth: TestBed.inject(Auth),
    prefs: TestBed.inject(ClientPrefs),
    pseudonymity: TestBed.inject(Pseudonymity),
    trust: TestBed.inject(TrustedAccounts),
    flags: TestBed.inject(FeatureFlags),
    bsky: TestBed.inject(BlueskySession),
    connector: TestBed.inject(MastodonConnector),
    anonFollows: TestBed.inject(AnonymousFollows),
    supporter: TestBed.inject(SupporterStatus),
    locale: TestBed.inject(UiLocale),
    known: TestBed.inject(KnownLanguages),
    server: {
      state,
      write: async (field, value) => state.update((s) => (s ? { ...s, [field]: value } : s)),
    } as OnboardingServer,
    wantsLearning: signal(false),
  };
}

const visible = (ctx: OnboardingContext) =>
  ONBOARDING_QUESTIONS.filter((q) => q.when(ctx)).map((q) => q.id);

const SERVER: ServerSettings = {
  locked: false,
  discoverable: true,
  indexable: false,
  privacy: 'public',
  language: '',
};

describe('onboarding questions', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
  });

  it('starts with alt text required and allows opting out during onboarding', () => {
    const ctx = context();
    const altText = question('alt-text');
    expect(altText.read?.(ctx)).toBe(true);
    altText.apply?.(ctx, false);
    expect(altText.read?.(ctx)).toBe(false);
    expect(ctx.prefs.requireAltText()).toBe(false);
  });

  describe('signed in to Mastodon', () => {
    beforeEach(() => {
      localStorage.setItem('mastodon_mock_account_mode', 'mastodon');
      localStorage.setItem('mastodon_mock_token', 'alice-token');
    });

    it('asks pseudonymity first, and a yes opens the lock-down cards', () => {
      const ctx = context(SERVER);
      expect(visible(ctx)[0]).toBe('pseudonymous');
      expect(visible(ctx)).not.toContain('pa-locked');

      question('pseudonymous').apply?.(ctx, 'yes');

      expect(visible(ctx)).toEqual(
        expect.arrayContaining(['pa-locked', 'pa-discoverable', 'pa-clean', 'pa-reminder']),
      );
      expect(question('pa-locked').suggest?.(ctx)).toBe(true);
      expect(question('visibility').suggest?.(ctx)).toBe('private');
    });

    it('writes "keep me out of suggestions" as discoverable = false', async () => {
      const ctx = context(SERVER);
      await question('pa-discoverable').apply?.(ctx, true);
      expect(ctx.server.state()?.discoverable).toBe(false);
      expect(question('pa-discoverable').read?.(ctx)).toBe(true);
    });

    it('hides server cards until the server settings have loaded', () => {
      const ctx = context(null);
      question('pseudonymous').apply?.(ctx, 'yes');
      expect(visible(ctx)).not.toContain('pa-locked');
      expect(visible(ctx)).not.toContain('visibility');
      expect(visible(ctx)).toContain('pa-clean');
    });
  });

  it('offers no pseudonymity or server cards to the Anonymous account', () => {
    TestBed.inject(Auth).enterAnonymous('https://mastodon.social');
    const ids = visible(context(SERVER));
    for (const id of ['pseudonymous', 'pa-locked', 'visibility', 'post-language']) {
      expect(ids).not.toContain(id);
    }
    expect(ids).toContain('theme');
  });

  it('leaves AI and analytics questions out of the tour', () => {
    expect(ONBOARDING_QUESTIONS.map((q) => q.id)).not.toContain('ai');
    expect(ONBOARDING_QUESTIONS.map((q) => q.id)).not.toContain('analytics');
  });

  it('offers Zen mode as a choice and applies both answers', () => {
    const ctx = context();
    const zen = question('zen');
    expect(zen.control.kind).toBe('choice');
    zen.apply?.(ctx, 'zen');
    expect(ctx.prefs.zenMode()).toBe(true);
    expect(zen.read?.(ctx)).toBe('zen');
    zen.apply?.(ctx, 'full');
    expect(ctx.prefs.zenMode()).toBe(false);
  });

  it('applies all three unfamiliar-language choices without granting AI spending permission', () => {
    const ctx = context();
    ctx.prefs.setKnownLanguages(['es']);
    const q = question('unfamiliar-posts');
    expect(q.when(ctx)).toBe(true);
    const ai = ctx.prefs.autoTranslateUsesAi();
    q.apply?.(ctx, 'translate');
    expect(ctx.prefs.autoTranslateMode()).toBe('view');
    expect(ctx.prefs.translateAllForeign()).toBe(true);
    expect(ctx.prefs.hideForeignLangPosts()).toBe(false);
    q.apply?.(ctx, 'hide');
    expect(ctx.prefs.hideForeignLangPosts()).toBe(true);
    expect(ctx.prefs.translateAllForeign()).toBe(false);
    q.apply?.(ctx, 'original');
    expect(ctx.prefs.hideForeignLangPosts()).toBe(false);
    expect(ctx.prefs.autoTranslateMode()).toBe('off');
    expect(ctx.prefs.autoTranslateUsesAi()).toBe(ai);
  });

  it('leaves at most one posting-pace setting on', () => {
    const ctx = context();
    ctx.prefs.setConfirmBeforePost(true);
    ctx.prefs.setDelayedSend(true);
    const pace = question('posting-pace');
    expect(pace.read?.(ctx)).toBe('delay');

    pace.apply?.(ctx, 'confirm');
    expect([
      ctx.prefs.confirmBeforePost(),
      ctx.prefs.delayedSend(),
      ctx.prefs.thoughtfulPosting(),
    ]).toEqual([true, false, false]);
  });

  it('opens the learning cards for multilingual readers only', () => {
    const ctx = context();
    ctx.prefs.setKnownLanguages(['en']);
    expect(visible(ctx)).not.toContain('learning');

    ctx.prefs.setKnownLanguages(['en', 'de']);
    expect(visible(ctx)).toContain('learning');
    expect(visible(ctx)).not.toContain('learning-help');

    question('learning').apply?.(ctx, ['de']);
    expect(ctx.prefs.knownLanguages()).toEqual(['en']);
    expect(visible(ctx)).toEqual(expect.arrayContaining(['learning-help', 'unfamiliar-posts']));
  });

  it('shows the Plus card only when the Plus flag is on', () => {
    const ctx = context();
    ctx.flags.setState('mawkingbird-plus', 'off');
    expect(visible(ctx)).not.toContain('plus');
    ctx.flags.setState('mawkingbird-plus', 'production');
    expect(visible(ctx)).toContain('plus');
  });

  it('keeps every card to a short question and at most two sentences', () => {
    const ctx = context(SERVER);
    for (const q of ONBOARDING_QUESTIONS) {
      expect(q.title(ctx).length, q.id).toBeLessThanOrEqual(60);
      const help = q.help?.(ctx) ?? '';
      expect(help.split(/[.!?](\s|$)/).filter((s) => s.trim()).length, q.id).toBeLessThanOrEqual(2);
    }
  });
});

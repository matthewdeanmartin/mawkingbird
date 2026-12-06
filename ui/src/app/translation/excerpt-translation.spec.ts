import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { AutoTranslateEligibility } from '../language/trend-language-filter';
import { ClientPrefs } from '../platform/storage/client-prefs';
import { AnonymousCapabilities } from '../accounts/anonymous/anonymous-capabilities';
import { Poll, Status } from '../platform/api/models';
import { post } from '../testing/forum-fixtures';
import { ExcerptTranslation } from './excerpt-translation';
import { TranslationRouter } from './translation-router';
import { translatedPoll, translatedBody } from './translated-poll';

@Component({
  imports: [ExcerptTranslation],
  template: '<div [appExcerptTranslation]="message()" #t="excerptTranslation">{{ t.text() }}</div>',
})
class TestExcerpt {
  readonly message = signal<Status | null>(post('1', 'alice', { visibility: 'direct' }));
}

describe('ExcerptTranslation', () => {
  it('starts a visible notification once and discards a late translation after the row changes', async () => {
    let enter: () => void = () => {
      throw new Error('observer was never attached');
    };
    let finish!: (value: { kind: 'text'; text: string }) => void;
    const translate = vi.fn(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          enter = () => callback([{ isIntersecting: true }]);
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    try {
      TestBed.configureTestingModule({
        providers: [
          { provide: TranslationRouter, useValue: { translate, aiConnected: () => false } },
          { provide: AutoTranslateEligibility, useValue: { shouldTranslate: () => true } },
          { provide: AnonymousCapabilities, useValue: { canUseServerActions: true } },
          { provide: ClientPrefs, useValue: { autoTranslateMode: () => 'view' } },
        ],
      });
      const fixture = TestBed.createComponent(TestExcerpt);
      fixture.componentInstance.message.set(post('2', 'alice'));
      fixture.detectChanges();
      expect(translate).not.toHaveBeenCalled();
      enter();
      enter();
      expect(translate).toHaveBeenCalledTimes(1);
      fixture.componentInstance.message.set(null);
      fixture.detectChanges();
      finish({ kind: 'text', text: 'Old reply' });
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent).toBe('');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('translates private chat on hover with the browser until external translation is enabled', async () => {
    const translate = vi.fn().mockResolvedValue({ kind: 'text', text: 'Hello' });
    const external = signal(false);
    TestBed.configureTestingModule({
      providers: [
        { provide: TranslationRouter, useValue: { translate, aiConnected: () => true } },
        { provide: AutoTranslateEligibility, useValue: { shouldTranslate: () => true } },
        { provide: AnonymousCapabilities, useValue: { canUseServerActions: true } },
        {
          provide: ClientPrefs,
          useValue: { autoTranslateMode: () => 'hover', translatePrivateExternally: external },
        },
      ],
    });
    const fixture = TestBed.createComponent(TestExcerpt);
    fixture.detectChanges();
    expect(translate).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('div').dispatchEvent(new Event('mouseenter'));
    await fixture.whenStable();
    expect(translate).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'auto',
        aiAvailable: false,
        skip: expect.arrayContaining(['openrouter', 'apertium', 'mymemory']),
      }),
    );
    expect(fixture.nativeElement.textContent).toContain('Hello');
    external.set(true);
    await fixture.whenStable();
    expect(translate).toHaveBeenLastCalledWith(
      expect.objectContaining({ aiAvailable: true, skip: ['mastodon', 'misskey'] }),
    );
    fixture.componentInstance.message.set(null);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('');
  });
});

describe('translated poll options', () => {
  const poll: Poll = {
    id: '4',
    options: [
      { title: 'Ja', votes_count: 7 },
      { title: 'Nein', votes_count: 1 },
    ],
    own_votes: [1],
    voted: true,
    multiple: false,
    expired: false,
    expires_at: null,
    voters_count: 8,
    votes_count: 8,
  };
  it('maps server and plain text choices onto the same voting positions and counts', () => {
    const server = { id: poll.id, options: [{ title: 'Yes' }, { title: 'No' }] };
    for (const shown of [
      translatedPoll(poll, server),
      translatedPoll(poll, null, 'Question?\n☐ Yes\n☐ No'),
    ]) {
      expect(shown).toEqual({
        ...poll,
        options: [
          { title: 'Yes', votes_count: 7 },
          { title: 'No', votes_count: 1 },
        ],
      });
    }
    expect(translatedPoll(poll, null, 'Question?\n☐ Yes')).toBe(poll);
    expect(translatedPoll(poll, undefined)).toBe(poll);
    expect(translatedBody('Question?\n☐ Yes\n☐ No', poll)).toBe('Question?');
  });
});

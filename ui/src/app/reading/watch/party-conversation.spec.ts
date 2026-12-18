import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { PartyConversation } from './party-conversation';
import { WatchPartyPrefs } from '../videos/watch-party-prefs';
import { StatusCard } from '../../posts/status-card/status-card';
import { Status } from '../../platform/api/models';
import { Api } from '../../platform/api/api';
import { Auth } from '../../platform/session/auth';
import { Streaming, StreamEvent } from '../../platform/api/streaming';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { AnonymousAccount } from '../../accounts/anonymous/anonymous-account';
import { StatusVisibility } from '../../moderation/status-visibility';
import { YoutubeFeeds } from '../videos/youtube-feeds';
import { YoutubeComments } from './youtube-comments';

@Component({
  selector: 'app-youtube-comments',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '',
})
class YoutubeCommentsStub {
  readonly videoId = input('');
  readonly quoted = output<unknown>();
}

@Component({
  selector: 'app-status-card',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '{{status()?.id}}',
})
class Card {
  readonly status = input<Status>();
  readonly filterContext = input('thread');
  readonly partyTagsEnabled = input(false);
  readonly partyTagAdded = output<string>();
  readonly changed = output<Status>();
  readonly deleted = output<Status>();
  readonly replied = output<Status>();
  readonly replaced = output<{ previous: Status; next: Status }>();
  readonly showOwnReplies = input(true);
}
const post = (id: string): Status =>
  ({
    id,
    url: `https://social.test/posts/${id}`,
    created_at: `2026-10-07T12:00:0${id}Z`,
    edited_at: null,
    account: { id: 'author' },
    media_attachments: [],
    content: '',
    tags: [],
  }) as unknown as Status;

describe('Temporary party conversations', () => {
  let fixture: ComponentFixture<PartyConversation>;
  let feeds: Map<string, Subject<Status[]>>;
  let streams: Map<string, Subject<StreamEvent>>;
  let api: { tagTimeline: ReturnType<typeof vi.fn>; postStatus: ReturnType<typeof vi.fn> };
  let posted: Subject<Status>;
  const linked = signal(false);
  const bskyPost = vi.fn();
  const viewer = { did: 'did:plc:me', handle: 'me.bsky.social' };
  const native = signal(false);
  const kind = signal<string | null>('mastodon');
  const exitAnonymous = vi.fn();
  beforeEach(() => {
    linked.set(false);
    bskyPost.mockReset();
    native.set(false);
    kind.set('mastodon');
    exitAnonymous.mockClear();
    localStorage.clear();
    posted = new Subject<Status>();
    feeds = new Map();
    streams = new Map();
    api = {
      tagTimeline: vi.fn((tag: string) => {
        const feed = new Subject<Status[]>();
        feeds.set(tag, feed);
        return feed;
      }),
      postStatus: vi.fn(() => posted),
    };
    TestBed.configureTestingModule({
      imports: [PartyConversation],
      providers: [
        { provide: Api, useValue: api },
        {
          provide: BlueskySession,
          useValue: { linked, session: () => (linked() ? viewer : null) },
        },
        { provide: BlueskyApi, useValue: { post: bskyPost } },
        provideRouter([{ path: '**', children: [] }]),
        {
          provide: Auth,
          useValue: {
            kind,
            identityKey: () => kind(),
            get isAnonymous() {
              return kind() === 'anonymous';
            },
            exitAnonymous,
          },
        },
        {
          provide: Streaming,
          useValue: {
            open: ({ tag }: { tag: string }) => {
              const stream = new Subject<StreamEvent>();
              streams.set(tag, stream);
              return stream;
            },
          },
        },
        { provide: AnonymousPublicApi, useValue: {} },
        { provide: YoutubeFeeds, useValue: { canReadDetails: () => native() } },
        { provide: AnonymousAccount, useValue: { server: signal('https://social.test') } },
        {
          provide: StatusVisibility,
          useValue: {
            rendersNothing: (status: Status) =>
              status.filtered?.some((filter) => filter.filter.filter_action === 'hide') ?? false,
            activeFilters: (status: Status) => status.filtered ?? [],
          },
        },
      ],
    });
    TestBed.overrideComponent(PartyConversation, {
      remove: { imports: [StatusCard, YoutubeComments] },
      add: { imports: [Card, YoutubeCommentsStub] },
    });
    fixture = TestBed.createComponent(PartyConversation);
    fixture.componentRef.setInput('session', 'first');
    fixture.detectChanges();
  });
  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });
  function items(): { status: Status; context: string }[] {
    return (
      fixture.componentInstance as unknown as { mixed(): { status: Status; context: string }[] }
    ).mixed();
  }
  it('offers a sign-in that comes back here when the reader cannot chat', () => {
    const link = () =>
      fixture.nativeElement.querySelector('a[href^="/login/mastodon"]') as HTMLAnchorElement | null;
    expect(link()).toBeNull();
    kind.set('anonymous');
    fixture.componentRef.setInput('signInNext', '/watch?post=1&youtube=abc');
    fixture.detectChanges();
    const query = new URL(link()!.href).searchParams;
    expect(link()!.textContent).toContain('Sign in with Mastodon');
    expect(query.get('next')).toBe('/watch?post=1&youtube=abc');
    expect(query.has('add')).toBe(false);
    link()!.click();
    expect(exitAnonymous).toHaveBeenCalled();
    // Someone on another network adds an account instead of being sent Home.
    kind.set('bluesky');
    fixture.detectChanges();
    expect(new URL(link()!.href).searchParams.get('add')).toBe('1');
  });
  it('mixes tags with replies once, without making subscription writes', () => {
    fixture.componentRef.setInput('comments', [post('1')]);
    fixture.componentInstance.addTag('#Anime2000');
    fixture.componentInstance.addTag('anime2000');
    fixture.componentInstance.addTag('AIEpisode2000');
    feeds.get('Anime2000')!.next([post('1'), post('2')]);
    feeds.get('AIEpisode2000')!.next([post('2'), post('3')]);
    fixture.detectChanges();
    expect(api.tagTimeline).toHaveBeenCalledTimes(2);
    expect(items().map((item) => item.status.id)).toEqual(['1', '2', '3']);
    expect(items().map((item) => item.context)).toEqual(['thread', 'public', 'public']);
  });
  it('applies stream edits and deletes and keeps hide filters effective', () => {
    fixture.componentInstance.addTag('Anime2000');
    feeds.get('Anime2000')!.next([post('1')]);
    streams.get('Anime2000')!.next({
      event: 'status.update',
      payload: { ...post('1'), content: 'edited', edited_at: '2026-10-07T13:00:00Z' },
    });
    expect(items()[0].status.content).toBe('edited');
    streams.get('Anime2000')!.next({
      event: 'update',
      payload: { ...post('2'), filtered: [{ filter: { filter_action: 'hide' } }] },
    });
    expect(items()).toHaveLength(1);
    streams.get('Anime2000')!.next({ event: 'delete', payload: '1' });
    expect(items()).toHaveLength(0);
  });
  it('joins the party tags as each session starts, skipping invalid ones', () => {
    // A party opened from the finder: /watch?…&tags=Debate,Live
    fixture.componentRef.setInput('initialTags', ['Debate', 'not-a-tag', 'Live']);
    fixture.componentRef.setInput('session', 'party');
    fixture.detectChanges();
    expect([...feeds.keys()]).toEqual(['Debate', 'Live']);
    // Tags the reader did not type are skipped quietly, not reported as invalid.
    const state = fixture.componentInstance as unknown as { validation(): boolean };
    expect(state.validation()).toBe(false);

    // A new session clears them and joins its own.
    fixture.componentRef.setInput('initialTags', ['Other']);
    fixture.componentRef.setInput('session', 'next');
    fixture.detectChanges();
    expect(feeds.get('Debate')!.observed).toBe(false);
    expect(feeds.get('Other')!.observed).toBe(true);
  });
  it('clears tags and cancels requests/streams when the watch session changes', () => {
    fixture.componentInstance.addTag('Anime2000');
    const feed = feeds.get('Anime2000')!;
    const stream = streams.get('Anime2000')!;
    expect(feed.observed).toBe(true);
    expect(stream.observed).toBe(true);
    fixture.componentRef.setInput('session', 'next');
    fixture.detectChanges();
    expect(feed.observed).toBe(false);
    expect(stream.observed).toBe(false);
    expect(items()).toHaveLength(0);
  });
  it('uses raw tag cursors through duplicate posts and never treats filtered matches as source exhaustion', () => {
    fixture.componentInstance.addTag('Anime2000');
    feeds.get('Anime2000')!.next(Array.from({ length: 20 }, () => post('1')));
    fixture.detectChanges();
    (fixture.componentInstance as unknown as { more(): void }).more();
    expect(api.tagTimeline).toHaveBeenLastCalledWith('Anime2000', '1', 20);
  });
  it('stops older paging at the retained post limit instead of discarding every new page', () => {
    fixture.componentInstance.addTag('Anime2000');
    for (let page = 0; page < 10; page++) {
      feeds
        .get('Anime2000')!
        .next(Array.from({ length: 20 }, (_, index) => post(String(page * 20 + index + 1))));
      (fixture.componentInstance as unknown as { more(): void }).more();
    }
    expect(api.tagTimeline).toHaveBeenCalledTimes(10);
    expect(items()).toHaveLength(200);
  });

  describe('chat room controls', () => {
    const descriptors = ['showModal', 'close'].map(
      (name) => [name, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)] as const,
    );
    beforeAll(() => {
      for (const [name] of descriptors)
        Object.defineProperty(HTMLDialogElement.prototype, name, {
          configurable: true,
          value(this: HTMLDialogElement) {
            this.open = name === 'showModal';
          },
        });
    });
    afterAll(() => {
      for (const [name, descriptor] of descriptors) {
        if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
        else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
      }
    });
    const root = { ...post('9'), id: 'root' } as Status;
    const state = () =>
      fixture.componentInstance as unknown as {
        prefs: WatchPartyPrefs;
        mode(): string;
        modes(): string[];
        setMode(mode: string): void;
        setRefresh(refresh: string): void;
        tagDialog(): boolean;
        cancelTagDialog(): void;
        joinFromDialog(): void;
        draft: { set(value: string): void };
        chat: { set(value: string): void };
        send(): void;
        lines(): { text: string; cw: string; media: boolean; nick: string }[];
        activeChatters(): number;
      };
    beforeEach(() => {
      fixture.componentRef.setInput('root', root);
      fixture.detectChanges();
    });

    it('does not offer Mastodon sign-in or send a reply for a read-only post', () => {
      kind.set('anonymous');
      fixture.componentRef.setInput('root', { ...root, provider: 'twitter' });
      fixture.componentRef.setInput('canReply', true);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('a[href^="/login/mastodon"]')).toBeNull();
      kind.set('mastodon');
      fixture.detectChanges();
      state().chat.set('test');
      state().send();
      expect(api.postStatus).not.toHaveBeenCalled();
    });
    it('keeps an incomplete Bluesky reference read-only without blaming the author', () => {
      linked.set(true);
      fixture.componentRef.setInput('root', { ...root, provider: 'bluesky' });
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-watch-bluesky-reply')).toBeNull();
      expect(fixture.nativeElement.textContent).not.toContain('The author limits who can reply');
    });
    it('replies to the Bluesky video through the linked account and respects closed replies', async () => {
      const uri = 'at://did:plc:video/app.bsky.feed.post/123';
      const ref = { uri, cid: 'cid', replyRoot: { uri, cid: 'cid' } };
      const video: Status = { ...root, provider: 'bluesky', providerRef: ref };
      fixture.componentRef.setInput('root', video);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('a[href^="/login/bluesky"]')).toBeTruthy();

      linked.set(true);
      fixture.detectChanges();
      await fixture.whenStable();
      const box = fixture.nativeElement.querySelector('.chat-box textarea') as HTMLTextAreaElement;
      expect(box.rows).toBe(2);
      expect(fixture.nativeElement.textContent).toContain('@me.bsky.social');
      expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
      const received = vi.fn();
      fixture.componentInstance.replied.subscribe(received);
      const form = fixture.nativeElement.querySelector('form.chat-box');
      const type = (text: string) => {
        box.value = text;
        box.dispatchEvent(new Event('input'));
        fixture.detectChanges();
      };
      type('a'.repeat(301));
      expect(form.querySelector('button').disabled).toBe(true);
      type('hello');
      bskyPost
        .mockReturnValueOnce(throwError(() => new Error('offline')))
        .mockReturnValueOnce(of({ uri: 'at://did:plc:me/app.bsky.feed.post/7', cid: '7' }));
      form.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
      fixture.detectChanges();
      expect(bskyPost).toHaveBeenCalledTimes(1);
      expect(box.value).toBe('hello');
      expect(received).not.toHaveBeenCalled();
      expect(fixture.nativeElement.querySelector('[role=alert]')).toBeTruthy();
      form.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
      fixture.detectChanges();
      expect(bskyPost).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'hello',
          reply: { parent: { uri, cid: 'cid' }, root: ref.replyRoot },
        }),
        expect.anything(),
      );
      expect(bskyPost.mock.calls[1][1]).toEqual(bskyPost.mock.calls[0][1]);
      expect(received).toHaveBeenCalledWith(
        expect.objectContaining({ provider: 'bluesky', in_reply_to_id: 'bsky:' + uri }),
      );
      expect(fixture.nativeElement.querySelector('.chat-box textarea')).toBeTruthy();
      expect(api.postStatus).not.toHaveBeenCalled();

      fixture.componentRef.setInput('root', {
        ...video,
        providerRef: { ...ref, replyDisabled: true },
      });
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('The author limits who can reply');
      expect(fixture.nativeElement.querySelector('.chat-box')).toBeNull();
      expect(
        fixture.nativeElement.querySelector(':scope > button[aria-haspopup="dialog"]'),
      ).toBeNull();
    });

    it('keeps Bluesky-primary replies independent from Mastodon hashtag parties', () => {
      kind.set('bluesky');
      linked.set(true);
      fixture.componentRef.setInput('root', {
        ...root,
        provider: 'bluesky',
        providerRef: {
          uri: 'at://post',
          cid: 'cid',
          replyRoot: { uri: 'at://root', cid: 'other' },
        },
      });
      fixture.componentRef.setInput('initialTags', ['show']);
      fixture.componentRef.setInput('session', 'linked-video');
      fixture.detectChanges();
      expect(state().modes()).toEqual(['replies']);
      expect(fixture.nativeElement.querySelector('option[value=stream]')).toBeNull();
      expect(state().mode()).toBe('replies');
      fixture.componentInstance.addTag('show');
      expect(api.tagTimeline).not.toHaveBeenCalled();
      expect(fixture.nativeElement.querySelector('.chat-box textarea')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('a[href^="/login/mastodon"]')).toBeNull();
    });

    it('omits refresh controls when the loader cannot refresh this conversation', () => {
      fixture.componentRef.setInput('canRefreshReplies', false);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.party-bar select')).toBeNull();
      const due = vi.fn();
      fixture.componentInstance.repliesDue.subscribe(due);
      (fixture.componentInstance as unknown as { refresh(): void }).refresh();
      expect(due).not.toHaveBeenCalled();
      fixture.componentInstance.addTag('show');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.party-bar select')).toBeTruthy();
    });

    it("opens on the post's replies as a compact chat, updating live", () => {
      expect(state().prefs.view()).toBe('compact');
      expect(state().mode()).toBe('replies');
      expect(state().modes()).toEqual(['replies', 'hashtag', 'both']);
      expect(state().prefs.refresh()).toBe('stream');
      expect(fixture.nativeElement.getAttribute('data-view')).toBe('compact');
    });

    it('shows only replies, only the hashtag, or both', () => {
      fixture.componentRef.setInput('comments', [post('1')]);
      fixture.componentInstance.addTag('Show');
      feeds.get('Show')!.next([post('2')]);
      fixture.detectChanges();
      expect(items().map((item) => item.status.id)).toEqual(['1', '2']);
      state().setMode('replies');
      expect(items().map((item) => item.status.id)).toEqual(['1']);
      state().setMode('hashtag');
      expect(items().map((item) => item.status.id)).toEqual(['2']);
    });

    it('asks for the show hashtag in a dialog, and backs out of Hashtag mode on cancel', () => {
      state().setMode('hashtag');
      fixture.detectChanges();
      expect(state().tagDialog()).toBe(true);
      expect(document.querySelector('dialog')).not.toBeNull();
      state().cancelTagDialog();
      expect(state().mode()).toBe('replies');

      state().setMode('hashtag');
      state().draft.set('#Show');
      state().joinFromDialog();
      expect(state().tagDialog()).toBe(false);
      expect(state().mode()).toBe('hashtag');
      expect(feeds.has('Show')).toBe(true);
    });

    it('shows the hashtag too when one is joined while only replies are shown', () => {
      state().setMode('replies');
      state().draft.set('#Show');
      state().joinFromDialog();
      expect(state().mode()).toBe('both');
    });

    it('opens on replies and the hashtag together for a party, per visit', () => {
      fixture.componentRef.setInput('initialTags', ['Show']);
      fixture.componentRef.setInput('session', 'party');
      fixture.detectChanges();
      expect(state().mode()).toBe('both');
      state().setMode('replies');
      // A new session is a new visit: the choice is not carried over or stored.
      fixture.componentRef.setInput('initialTags', []);
      fixture.componentRef.setInput('session', 'next');
      fixture.detectChanges();
      expect(state().mode()).toBe('replies');
      expect(localStorage.getItem('mockingbird_watch_party') ?? '').not.toContain('mode');
    });

    it('shows a tag added from a post even while only replies are shown', () => {
      expect(state().mode()).toBe('replies');
      fixture.componentInstance.addTag('Show');
      expect(state().mode()).toBe('both');
    });

    it('offers YouTube comments only on Native with a YouTube video, and never polls them', () => {
      fixture.componentRef.setInput('youtubeVideoId', 'abcdefghijk');
      fixture.detectChanges();
      expect(state().modes()).not.toContain('youtube');
      native.set(true);
      fixture.detectChanges();
      expect(state().modes()).toContain('youtube');

      vi.useFakeTimers();
      const due = vi.fn();
      fixture.componentInstance.repliesDue.subscribe(due);
      state().setRefresh('poll5');
      state().setMode('youtube');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-youtube-comments')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('.chat-box')).toBeNull();
      vi.advanceTimersByTime(20000);
      expect(due).not.toHaveBeenCalled();
    });

    it('opens hashtag streams only in Live and closes them for polling or manual', () => {
      state().setRefresh('manual');
      fixture.detectChanges();
      fixture.componentInstance.addTag('Show');
      expect(streams.has('Show')).toBe(false);
      state().setRefresh('stream');
      fixture.detectChanges();
      expect(streams.get('Show')!.observed).toBe(true);
      state().setRefresh('poll60');
      fixture.detectChanges();
      expect(streams.get('Show')!.observed).toBe(false);
    });

    it('polls replies and hashtags at the chosen interval, and never in manual', () => {
      vi.useFakeTimers();
      const due = vi.fn();
      fixture.componentInstance.repliesDue.subscribe(due);
      state().setRefresh('poll5');
      fixture.detectChanges();
      fixture.componentInstance.addTag('Show');
      feeds.get('Show')!.next([]);
      api.tagTimeline.mockClear();
      vi.advanceTimersByTime(5000);
      expect(due).toHaveBeenCalledTimes(1);
      expect(api.tagTimeline).toHaveBeenCalledTimes(1);

      state().setRefresh('manual');
      fixture.detectChanges();
      vi.advanceTimersByTime(120000);
      expect(due).toHaveBeenCalledTimes(1);
    });

    it('replies unlisted without the tag, and posts hashtag chat publicly with it', async () => {
      fixture.componentRef.setInput('canReply', true);
      fixture.componentInstance.addTag('Show');
      fixture.detectChanges();
      const replied = vi.fn();
      fixture.componentInstance.replied.subscribe(replied);
      const box = fixture.nativeElement.querySelector(
        'textarea[name="chat"]',
      ) as HTMLTextAreaElement;
      expect(box.rows).toBe(2);

      await fixture.whenStable();
      box.value = 'here we go\non two lines';
      box.dispatchEvent(new Event('input'));
      box.form!.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      // A reply's context is the post it answers: no tag, out of public timelines.
      expect(api.postStatus).toHaveBeenCalledWith(
        'here we go\non two lines',
        { inReplyToId: 'root', visibility: 'unlisted' },
        expect.any(String),
      );
      posted.next(post('5'));
      expect(replied).toHaveBeenCalledWith(post('5'));

      state().setMode('hashtag');
      state().chat.set('already #show tagged');
      state().send();
      expect(api.postStatus).toHaveBeenLastCalledWith(
        'already #show tagged',
        { visibility: 'public' },
        expect.any(String),
      );
    });

    it('starts a party without a post by sharing the video, then reports the share post', () => {
      fixture.componentRef.setInput('root', null);
      fixture.componentRef.setInput('shareLink', 'https://www.youtube.com/watch?v=abc');
      fixture.componentInstance.addTag('Show');
      fixture.detectChanges();
      const started = vi.fn();
      fixture.componentInstance.started.subscribe(started);
      const box = fixture.nativeElement.querySelector(
        'textarea[name="chat"]',
      ) as HTMLTextAreaElement;
      expect(box.placeholder).toBe('Share the video and start the chat');
      state().chat.set('this is great');
      state().send();
      expect(api.postStatus).toHaveBeenCalledWith(
        'this is great\n\nhttps://www.youtube.com/watch?v=abc #Show',
        { visibility: 'public' },
        expect.any(String),
      );
      posted.next(post('7'));
      expect(started).toHaveBeenCalledWith(post('7'));
    });

    it('starts a party from a share link even with no hashtag', () => {
      fixture.componentRef.setInput('root', null);
      fixture.componentRef.setInput('shareLink', 'https://www.youtube.com/watch?v=abc');
      fixture.detectChanges();
      state().chat.set('hello');
      state().send();
      expect(api.postStatus).toHaveBeenCalledWith(
        'hello\n\nhttps://www.youtube.com/watch?v=abc',
        { visibility: 'public' },
        expect.any(String),
      );
    });

    it('keeps content warnings closed and marks media on compact lines', () => {
      fixture.componentRef.setInput('comments', [
        {
          ...post('1'),
          account: { id: 'a', username: 'kat', acct: 'kat' },
          content: '<p>the twist</p>',
          spoiler_text: 'finale',
        },
        {
          ...post('2'),
          account: { id: 'b', username: 'bo', acct: 'bo@else.test' },
          content: '<p>look</p>',
          media_attachments: [{ id: 'm' }],
        },
      ]);
      fixture.detectChanges();
      const lines = [...fixture.nativeElement.querySelectorAll('.line-text')].map(
        (line: Element) => line.textContent ?? '',
      );
      expect(lines[0]).toContain('<kat>');
      expect(lines[0]).not.toContain('twist');
      expect(state().lines()[0].cw).toBe('finale');
      expect(lines[1]).toContain('<bo>');
      expect(lines[1]).toContain('📷');
      expect(lines[1]).toContain('look');
      expect(state().lines()[1].nick).toBe('bo');
    });

    it('counts people who posted in the last ten minutes as chatting', () => {
      const recent = new Date().toISOString();
      fixture.componentRef.setInput('comments', [
        { ...post('1'), created_at: recent, account: { id: 'a', acct: 'kat' } },
        { ...post('2'), created_at: recent, account: { id: 'a', acct: 'kat' } },
        { ...post('3'), account: { id: 'b', acct: 'old' } },
      ]);
      fixture.detectChanges();
      expect(state().activeChatters()).toBe(1);
    });
  });
});

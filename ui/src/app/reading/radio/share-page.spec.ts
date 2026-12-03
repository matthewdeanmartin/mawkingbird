import { Component, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { TranslocoService } from '@jsverse/transloco';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FollowTrust } from '../../accounts/follow-trust';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { Status } from '../../platform/api/models';
import { Auth } from '../../platform/session/auth';
import { Compose } from '../../publishing/compose/compose';
import { Drafts } from '../../publishing/drafts';
import { TargetAvailabilitySource } from '../../publishing/compose/target-availability';
import { Playback } from '../video-player/playback';
import { RadioPlayer } from './radio-player';
import { RadioPlaylists } from './radio-playlists';
import { SharePage } from './share-page';
import { ShareRequest } from './share-request';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { PlaylistPublisher } from './playlist-publisher';

@Component({
  selector: 'app-compose',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: 'composer',
})
class ComposeStub {
  readonly draftContext = input('');
  readonly acceptHandoff = input(false);
  readonly posted = output<Status>();
}

function post(id: string, content = ''): Status {
  return {
    id,
    url: `https://sea.example/@singer/${id}`,
    visibility: 'public',
    account: { id: 'singer', acct: 'singer@sea.example', display_name: 'Singer' },
    content: content || `<p>Song ${id}</p>`,
    tags: [],
    spoiler_text: '',
    sensitive: false,
    media_attachments: content
      ? []
      : [{ id: `m${id}`, type: 'audio', url: `https://audio.example/${id}.mp3` }],
  } as unknown as Status;
}

describe('SharePage', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let auth: { isAnonymous: boolean };

  beforeEach(() => {
    localStorage.clear();
    params = new BehaviorSubject(convertToParamMap({}));
    auth = { isAnonymous: false };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: Auth,
          useValue: Object.assign(auth, {
            kind: signal('mastodon'),
            token: signal('t'),
            account: signal(null),
          }),
        },
        { provide: Playback, useValue: { register: () => () => undefined, started: vi.fn() } },
        {
          provide: TrustedAccounts,
          useValue: { cwExpanded: () => false, sensitiveShown: () => false },
        },
        { provide: FollowTrust, useValue: { revision: signal(0) } },
        { provide: TargetAvailabilitySource, useValue: { current: () => ({}) } },
        { provide: ActivatedRoute, useValue: { snapshot: {}, queryParamMap: params } },
      ],
    });
    TestBed.overrideComponent(SharePage, {
      remove: { imports: [Compose] },
      add: { imports: [ComposeStub] },
    });
  });

  function render() {
    const fixture = TestBed.createComponent(SharePage);
    fixture.detectChanges();
    return { fixture, page: fixture.componentInstance, root: fixture.nativeElement as HTMLElement };
  }

  it('asks for something to share when nothing was offered', () => {
    const { root } = render();
    expect(root.textContent).toContain('Nothing to share yet');
  });

  it('builds a post from a recording with every service link, then opens the composer', () => {
    const spotify = post(
      's',
      '<p>Sea song</p><a href="https://open.spotify.com/track/abc123">Spotify</a> <a href="https://singer.bandcamp.com/track/sea">Bandcamp</a>',
    );
    TestBed.inject(ShareRequest).offer(TestBed.inject(RadioPlayer).singlesOf(spotify)[0]);
    const { page, fixture, root } = render();
    expect(page.links().map((link) => link.label)).toEqual([
      'The Mastodon post',
      'Spotify',
      'Bandcamp',
    ]);
    expect(page.text()).toContain('https://singer.bandcamp.com/track/sea');
    expect(page.text()).toContain('shared by @singer@sea.example');
    expect(page.text()).toContain('#nowplaying');
    page.toggleLink('https://open.spotify.com/track/abc123', false);
    page.includeCredit.set(false);
    expect(page.text()).not.toContain('spotify');
    expect(page.text()).not.toContain('shared by');
    // Sites without a connected account get their own share pages.
    expect(page.intents().map((intent) => intent.id)).toContain('reddit');

    page.write();
    fixture.detectChanges();
    expect(TestBed.inject(Drafts).takeHandoff()?.snapshot.segments).toEqual([page.text()]);
    expect(root.querySelector('app-compose')).toBeTruthy();
    expect(page.changed()).toBe(false);
    page.toggleTag('fedimusic', true);
    fixture.detectChanges();
    expect(page.changed()).toBe(true);
    expect(root.textContent).toContain('Start again from these choices');
  });

  it('shares a playlist as one numbered post, or as a Mastodon thread when signed in', () => {
    const player = TestBed.inject(RadioPlayer);
    const playlists = TestBed.inject(RadioPlaylists);
    playlists.refresh();
    const id = playlists.create('Road trip', [
      ...player.tracks(post('1')),
      ...player.tracks(post('2')),
    ])!;
    params.next(convertToParamMap({ playlist: id }));
    const { page, fixture, root } = render();
    // Each track links the post it came from, never the bare audio file.
    expect(
      page.text().startsWith('Road trip\n\n1. Song 1\nhttps://sea.example/@singer/1\n2. Song 2'),
    ).toBe(true);
    expect(page.text()).not.toContain('audio.example');
    expect(page.text()).toContain('#fedimusic');
    expect(page.formats().find((format) => format.value === 'thread')?.disabled).toBe(false);
    page.format.set('thread');
    fixture.detectChanges();
    expect(root.querySelector('section.publish')).toBeTruthy();
    expect(root.querySelector('app-compose')).toBeNull();
  });

  it('updates translated link labels without undoing the chosen links', () => {
    const track = post(
      's',
      '<p>Sea song</p><a href="https://open.spotify.com/track/abc123">Spotify</a>',
    );
    TestBed.inject(ShareRequest).offer(TestBed.inject(RadioPlayer).singlesOf(track)[0]);
    const { page } = render();
    page.toggleLink('https://open.spotify.com/track/abc123', false);
    const selected = [...page.chosenLinks()];
    const transloco = TestBed.inject(TranslocoService);
    transloco.setTranslation({ 'share.postLink': 'Der Mastodon-Beitrag' }, 'de');
    try {
      transloco.setActiveLang('de');
      expect(page.links()[0].label).toBe('Der Mastodon-Beitrag');
      expect(page.chosenLinks()).toEqual(selected);
      expect(page.text()).not.toContain('spotify');
    } finally {
      transloco.setActiveLang('en');
    }
  });

  it('offers the thread only to a signed-in Mastodon or Bluesky account', () => {
    auth.isAnonymous = true;
    const playlists = TestBed.inject(RadioPlaylists);
    playlists.refresh();
    const id = playlists.create('Mix', TestBed.inject(RadioPlayer).tracks(post('1')))!;
    params.next(convertToParamMap({ playlist: id }));
    const { page, root } = render();
    expect(page.formats().find((format) => format.value === 'thread')?.disabled).toBe(true);
    expect(root.textContent).toContain(
      'Sign in to a Mastodon or Bluesky account to post a thread.',
    );
  });

  describe('with a Bluesky account', () => {
    beforeEach(() => {
      TestBed.overrideProvider(BlueskySession, {
        useValue: { session: signal({ did: 'did:plc:me', handle: 'me.bsky.social' }) },
      });
    });

    function openPlaylist() {
      const playlists = TestBed.inject(RadioPlaylists);
      playlists.refresh();
      const id = playlists.create('Mix', TestBed.inject(RadioPlayer).tracks(post('1')))!;
      params.next(convertToParamMap({ playlist: id }));
      const view = render();
      view.page.format.set('thread');
      view.fixture.detectChanges();
      return { id, ...view };
    }

    it('posts the thread on Bluesky for a Bluesky sign-in, with nothing to choose', async () => {
      Object.assign(auth, { isBlueskyPrimary: true, token: signal(null) });
      const publish = vi
        .spyOn(TestBed.inject(PlaylistPublisher), 'publish')
        .mockResolvedValue(true);
      const { id, page, root } = openPlaylist();
      expect(page.networks()).toEqual(['bluesky']);
      expect(page.formats().find((format) => format.value === 'thread')?.disabled).toBe(false);
      expect(root.querySelector('select[name="threadNetwork"]')).toBeNull();
      expect(root.querySelector('select[name="threadVisibility"]')).toBeNull();
      expect(root.textContent).toContain('Publish as a thread');
      expect(root.textContent).toContain("Bluesky posts can't be edited");
      await page.publishThread();
      expect(publish).toHaveBeenCalledWith(id, 'public', 'bluesky');
    });

    it('lets a Mastodon sign-in with the Bluesky connector choose where the thread goes', () => {
      const { page, fixture, root } = openPlaylist();
      expect(page.networks()).toEqual(['mastodon', 'bluesky']);
      expect(page.threadNetwork()).toBe('mastodon');
      expect(root.querySelector('select[name="threadNetwork"]')).not.toBeNull();
      expect(root.querySelector('select[name="threadVisibility"]')).not.toBeNull();
      page.threadNetwork.set('bluesky');
      fixture.detectChanges();
      expect(root.querySelector('select[name="threadVisibility"]')).toBeNull();
      expect(page.plan()?.network).toBe('bluesky');
    });

    it('labels a Bluesky recording’s post link as the Bluesky post', () => {
      const bsky = {
        ...post('b', '<a href="https://soundcloud.com/a/b">x</a>'),
        provider: 'bluesky',
        url: 'https://bsky.app/profile/a.bsky.social/post/b',
      } as Status;
      TestBed.inject(ShareRequest).offer(TestBed.inject(RadioPlayer).singlesOf(bsky)[0]);
      const { page } = render();
      expect(page.links()[0]).toEqual({
        url: 'https://bsky.app/profile/a.bsky.social/post/b',
        label: 'The Bluesky post',
      });
    });
  });
});

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FollowTrust } from '../../accounts/follow-trust';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { Status } from '../../platform/api/models';
import { BUILD_RUNTIME_POLICY, RUNTIME_POLICY } from '../../platform/build/runtime-policy';
import { Server } from '../../platform/http/server';
import { Auth } from '../../platform/session/auth';
import { Playback } from '../video-player/playback';
import { RADIO_AUDIO, RadioPlayer } from './radio-player';

const hls = vi.hoisted(() => ({
  instances: [] as { url?: string; media?: HTMLMediaElement; destroyed: boolean }[],
  supported: true,
}));
vi.mock('hls.js', () => {
  class Hls {
    static Events = { ERROR: 'hlsError' };
    static isSupported = () => hls.supported;
    readonly state: { url?: string; media?: HTMLMediaElement; destroyed: boolean } = {
      destroyed: false,
    };
    constructor() {
      hls.instances.push(this.state);
    }
    on(): void {
      /* No stream errors in these tests. */
    }
    loadSource(url: string): void {
      this.state.url = url;
    }
    attachMedia(media: HTMLMediaElement): void {
      this.state.media = media;
    }
    destroy(): void {
      this.state.destroyed = true;
    }
  }
  return { default: Hls };
});

const PLAYLIST = 'https://video.bsky.app/watch/did%3Aplc%3Asinger/bafk/playlist.m3u8';

function blueskyVideoPost(tags: string[]): Status {
  return {
    id: 'bsky:at://did:plc:singer/app.bsky.feed.post/3kq',
    provider: 'bluesky',
    url: 'https://bsky.app/profile/singer.bsky.social/post/3kq',
    account: { acct: 'singer.bsky.social' },
    spoiler_text: '',
    sensitive: false,
    content: '<p>new song</p>',
    tags: tags.map((name) => ({ name, url: '' })),
    media_attachments: [{ id: 'bsky-media:v', type: 'video', url: PLAYLIST, preview_url: '' }],
  } as unknown as Status;
}

describe('RadioPlayer and Bluesky music videos', () => {
  let audios: HTMLAudioElement[];
  let hlsNative: boolean;

  function setUp(hostedServices = true): RadioPlayer {
    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: { kind: signal('bluesky'), token: signal(null) } },
        { provide: Server, useValue: { baseUrl: signal('') } },
        {
          provide: TrustedAccounts,
          useValue: { cwExpanded: () => false, sensitiveShown: () => false },
        },
        { provide: FollowTrust, useValue: { revision: signal(0) } },
        { provide: Playback, useValue: { register: () => () => undefined, started: vi.fn() } },
        { provide: RUNTIME_POLICY, useValue: { ...BUILD_RUNTIME_POLICY, hostedServices } },
        {
          provide: RADIO_AUDIO,
          useValue: () => {
            const audio = document.createElement('audio');
            vi.spyOn(audio, 'canPlayType').mockImplementation(() => (hlsNative ? 'maybe' : ''));
            vi.spyOn(audio, 'play').mockImplementation(async () => {
              audio.dispatchEvent(new Event('playing'));
            });
            vi.spyOn(audio, 'pause').mockImplementation(() => undefined);
            vi.spyOn(audio, 'load').mockImplementation(() => undefined);
            audios.push(audio);
            return audio;
          },
        },
      ],
    });
    const player = TestBed.inject(RadioPlayer);
    TestBed.tick();
    return player;
  }

  beforeEach(() => {
    localStorage.clear();
    audios = [];
    hlsNative = false;
    hls.instances.length = 0;
    hls.supported = true;
  });

  it('finds a music post’s own video in scans, and leaves other videos alone', () => {
    const player = setUp();
    const music = blueskyVideoPost(['nowplaying']);
    player.scan.posts.set([music, { ...blueskyVideoPost([]), id: 'bsky:plain' }]);
    expect(player.resultTracks().map((track) => track.media.url)).toEqual([PLAYLIST]);
    expect(player.singlesOf(music)).toHaveLength(1);
    player.nativeOnly.set(true);
    expect(player.tracks(music)).toEqual([]);
  });

  it('plays the stream through hls.js before asking the element to play', async () => {
    const player = setUp();
    const [track] = player.tracks(blueskyVideoPost(['music']));
    player.playSingle(track);
    await vi.waitFor(() => expect(player.playing()).toBe(true));
    const [audio] = audios;
    expect(hls.instances).toEqual([{ url: PLAYLIST, media: audio, destroyed: false }]);
    expect(audio.getAttribute('src')).toBeNull();
    player.stop();
    expect(hls.instances[0].destroyed).toBe(true);
  });

  it('lets a browser that plays HLS itself take the playlist directly', async () => {
    hlsNative = true;
    const player = setUp();
    player.playSingle(player.tracks(blueskyVideoPost(['music']))[0]);
    await vi.waitFor(() => expect(player.playing()).toBe(true));
    expect(audios[0].getAttribute('src')).toBe(PLAYLIST);
    expect(hls.instances).toEqual([]);
  });

  it('skips the track, as it would a broken file, where neither can play it', async () => {
    hls.supported = false;
    const player = setUp();
    player.playSingle(player.tracks(blueskyVideoPost(['music']))[0]);
    await vi.waitFor(() => expect(player.skipped()).toBe(1));
    expect(player.playing()).toBe(false);
  });

  it('offers nothing in Native, which cannot fetch the stream yet', () => {
    const player = setUp(false);
    const music = blueskyVideoPost(['nowplaying']);
    player.scan.posts.set([music]);
    expect(player.resultTracks()).toEqual([]);
    expect(player.singlesOf(music)).toEqual([]);
  });
});

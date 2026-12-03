import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../platform/session/auth';
import { Server } from '../../platform/http/server';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { FollowTrust } from '../../accounts/follow-trust';
import { Playback } from '../video-player/playback';
import { Status } from '../../platform/api/models';
import { MediaFeedPage } from '../media-feed-scan';
import { RADIO_AUDIO, RadioPlayer } from './radio-player';

function post(id: string, hidden = false): Status {
  return {
    id,
    account: { acct: 'music' },
    spoiler_text: hidden ? 'Warning' : '',
    sensitive: hidden,
    media_attachments: [
      { id: `${id}-audio`, type: 'audio', url: `https://audio.example/${id}.mp3` },
    ],
  } as Status;
}

describe('RadioPlayer', () => {
  let player: RadioPlayer;
  let audios: HTMLAudioElement[];
  let reportPlaying: boolean;
  let token: ReturnType<typeof signal<string>>;
  beforeEach(() => {
    localStorage.clear();
    audios = [];
    reportPlaying = true;
    token = signal('first');
    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: { kind: signal('mastodon'), token } },
        { provide: Server, useValue: { baseUrl: signal('https://home.example') } },
        {
          provide: TrustedAccounts,
          useValue: { cwExpanded: () => false, sensitiveShown: () => false },
        },
        { provide: FollowTrust, useValue: { revision: signal(0) } },
        { provide: Playback, useValue: { register: () => () => undefined, started: vi.fn() } },
        {
          provide: RADIO_AUDIO,
          useValue: () => {
            const audio = document.createElement('audio');
            Object.defineProperty(audio, 'duration', { value: 90, configurable: true });
            vi.spyOn(audio, 'play').mockImplementation(async () => {
              if (reportPlaying) audio.dispatchEvent(new Event('playing'));
            });
            vi.spyOn(audio, 'pause').mockImplementation(() => {
              audio.dispatchEvent(new Event('pause'));
            });
            vi.spyOn(audio, 'load').mockImplementation(() => undefined);
            audios.push(audio);
            return audio;
          },
        },
      ],
    });
    player = TestBed.inject(RadioPlayer);
    TestBed.tick();
  });

  function externalPost(id: string, provider = 'soundcloud'): Status {
    return {
      ...post(id),
      media_attachments: [],
      content: `<a href="https://${provider}.com/artist/track-${id}">Listen</a>`,
    };
  }
  it('starts with an empty queue that scans never fill on their own', () => {
    player.scan.posts.set([post('1'), post('2')]);
    expect(player.resultTracks()).toHaveLength(2);
    expect(player.queue()).toEqual([]);
    player.select(0);
    expect(player.active()).toBe(false);
    expect(audios).toHaveLength(0);
  });

  it('plays an explicit list that later scans leave untouched', () => {
    const tracks = [...player.tracks(post('first')), ...player.tracks(post('second'))];
    player.playTracks(tracks, 1);
    expect(player.current()?.post.id).toBe('second');
    const currentAudio = audios[0];
    player.scan.posts.set([post('unrelated')]);
    expect(player.queue().map((track) => track.post.id)).toEqual(['first', 'second']);
    expect(audios).toEqual([currentAudio]);
    expect(player.following()).toBe(false);
  });

  it('plays a Single as a one-track playlist that replaces the queue', () => {
    player.playTracks([...player.tracks(post('1')), ...player.tracks(post('2'))]);
    const [single] = player.tracks(post('9'));
    player.playSingle(single);
    expect(player.queue().map((track) => track.post.id)).toEqual(['9']);
    expect(player.current()?.post.id).toBe('9');
    audios.at(-1)!.dispatchEvent(new Event('ended'));
    expect(player.current()?.post.id).toBe('9');
  });

  it('follows a scan only after Play all, and freezes the queue when a track is played next', () => {
    player.scan.posts.set([post('1')]);
    player.playResults(0);
    expect(player.following()).toBe(true);
    player.scan.posts.set([post('1'), post('2')]);
    expect(player.queue().map((track) => track.post.id)).toEqual(['1', '2']);
    const [extra] = player.tracks(post('9'));
    player.playNext([extra]);
    expect(player.following()).toBe(false);
    player.scan.posts.set([post('1'), post('2'), post('3')]);
    expect(player.queue().map((track) => track.post.id)).toEqual(['1', '9', '2']);
  });
  function controller() {
    return { play: vi.fn(), pause: vi.fn(), seek: vi.fn(), volume: vi.fn(), destroy: vi.fn() };
  }

  it('queues one controllable alternative per post and never treats YouTube as radio audio', () => {
    const first = externalPost('1');
    first.content += '<a href="https://mixcloud.com/artist/mix/">Alternative</a>';
    player.scan.posts.set([
      first,
      {
        ...post('2'),
        media_attachments: [],
        content: '<a href="https://www.youtube.com/watch?v=abcdefghijk">Music</a>',
      },
    ]);
    expect(player.resultTracks()).toHaveLength(1);
    expect(player.resultTracks()[0].external?.provider).toBe('soundcloud');
    expect(player.radioSources(first)[1]?.provider).toBe('mixcloud');
    expect(audios).toHaveLength(0);
  });

  it('requires activation, advances through an authorized provider, and ignores stale widget events', () => {
    player.scan.posts.set([externalPost('1'), externalPost('2'), externalPost('3', 'mixcloud')]);
    player.scan.exhausted.set(true);
    player.playResults(0);
    expect(player.externalAllowed().size).toBe(0);
    const firstKey = player.current()!.key;
    const first = controller();
    player.attachWidget(firstKey, first);
    expect(first.play).not.toHaveBeenCalled();
    player.play();
    expect(first.play).toHaveBeenCalledOnce();
    player.allowProvider('soundcloud');
    player.widgetState(firstKey, { playing: true, duration: 90, time: 10 });
    player.seek(20);
    expect(first.seek).toHaveBeenCalledWith(20);
    player.widgetState(firstKey, { ended: true });
    expect(player.current()?.post.id).toBe('2');
    const secondKey = player.current()!.key;
    const second = controller();
    player.attachWidget(secondKey, second);
    expect(second.play).toHaveBeenCalledOnce();
    player.widgetState(firstKey, { ended: true, time: 80 });
    expect(player.current()?.post.id).toBe('2');
    expect(player.time()).toBe(0);
    player.widgetState(secondKey, { ended: true });
    expect(player.current()?.post.id).toBe('3');
    const third = controller();
    player.attachWidget(player.current()!.key, third);
    expect(third.play).not.toHaveBeenCalled();
  });

  it('remembers provider consent per account and autoplays a selected allowed track on load', () => {
    localStorage.setItem('mastodon_mock_token', 'first');
    player.scan.posts.set([externalPost('1'), externalPost('2')]);
    player.playResults(0);
    const first = controller();
    player.attachWidget(player.current()!.key, first);
    expect(first.play).not.toHaveBeenCalled();
    player.allowProvider('soundcloud');
    expect([...player.externalAllowed()]).toEqual(['soundcloud']);
    // Closing a frame unloads this track only; Stop keeps the consent too.
    player.closeWidget();
    player.stop();
    expect(player.externalAllowed().has('soundcloud')).toBe(true);
    player.select(1);
    const second = controller();
    player.attachWidget(player.current()!.key, second);
    expect(second.play).toHaveBeenCalledOnce();
    localStorage.setItem('mastodon_mock_token', 'second');
    token.set('second');
    TestBed.tick();
    expect(player.externalAllowed().size).toBe(0);
    localStorage.setItem('mastodon_mock_token', 'first');
    token.set('first');
    TestBed.tick();
    expect(player.externalAllowed().has('soundcloud')).toBe(true);
    player.forgetProvider('soundcloud');
    expect(player.externalAllowed().size).toBe(0);
  });

  it('stops after each recording when continuous play is off, and remembers volume', async () => {
    player.scan.posts.set([post('1'), post('2')]);
    player.setContinuous(false);
    player.setVolume(0.4);
    player.playResults(0);
    expect(audios[0].volume).toBe(0.4);
    audios[0].dispatchEvent(new Event('ended'));
    await Promise.resolve();
    expect(player.selected()).toBe(0);
    expect(player.playing()).toBe(false);
    player.setContinuous(true);
    player.play();
    audios[0].dispatchEvent(new Event('ended'));
    await vi.waitFor(() => expect(player.selected()).toBe(1));
    token.set('other');
    TestBed.tick();
    expect(player.volume()).toBe(0.4);
    expect(player.continuous()).toBe(true);
  });

  it('queues linked audio files as native tracks that survive in saved posts', () => {
    const linked = {
      ...post('linked'),
      media_attachments: [],
      content:
        '<p>Archive find</p><a href="https://commons.wikimedia.org/wiki/File:Sea_shanty.ogg">file</a>',
    } as Status;
    player.scan.posts.set([linked]);
    expect(player.scan).toBeTruthy();
    const [track] = player.resultTracks();
    expect(track.media.url).toBe(
      'https://commons.wikimedia.org/wiki/Special:FilePath/Sea_shanty.ogg',
    );
    expect(track.post.media_attachments).toContain(track.media);
    expect(player.tracks(track.post).map((item) => item.key)).toEqual([track.key]);
    expect(player.title(track)).toBe('Archive find');
    player.playResults(0);
    expect(audios[0].src).toBe(track.media.url);
  });

  it('plays a recording next without replacing the queue', () => {
    player.scan.posts.set([post('1'), post('2')]);
    player.playResults(0);
    const [extra] = player.tracks(post('9'));
    player.playNext([extra]);
    expect(player.queue().map((track) => track.post.id)).toEqual(['1', '9', '2']);
    expect(player.current()?.post.id).toBe('1');
  });

  it('remembers where a long recording stopped and resumes there', () => {
    localStorage.setItem('mastodon_mock_token', 'first');
    const long = post('long');
    const [track] = player.tracks(long);
    player.playSingle(track, 600);
    const audio = audios.at(-1)!;
    Object.defineProperty(audio, 'duration', { value: 3600 });
    audio.dispatchEvent(new Event('loadedmetadata'));
    expect(audio.currentTime).toBe(600);
    audio.currentTime = 1200;
    audio.dispatchEvent(new Event('timeupdate'));
    player.pause();
    expect(player.positions().get(track.key)?.time).toBe(1200);
    token.set('second');
    TestBed.tick();
    localStorage.setItem('mastodon_mock_token', 'second');
    token.set('third');
    TestBed.tick();
    expect(player.positions().size).toBe(0);
    localStorage.setItem('mastodon_mock_token', 'first');
    token.set('first');
    TestBed.tick();
    expect(player.positions().get(track.key)?.time).toBe(1200);
  });

  it('reports widget titles through the title cascade', () => {
    const external = {
      ...externalPost('1'),
      content: '<p>Post words</p>' + externalPost('1').content,
    };
    player.scan.posts.set([external]);
    player.playResults(0);
    const track = player.current()!;
    expect(player.title(track)).toBe('Post words');
    player.widgetState(track.key, { title: 'Night Drive' });
    expect(player.title(track)).toBe('Night Drive');
  });

  it('does not advance after pausing an external player or load content behind a warning', () => {
    player.scan.posts.set([externalPost('1'), externalPost('2')]);
    player.playResults(0);
    const key = player.current()!.key;
    const widget = controller();
    player.attachWidget(key, widget);
    player.play();
    player.pause();
    player.widgetState(key, { ended: true });
    expect(player.selected()).toBe(0);
    const hidden = { ...externalPost('3'), spoiler_text: 'Warning' };
    player.scan.posts.set([hidden]);
    player.playResults(0);
    const stale = controller();
    player.attachWidget(player.current()!.key, stale);
    expect(stale.destroy).toHaveBeenCalledOnce();
    expect(player.externalReady()).toBe(false);
  });

  it('plays each attachment in feed order, advances on ended, and never loops', async () => {
    const first = post('1');
    first.media_attachments.push({
      ...first.media_attachments[0],
      id: 'second',
      url: 'https://audio.example/second.mp3',
    });
    player.scan.posts.set([first, post('2')]);
    player.scan.exhausted.set(true);
    player.playResults(0);
    expect(player.playing()).toBe(true);
    audios[0].dispatchEvent(new Event('ended'));
    expect(player.current()?.media.id).toBe('second');
    expect(audios[0].getAttribute('src')).toBeNull();
    audios[1].dispatchEvent(new Event('ended'));
    expect(player.current()?.post.id).toBe('2');
    audios[2].dispatchEvent(new Event('ended'));
    await Promise.resolve();
    expect(player.selected()).toBe(2);
    expect(player.playing()).toBe(false);
    expect(audios).toHaveLength(3);
  });

  it('does not load hidden audio until reveal and pauses again at the next warning', () => {
    player.scan.posts.set([post('1', true), post('2', true)]);
    player.playResults(0);
    expect(audios).toHaveLength(0);
    player.reveal();
    expect(audios).toHaveLength(1);
    expect(player.playing()).toBe(true);
    audios[0].dispatchEvent(new Event('ended'));
    expect(player.hidden()).toBe(true);
    expect(player.playing()).toBe(false);
    expect(audios).toHaveLength(1);
  });

  it('seeks and changes volume without recreating the audio element', () => {
    player.scan.posts.set([post('1')]);
    player.playResults(0);
    audios[0].dispatchEvent(new Event('loadedmetadata'));
    player.seek(25);
    player.setVolume(0.4);
    player.pause();
    player.play();
    expect(audios).toHaveLength(1);
    expect(audios[0].currentTime).toBe(25);
    expect(audios[0].volume).toBe(0.4);
    expect(player.duration()).toBe(90);
  });

  it('skips unavailable tracks and ignores late events from a replaced track', () => {
    player.scan.posts.set([post('1'), post('2'), post('3')]);
    player.playResults(0);
    audios[0].dispatchEvent(new Event('error'));
    expect(player.current()?.post.id).toBe('2');
    expect(player.skipped()).toBe(1);
    audios[0].dispatchEvent(new Event('ended'));
    expect(player.current()?.post.id).toBe('2');
  });

  it('says a Single could not be played instead of offering Next', () => {
    player.playSingle(player.tracks(post('1'))[0]);
    audios[0].dispatchEvent(new Event('error'));
    expect(player.unplayable()).toBe(true);
    expect(player.blocked()).toBe(true);
    expect(player.playing()).toBe(false);
    // Retrying clears the notice until the next failure.
    player.play();
    expect(player.unplayable()).toBe(false);
    // In a playlist, a failure with a track after it still moves on.
    player.playTracks([...player.tracks(post('2')), ...player.tracks(post('3'))]);
    audios.at(-1)!.dispatchEvent(new Event('error'));
    expect(player.current()?.post.id).toBe('3');
    expect(player.unplayable()).toBe(false);
  });

  it('prefetches once near the end and does not resume after Pause during a fetch', async () => {
    const nextPage = new Subject<MediaFeedPage>();
    const fetch = vi.fn((cursor?: string) =>
      cursor
        ? nextPage
        : of({ statuses: Array.from({ length: 20 }, (_, i) => post(String(i))), next: 'next' }),
    );
    await player.scan.start(fetch);
    player.playResults(19);
    expect(fetch).toHaveBeenCalledTimes(2);
    audios[0].dispatchEvent(new Event('ended'));
    player.pause();
    nextPage.next({ statuses: [post('20')], next: null });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(player.current()?.post.id).toBe('19');
    expect(player.playing()).toBe(false);
    expect(player.queue()).toHaveLength(21);
  });

  it('stops and clears private queue data on account change', () => {
    player.scan.posts.set([post('1')]);
    player.playResults(0);
    token.set('second');
    TestBed.tick();
    expect(player.active()).toBe(false);
    expect(player.queue()).toEqual([]);
    expect(document.querySelector('audio[data-radio]')).toBeNull();
  });

  it('pauses when another media element starts', () => {
    player.scan.posts.set([post('1')]);
    player.playResults(0);
    const video = document.createElement('video');
    document.body.append(video);
    video.dispatchEvent(new Event('play'));
    expect(player.playing()).toBe(false);
    video.remove();
  });

  it('never resumes from late ended or error events after an explicit pause', () => {
    player.scan.posts.set([post('1'), post('2')]);
    player.playResults(0);
    player.pause();
    audios[0].dispatchEvent(new Event('ended'));
    audios[0].dispatchEvent(new Event('error'));
    expect(player.current()?.post.id).toBe('1');
    expect(player.playing()).toBe(false);
    expect(audios).toHaveLength(1);
  });

  it('bounds consecutive failures and does not restart from late playing events after Pause', () => {
    reportPlaying = false;
    player.scan.posts.set([post('1'), post('2'), post('3'), post('4')]);
    player.playResults(0);
    audios[0].dispatchEvent(new Event('error'));
    audios[1].dispatchEvent(new Event('error'));
    audios[2].dispatchEvent(new Event('error'));
    expect(player.blocked()).toBe(true);
    expect(audios).toHaveLength(3);
    audios[2].dispatchEvent(new Event('playing'));
    expect(player.playing()).toBe(false);
  });

  it('keeps a browser-rejected track available for explicit retry', async () => {
    player.scan.posts.set([post('1')]);
    player.playResults(0);
    player.pause();
    vi.mocked(audios[0].play).mockRejectedValueOnce(
      new DOMException('User gesture required', 'NotAllowedError'),
    );
    player.play();
    await Promise.resolve();
    expect(player.blocked()).toBe(true);
    expect(player.skipped()).toBe(0);
    expect(player.selected()).toBe(0);
    player.play();
    expect(player.playing()).toBe(true);
  });

  it('continues into newly fetched audio after the current track ends', async () => {
    const nextPage = new Subject<MediaFeedPage>();
    await player.scan.start((cursor) =>
      cursor
        ? nextPage
        : of({ statuses: Array.from({ length: 20 }, (_, i) => post(String(i))), next: 'next' }),
    );
    player.playResults(19);
    audios[0].dispatchEvent(new Event('ended'));
    nextPage.next({ statuses: [post('20')], next: null });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(player.current()?.post.id).toBe('20');
    expect(player.playing()).toBe(true);
  });

  it('starts a playlist at the next track that plays here, skipping page-only players', () => {
    const spotify = {
      ...post('s'),
      media_attachments: [],
      content: '<a href="https://open.spotify.com/track/abc123">Spotify</a>',
    } as Status;
    const [stop] = player.singleTracks(spotify);
    const [song] = player.tracks(post('2'));
    player.playTracks([stop, song]);
    expect(player.queue().map((track) => track.post.id)).toEqual(['2']);
    expect(player.current()?.post.id).toBe('2');
  });

  it('queues a music post’s YouTube link as a track that advances on its own', () => {
    const music = {
      ...post('yt'),
      media_attachments: [],
      tags: [{ name: 'fedimusic', url: '' }],
      content: '<a href="https://youtu.be/jNQXAC9IVRw">A song</a>',
    } as Status;
    player.scan.posts.set([music]);
    const [track] = player.resultTracks();
    expect(track.external).toMatchObject({ provider: 'youtube', controllable: true });
    expect(player.singlesOf(music).map((item) => item.key)).toEqual([track.key]);
  });

  it('plays any YouTube link of a post the listener picked, but keeps it out of scans', () => {
    const clip = {
      ...post('clip'),
      media_attachments: [],
      content: '<a href="https://youtu.be/jNQXAC9IVRw">A talk</a>',
    } as Status;
    player.scan.posts.set([clip]);
    expect(player.resultTracks()).toEqual([]);
    const [track] = player.tracks(clip);
    expect(track.external).toMatchObject({ provider: 'youtube', controllable: true });
    expect(player.singlesOf(clip).map((item) => item.key)).toEqual([track.key]);
    // Saved Singles and playlists validate through singleTracks, so it survives a reload.
    expect(player.singleTracks(clip).map((item) => item.key)).toEqual([track.key]);
  });
});

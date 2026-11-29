import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BlueskyChatApi } from './bluesky-chat-api';
import { BlueskyPds } from './bluesky-pds';
import { BlueskySession, BskySession } from './bluesky-session';
import { BskyConvoList, BskyMessageView } from './bluesky-types';
import { seedBskySession } from '../../testing/seed-storage';
import { IndicatorEvents, IndicatorEvent } from '../../shell/indicator-events';

const SERVICE = 'https://bsky.social';
/** Chat calls go to the account's real PDS, never the entryway (it 501s). */
const PDS = 'https://shiitake.test';
const PROXY = 'did:web:api.bsky.chat#bsky_chat';

function storedSession(overrides: Partial<BskySession> = {}): BskySession {
  return {
    service: SERVICE,
    handle: 'me.bsky.social',
    did: 'did:plc:me',
    accessJwt: 'access-1',
    refreshJwt: 'refresh-1',
    pdsUrl: PDS,
    ...overrides,
  };
}

describe('BlueskyChatApi', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function seed(overrides: Partial<BskySession> = {}): BlueskyChatApi {
    seedBskySession(storedSession(overrides));
    return TestBed.inject(BlueskyChatApi);
  }

  it('uses the PDS verified by native OAuth without fetching a DID document in the webview', () => {
    const session = TestBed.inject(BlueskySession);
    vi.spyOn(session, 'session').mockReturnValue(
      storedSession({
        service: PDS,
        pdsUrl: undefined,
        nativeHandle: 'native-bluesky:fixture',
        authMethod: 'oauth',
      }),
    );
    TestBed.inject(BlueskyPds)
      .resolve()
      .subscribe((pds) => expect(pds).toBe(PDS));
    httpMock.expectNone((request) => request.url.startsWith('https://plc.directory'));
  });

  it('opens a conversation for a profile DID through the private chat proxy', () => {
    const chat = seed();
    let id: string | undefined;
    chat.getConvoForMembers('did:plc:peer').subscribe((r) => (id = r.convo.id));
    const request = httpMock.expectOne(
      (r) => r.url === `${PDS}/xrpc/chat.bsky.convo.getConvoForMembers`,
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.getAll('members')).toEqual(['did:plc:peer']);
    expect(request.request.headers.get('atproto-proxy')).toBe(PROXY);
    request.flush({ convo: { id: 'private-chat', members: [] } });
    expect(id).toBe('private-chat');
  });

  it('listConvos hits the real PDS with the chat service-proxy header', () => {
    const chat = seed();
    let result: BskyConvoList | undefined;
    chat.listConvos().subscribe((r) => (result = r));

    const req = httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.listConvos`);
    expect(req.request.headers.get('atproto-proxy')).toBe(PROXY);
    expect(req.request.headers.get('Authorization')).toBe('Bearer access-1');
    req.flush({ convos: [], cursor: undefined });

    expect(result?.convos).toEqual([]);
  });

  it('resolves the PDS from plc.directory once and remembers it', () => {
    const chat = seed({ pdsUrl: undefined });
    chat.listConvos().subscribe();

    httpMock.expectOne(`https://plc.directory/did:plc:me`).flush({
      service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: PDS }],
    });
    httpMock
      .expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.listConvos`)
      .flush({
        convos: [],
      });

    expect(TestBed.inject(BlueskySession).session()?.pdsUrl).toBe(PDS);

    // Second call goes straight to the PDS — no directory lookup.
    chat.getLog().subscribe();
    httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.getLog`).flush({ logs: [] });
  });

  it('shares existing conversation results while excluding muted, read, and outgoing messages', () => {
    const chat = seed();
    const observed: IndicatorEvent[] = [];
    const sub = TestBed.inject(IndicatorEvents).received.subscribe((event) => observed.push(event));
    httpMock.expectNone((r) => r.url.includes('listConvos'));
    chat.listConvos().subscribe();
    const incoming = {
      id: 'message',
      sender: { did: 'did:plc:friend' },
      sentAt: new Date().toISOString(),
    };
    httpMock
      .expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.listConvos`)
      .flush({
        convos: [
          { id: 'new', unreadCount: 1, lastMessage: incoming },
          { id: 'muted', unreadCount: 1, muted: true, lastMessage: incoming },
          { id: 'read', unreadCount: 0, lastMessage: incoming },
          {
            id: 'outgoing',
            unreadCount: 1,
            lastMessage: { ...incoming, sender: { did: 'did:plc:me' } },
          },
        ],
      });
    expect(observed.map((event) => event.unread)).toEqual([true, false, false, false]);
    expect(observed[0].group).toBe('bsky-conversation:did:plc:me:new');
    sub.unsubscribe();
  });

  it('getMessages passes the convoId', () => {
    const chat = seed();
    chat.getMessages('convo-1').subscribe();

    const req = httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.getMessages`);
    expect(req.request.params.get('convoId')).toBe('convo-1');
    expect(req.request.headers.get('atproto-proxy')).toBe(PROXY);
    req.flush({ messages: [] });
  });

  it('sendMessage posts text and detected link facets', () => {
    const chat = seed();
    let sent: BskyMessageView | undefined;
    chat.sendMessage('convo-1', 'see https://example.com').subscribe((m) => (sent = m));

    const req = httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.sendMessage`);
    expect(req.request.headers.get('atproto-proxy')).toBe(PROXY);
    const body = req.request.body as {
      convoId: string;
      message: { text: string; facets?: unknown[] };
    };
    expect(body.convoId).toBe('convo-1');
    expect(body.message.text).toBe('see https://example.com');
    expect(body.message.facets?.length).toBe(1);
    req.flush({
      id: 'm1',
      rev: '1',
      text: 'see https://example.com',
      sender: { did: 'did:plc:me' },
      sentAt: '2026-01-01T00:00:00Z',
    });

    expect(sent?.id).toBe('m1');
  });

  it('listConvos filters by request status when asked', () => {
    const chat = seed();
    chat.listConvos(undefined, 'request').subscribe();

    const req = httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.listConvos`);
    expect(req.request.params.get('status')).toBe('request');
    req.flush({ convos: [] });

    chat.listConvos().subscribe();
    const all = httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.listConvos`);
    expect(all.request.params.has('status')).toBe(false);
    all.flush({ convos: [] });
  });

  it.each([
    ['acceptConvo', (c: BlueskyChatApi) => c.acceptConvo('c1'), { convoId: 'c1' }],
    ['leaveConvo', (c: BlueskyChatApi) => c.leaveConvo('c1'), { convoId: 'c1' }],
    ['muteConvo', (c: BlueskyChatApi) => c.setConvoMuted('c1', true), { convoId: 'c1' }],
    ['unmuteConvo', (c: BlueskyChatApi) => c.setConvoMuted('c1', false), { convoId: 'c1' }],
    [
      'addReaction',
      (c: BlueskyChatApi) => c.setReaction('c1', 'm1', '👍', true),
      { convoId: 'c1', messageId: 'm1', value: '👍' },
    ],
    [
      'removeReaction',
      (c: BlueskyChatApi) => c.setReaction('c1', 'm1', '👍', false),
      { convoId: 'c1', messageId: 'm1', value: '👍' },
    ],
    [
      'deleteMessageForSelf',
      (c: BlueskyChatApi) => c.deleteMessageForSelf('c1', 'm1'),
      { convoId: 'c1', messageId: 'm1' },
    ],
  ] as const)('%s posts to the PDS through the chat proxy', (name, call, body) => {
    const chat = seed();
    call(chat).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.${name}`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('atproto-proxy')).toBe(PROXY);
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('reads a missing chat declaration as "people I follow", without the chat proxy', () => {
    const chat = seed();
    let allow: string | undefined;
    chat.getAllowIncoming().subscribe((v) => (allow = v));

    const req = httpMock.expectOne((r) => r.url.endsWith('/xrpc/com.atproto.repo.getRecord'));
    expect(req.request.params.get('repo')).toBe('did:plc:me');
    expect(req.request.params.get('collection')).toBe('chat.bsky.actor.declaration');
    expect(req.request.params.get('rkey')).toBe('self');
    expect(req.request.headers.has('atproto-proxy')).toBe(false);
    req.flush(
      { error: 'RecordNotFound', message: 'Could not locate record' },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(allow).toBe('following');
  });

  it('reads and writes the chat declaration record in the account repo', () => {
    const chat = seed();
    let allow: string | undefined;
    chat.getAllowIncoming().subscribe((v) => (allow = v));
    httpMock
      .expectOne((r) => r.url.endsWith('/xrpc/com.atproto.repo.getRecord'))
      .flush({
        uri: 'at://did:plc:me/chat.bsky.actor.declaration/self',
        value: { allowIncoming: 'none' },
      });
    expect(allow).toBe('none');

    chat.setAllowIncoming('all').subscribe();
    const put = httpMock.expectOne((r) => r.url.endsWith('/xrpc/com.atproto.repo.putRecord'));
    expect(put.request.headers.has('atproto-proxy')).toBe(false);
    expect(put.request.body).toEqual({
      repo: 'did:plc:me',
      collection: 'chat.bsky.actor.declaration',
      rkey: 'self',
      record: { $type: 'chat.bsky.actor.declaration', allowIncoming: 'all' },
    });
    put.flush({ uri: 'at://x', cid: 'y' });
  });

  it('updateRead posts the convo and message ids', () => {
    const chat = seed();
    chat.updateRead('convo-1', 'm9').subscribe();

    const req = httpMock.expectOne((r) => r.url === `${PDS}/xrpc/chat.bsky.convo.updateRead`);
    expect(req.request.body).toEqual({ convoId: 'convo-1', messageId: 'm9' });
    req.flush({});
  });
});

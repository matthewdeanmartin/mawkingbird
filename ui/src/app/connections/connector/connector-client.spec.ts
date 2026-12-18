import { afterEach, describe, expect, it, vi } from 'vitest';
import { callConnector, ConnectorError, fetchConnectorInfo } from './connector-client';

const target = { url: 'http://127.0.0.1:7460', token: 'tok' };

function respond(status: number, body: string) {
  const fetchSpy = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  });
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

async function failure(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(ConnectorError);
    return (err as ConnectorError).failure;
  }
  throw new Error('expected a failure');
}

describe('connector client', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('posts Connect JSON with the token and without cookies', async () => {
    const fetchSpy = respond(200, '{"posts":[]}');
    await callConnector(target, 'GetTimeline', { cursor: '' });
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://127.0.0.1:7460/mawkingbird.connector.v1.ConnectorService/GetTimeline');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(init.redirect).toBe('error');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer tok',
      'Content-Type': 'application/json',
      'Connect-Protocol-Version': '1',
    });
    expect(init.body).toBe('{"cursor":""}');
  });

  it('classifies failures', async () => {
    respond(401, '{"code":"unauthenticated","message":"nope"}');
    expect(await failure(callConnector(target, 'GetInfo', {}))).toBe('unauthenticated');
    respond(501, '{"code":"unimplemented"}');
    expect(await failure(callConnector(target, 'GetPost', {}))).toBe('unimplemented');
    respond(403, '');
    expect(await failure(callConnector(target, 'GetInfo', {}))).toBe('forbidden');
    respond(200, '<html>');
    expect(await failure(callConnector(target, 'GetInfo', {}))).toBe('protocol');
    respond(200, '[1]');
    expect(await failure(callConnector(target, 'GetInfo', {}))).toBe('protocol');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    expect(await failure(callConnector(target, 'GetInfo', {}))).toBe('unreachable');
  });

  it('validates GetInfo', async () => {
    respond(
      200,
      JSON.stringify({
        protocolVersion: 1,
        name: 'Garden connector',
        version: '0.1',
        network: 'Garden Club',
        badge: 'A badge that is far too long',
        capabilities: ['CAPABILITY_TIMELINE', 'CAPABILITY_TELEPORT'],
      }),
    );
    expect(await fetchConnectorInfo(target)).toEqual({
      name: 'Garden connector',
      network: 'Garden Club',
      badge: 'A badge that is ',
      version: '0.1',
      capabilities: ['CAPABILITY_TIMELINE'],
    });

    respond(200, '{"protocolVersion":2,"network":"Future"}');
    expect(await failure(fetchConnectorInfo(target))).toBe('version');
    respond(200, '{"protocolVersion":1}');
    expect(await failure(fetchConnectorInfo(target))).toBe('protocol');
  });
});

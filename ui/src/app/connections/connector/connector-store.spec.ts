import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { connectorBaseUrl, ConnectorInfo, CONNECTORS_KEY, ConnectorStore } from './connector-store';

const info: ConnectorInfo = {
  name: 'Garden connector',
  network: 'Garden Club',
  badge: 'Garden',
  version: '1',
  capabilities: ['CAPABILITY_TIMELINE'],
};

describe('connectorBaseUrl', () => {
  it('accepts loopback HTTP with a port and normalises it', () => {
    expect(connectorBaseUrl(' http://127.0.0.1:7460/ ')).toBe('http://127.0.0.1:7460');
    expect(connectorBaseUrl('http://localhost:9000')).toBe('http://localhost:9000');
    expect(connectorBaseUrl('http://[::1]:7460')).toBe('http://[::1]:7460');
  });

  it('refuses anything that could only fail or leak', () => {
    for (const raw of [
      'https://127.0.0.1:7460',
      'http://127.0.0.1',
      'http://connector.local:7460',
      'http://192.168.1.4:7460',
      'http://user:pw@127.0.0.1:7460',
      'http://127.0.0.1:7460/path',
      'http://127.0.0.1:7460/?q=1',
      'not a url',
    ]) {
      expect(connectorBaseUrl(raw), raw).toBeNull();
    }
  });
});

describe('ConnectorStore', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('pairs, persists, toggles and removes', () => {
    const store = TestBed.inject(ConnectorStore);
    expect(store.all()).toEqual([]);
    const paired = store.pair('http://127.0.0.1:7460', ' tok ', info);
    expect(paired.token).toBe('tok');
    expect(paired.key).toMatch(/^[a-z0-9]{6}$/);
    expect(JSON.parse(localStorage.getItem(CONNECTORS_KEY)!)).toHaveLength(1);

    store.setEnabled(paired.key, false);
    expect(store.enabled()).toEqual([]);

    TestBed.resetTestingModule();
    const reloaded = TestBed.inject(ConnectorStore);
    expect(reloaded.all()[0]).toMatchObject({ key: paired.key, enabled: false });

    reloaded.remove(paired.key);
    expect(localStorage.getItem(CONNECTORS_KEY)).toBeNull();
  });

  it('re-pairing the same address keeps its key so cached ids stay valid', () => {
    const store = TestBed.inject(ConnectorStore);
    const first = store.pair('http://127.0.0.1:7460', 'a', info);
    const second = store.pair('http://127.0.0.1:7460/', 'b', { ...info, version: '2' });
    expect(second.key).toBe(first.key);
    expect(store.all()).toHaveLength(1);
    expect(store.all()[0].token).toBe('b');
  });

  it('ignores corrupt or tampered storage', () => {
    localStorage.setItem(
      CONNECTORS_KEY,
      JSON.stringify([
        { key: 'ok1', url: 'http://127.0.0.1:1', token: 't', enabled: true, info },
        { key: 'evil', url: 'https://evil.example', token: 't', enabled: true, info },
        { key: 'BAD KEY', url: 'http://127.0.0.1:2', token: 't', enabled: true, info },
        null,
      ]),
    );
    expect(
      TestBed.inject(ConnectorStore)
        .all()
        .map((c) => c.key),
    ).toEqual(['ok1']);
    TestBed.resetTestingModule();
    localStorage.setItem(CONNECTORS_KEY, '{not json');
    expect(TestBed.inject(ConnectorStore).all()).toEqual([]);
  });
});

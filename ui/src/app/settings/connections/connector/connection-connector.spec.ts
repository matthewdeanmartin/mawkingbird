import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConnectorStore } from '../../../connections/connector/connector-store';
import { ConnectionConnector } from './connection-connector';

interface Internals {
  address: WritableSignal<string>;
  token: WritableSignal<string>;
  pair(): Promise<void>;
}

const INFO = {
  protocolVersion: 1,
  name: 'Garden connector',
  version: '0.1',
  network: 'Garden Club',
  badge: 'Garden',
  capabilities: ['CAPABILITY_TIMELINE'],
};

function respond(status: number, body: object) {
  const fetchSpy = vi.fn().mockResolvedValue({
    ok: status === 200,
    status,
    text: async () => JSON.stringify(body),
  });
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

describe('ConnectionConnector', () => {
  let fixture: ComponentFixture<ConnectionConnector>;
  let page: Internals;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(ConnectionConnector);
    page = fixture.componentInstance as unknown as Internals;
    fixture.detectChanges();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('pairs a working connector and lists it', async () => {
    const fetchSpy = respond(200, INFO);
    page.token.set('tok');
    await page.pair();
    fixture.detectChanges();

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(TestBed.inject(ConnectorStore).all()[0]).toMatchObject({
      url: 'http://127.0.0.1:7460',
      token: 'tok',
      enabled: true,
    });
    expect(text()).toContain('Garden Club');
    expect(text()).toContain('Show in Home');
  });

  it('explains a refused token and stores nothing', async () => {
    respond(401, { code: 'unauthenticated' });
    page.token.set('wrong');
    await page.pair();
    fixture.detectChanges();

    expect(TestBed.inject(ConnectorStore).all()).toEqual([]);
    expect(text()).toContain('refused this pairing token');
  });

  it('refuses a non-loopback address without sending anything', async () => {
    const fetchSpy = respond(200, INFO);
    page.address.set('http://connector.local:7460');
    page.token.set('tok');
    await page.pair();
    fixture.detectChanges();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(text()).toContain('127.0.0.1 or localhost');
  });

  it('removes a paired connector', async () => {
    respond(200, INFO);
    page.token.set('tok');
    await page.pair();
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.connector-remove')!
      .click();
    fixture.detectChanges();
    expect(TestBed.inject(ConnectorStore).all()).toEqual([]);
  });
});

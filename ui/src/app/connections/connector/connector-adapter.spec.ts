import { describe, expect, it } from 'vitest';
import fixture from './fixtures/timeline.json';
import { renderConnectorText, toConnectorStatus } from './connector-adapter';
import { connectorRef } from './connector-ref';
import { WirePage } from './connector-types';

const ctx = { key: 'k1', badge: 'Garden' };
const posts = (fixture as WirePage).posts!;
const byId = (id: string) => posts.find((p) => p.id === id)!;

describe('connector adapter', () => {
  it('namespaces ids and keeps the connector reference', () => {
    const status = toConnectorStatus(byId('900'), ctx)!;
    expect(status.id).toBe('cx:k1:p:900');
    expect(status.account.id).toBe('cx:k1:u:1');
    expect(status.account.acct).toBe('alice@garden.example');
    expect(status.provider).toBe('connector');
    expect(connectorRef(status)).toEqual({
      connector: 'k1',
      badge: 'Garden',
      postId: '900',
      accountId: '1',
      canOpenPost: false,
      canOpenAccount: false,
    });
  });

  it('escapes text, links https URLs and marks tags and mentions', () => {
    const html = toConnectorStatus(byId('900'), ctx)!.content;
    expect(html).toContain('&lt;b&gt;cover&lt;/b&gt;');
    expect(html).not.toContain('<b>');
    expect(html).toContain('<span class="hashtag">#gardening</span>');
    expect(html).toContain('<span class="mention">@bob</span>');
    // The full stop after the URL stays outside the link.
    expect(html).toContain('href="https://garden.example/frost"');
    expect(html).toContain('</a>.</p>');
    expect(html.startsWith('<p>')).toBe(true);
    expect(html).toContain('</p><p>');
  });

  it('never emits a link for a non-https URL or a script URL', () => {
    const html = renderConnectorText('see http://plain.example and javascript:alert(1) "q" \'s\'');
    expect(html).not.toContain('<a');
    expect(html).toContain('&quot;q&quot;');
    expect(html).toContain('&#39;s&#39;');
  });

  it('keeps https media with dimensions and drops insecure media', () => {
    const status = toConnectorStatus(byId('900'), ctx)!;
    expect(status.media_attachments).toHaveLength(1);
    expect(status.media_attachments[0]).toMatchObject({
      type: 'image',
      url: 'https://garden.example/m/900.jpg',
      description: 'Covered raised beds',
      meta: { original: { width: 1200, height: 800 } },
    });
    expect(status.card?.title).toBe('Frost guide');
    expect(status.replies_count).toBe(2);
    expect(status.favourites_count).toBe(9);
  });

  it('maps reposts to reblogs and quotes to accepted quotes', () => {
    const repost = toConnectorStatus(byId('899'), ctx)!;
    expect(repost.content).toBe('');
    expect(repost.account.username).toBe('bob');
    expect(repost.reblog?.id).toBe('cx:k1:p:850');
    expect(repost.reblog?.account.username).toBe('alice');

    const quote = toConnectorStatus(byId('898'), ctx)!;
    expect(quote.quote?.state).toBe('accepted');
    expect(quote.quote?.quoted_status?.id).toBe('cx:k1:p:850');
    expect(quote.in_reply_to_id).toBe('cx:k1:p:850');
    expect(quote.in_reply_to_account_id).toBe('cx:k1:u:1');
  });

  it('drops protected authors and unreadable dates', () => {
    expect(toConnectorStatus(byId('897'), ctx)).toBeNull();
    expect(toConnectorStatus(byId('896'), ctx)).toBeNull();
    expect(toConnectorStatus({ id: 'x', createdAt: '2026-01-01T00:00:00Z' }, ctx)).toBeNull();
  });

  it('nests one level only', () => {
    const deep = {
      ...byId('898'),
      quote: { ...byId('898').quote!, quote: byId('900') },
    };
    expect(toConnectorStatus(deep, ctx)!.quote?.quoted_status?.quote).toBeNull();
  });
});

import { DOCUMENT } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { PageTitleStrategy } from '../shell/a11y/page-title-strategy';
import { APP_STRUCTURED_DATA, FEATURES_DESCRIPTION, SHARE_IMAGES, SITE_DESCRIPTION } from './seo';

@Component({ changeDetection: ChangeDetectionStrategy.Eager, template: 'page' })
class Page {}

describe('route SEO metadata', () => {
  beforeEach(() => {
    document.head
      .querySelectorAll(
        'meta[name="robots"], meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], script[type="application/ld+json"]',
      )
      .forEach((node) => node.remove());
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'features',
            component: Page,
            title: 'Features',
            data: {
              seoIndexable: true,
              seoDescription: FEATURES_DESCRIPTION,
              seoStructuredData: APP_STRUCTURED_DATA,
            },
          },
          {
            path: 'kit',
            component: Page,
            title: 'Kit',
            data: { seoIndexable: true, seoStructuredData: { name: '</script><b>' } },
          },
          {
            path: 'tools',
            component: Page,
            title: 'Tools',
            data: { seoIndexable: true, seoImage: 'tools', lang: 'en' },
          },
          {
            path: 'ar/mastodon-in-arabic',
            component: Page,
            title: 'ماستودون بالعربية',
            data: { seoIndexable: true, lang: 'ar' },
          },
          { path: 'login', component: Page, title: 'Sign in' },
          {
            path: 'home',
            component: Page,
            title: 'Home',
            data: { seoIndexable: true, seoCanonicalPath: '/' },
          },
        ]),
        { provide: TitleStrategy, useClass: PageTitleStrategy },
      ],
    });
  });

  it('sets a clean canonical and unique share metadata for public pages', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/features?code=private#reading');
    await router.navigateByUrl('/features');
    const doc = TestBed.inject(DOCUMENT);
    const meta = TestBed.inject(Meta);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://mawkingbird.com/features/',
    );
    expect(meta.getTag('property="og:url"')?.content).toBe('https://mawkingbird.com/features/');
    expect(meta.getTag('name="description"')?.content).toBe(FEATURES_DESCRIPTION);
    expect(meta.getTag('name="robots"')?.content).toBe('index, follow');
    expect(doc.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
  });

  it('shows the route family’s link-preview card and falls back to the default one', async () => {
    const router = TestBed.inject(Router);
    const meta = TestBed.inject(Meta);
    await router.navigateByUrl('/tools');
    expect(meta.getTag('property="og:image"')?.content).toBe(
      'https://mawkingbird.com/og/tools.png',
    );
    expect(meta.getTag('name="twitter:image"')?.content).toBe(
      'https://mawkingbird.com/og/tools.png',
    );
    expect(meta.getTag('property="og:image:alt"')?.content).toBe(SHARE_IMAGES.tools);
    await router.navigateByUrl('/login');
    expect(meta.getTag('property="og:image"')?.content).toBe(
      'https://mawkingbird.com/og/default.png',
    );
    expect(meta.getTag('name="twitter:image:alt"')?.content).toBe(SHARE_IMAGES.default);
  });

  it('sets Arabic page direction during prerender and restores direction on an English page', async () => {
    const router = TestBed.inject(Router);
    const doc = TestBed.inject(DOCUMENT);
    await router.navigateByUrl('/ar/mastodon-in-arabic');
    expect(doc.documentElement.lang).toBe('ar');
    expect(doc.documentElement.dir).toBe('rtl');
    await router.navigateByUrl('/tools');
    expect(doc.documentElement.lang).toBe('en');
    expect(doc.documentElement.dir).toBe('ltr');
  });

  it('clears public canonicals and descriptions when navigating to a utility route', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/features');
    await router.navigateByUrl('/login?code=private');
    const doc = TestBed.inject(DOCUMENT);
    const meta = TestBed.inject(Meta);
    expect(doc.querySelector('link[rel="canonical"]')).toBeNull();
    expect(meta.getTag('name="robots"')?.content).toBe('noindex, follow');
    expect(meta.getTag('name="description"')?.content).toBe(SITE_DESCRIPTION);
    expect(meta.getTag('property="og:title"')?.content).toContain('Sign in');
    expect(meta.getTag('property="og:url"')?.content).not.toContain('private');
  });

  it('keeps the home destination indexable with the front door canonical', async () => {
    await TestBed.inject(Router).navigateByUrl('/home?code=private#feed');
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('index, follow');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://mawkingbird.com/',
    );
    expect(TestBed.inject(Meta).getTag('property="og:url"')?.content).toBe(
      'https://mawkingbird.com/',
    );
    await TestBed.inject(Router).navigateByUrl('/login');
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('noindex, follow');
  });

  it('publishes one structured-data block per page and removes it on utility routes', async () => {
    const router = TestBed.inject(Router);
    const blocks = () => document.querySelectorAll('script[type="application/ld+json"]');
    await router.navigateByUrl('/features');
    expect(blocks()).toHaveLength(1);
    expect(JSON.parse(blocks()[0].textContent ?? '')).toEqual(APP_STRUCTURED_DATA);
    await router.navigateByUrl('/kit');
    expect(blocks()).toHaveLength(1);
    expect(blocks()[0].textContent).not.toContain('</script>');
    expect(JSON.parse(blocks()[0].textContent ?? '')).toEqual({ name: '</script><b>' });
    await router.navigateByUrl('/login');
    expect(blocks()).toHaveLength(0);
  });

  it('keeps preview public pages out of the index without a production canonical', async () => {
    const base = document.createElement('base');
    base.setAttribute('href', '/canary/');
    document.head.prepend(base);
    try {
      await TestBed.inject(Router).navigateByUrl('/features');
      expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('noindex, follow');
      expect(document.querySelector('link[rel="canonical"]')).toBeNull();
      expect(document.querySelector('script[type="application/ld+json"]')).toBeNull();
    } finally {
      base.remove();
    }
  });
});

import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Auth } from '../../platform/session/auth';
import { LanguageDiscovery } from './language-discovery';
import { LanguageDiscoveryService } from './language-discovery-service';

describe('language discovery screen', () => {
  let query: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  beforeEach(() => {
    localStorage.clear();
    query = new BehaviorSubject(convertToParamMap({ language: 'th' }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: query, snapshot: { data: {}, queryParamMap: query.value } },
        },
      ],
    });
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('shows a short pitch and language-preserving login link without searching anonymously', () => {
    TestBed.inject(Auth).enterAnonymous('https://mastodon.social');
    const fixture = TestBed.createComponent(LanguageDiscovery);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h2')?.textContent).toContain('Build your own starter kit');
    const link = host.querySelector<HTMLAnchorElement>('a[href^="/login"]')!;
    expect(link.textContent).toContain('Find people posting in Thai');
    expect(new URL(link.href).searchParams.get('next')).toBe(
      '/build-your-own-starter-kit/th?search=1',
    );
    expect(TestBed.inject(LanguageDiscoveryService).searched()).toBe(false);
    expect(host.querySelector('app-account-result-card')).toBeNull();
  });
  it('restores the language from the URL and follows later changes', () => {
    TestBed.inject(Auth).enterAnonymous('https://mastodon.social');
    const fixture = TestBed.createComponent(LanguageDiscovery);
    fixture.detectChanges();
    query.next(convertToParamMap({ language: 'fil' }));
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('a[href^="/login"]')
        ?.getAttribute('href'),
    ).toContain('tl');
    expect(TestBed.inject(LanguageDiscoveryService).busy()).toBe(false);
  });
});

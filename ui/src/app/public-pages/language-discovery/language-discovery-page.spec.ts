import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { LanguageDiscoveryPage } from './language-discovery-page';
import languages from './language-pages.json';

describe('language discovery public document', () => {
  it('renders a short pitch, language links and a login return without any API providers', () => {
    const data = { discoveryLanguage: 'th', discoveryName: 'Thai' };
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data }, data: of(data) } },
      ],
    });
    const fixture = TestBed.createComponent(LanguageDiscoveryPage);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h1')?.textContent).toContain('Find people posting in Thai');
    expect(host.querySelector('section')?.textContent).toContain('choose who to follow');
    expect(host.querySelectorAll('nav a')).toHaveLength(Object.keys(languages).length);
    expect(host.querySelector('a[href^="/login?"]')?.getAttribute('href')).toContain(
      'th%3Fsearch%3D1',
    );
    expect(host.querySelector('app-language-discovery')).toBeNull();
    expect(host.querySelector('app-account-result-card')).toBeNull();
  });
});

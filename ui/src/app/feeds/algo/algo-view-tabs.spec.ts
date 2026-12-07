import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AlgoViewTabs } from './algo-view-tabs';
import { Auth } from '../../platform/session/auth';
import { NATIVE_PROFILES } from '../../platform/session/platform-login';
import { Wellness } from '../../wellness/wellness';

describe('Algo view picker', () => {
  beforeEach(() => localStorage.clear());

  function render(view: string, native: boolean, before?: () => void): HTMLElement {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: NATIVE_PROFILES, useValue: native ? {} : null }],
    });
    TestBed.inject(Auth).setToken('reader');
    before?.();
    const fixture = TestBed.createComponent(AlgoViewTabs);
    fixture.componentRef.setInput('view', view);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function options(el: HTMLElement): string[] {
    return [...el.querySelectorAll('a')].map((option) => option.getAttribute('href')!);
  }

  it('Native lists Good Stuff, Relationships and Catch-up, with the current view selected', () => {
    const el = render('relationships', true);
    expect(options(el)).toEqual(['/algo', '/algo/people', '/algo/catch-up']);
    expect(el.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe('/algo/people');
  });

  it('the web has no Relationships view', () => {
    expect(options(render('goodStuff', false))).toEqual(['/algo', '/algo/catch-up']);
  });

  it('Wellness demotion drops Good Stuff, except while you are on it', () => {
    const demote = () => TestBed.inject(Wellness).set('demoteGoodStuff', true);
    expect(options(render('catchUp', true, demote))).toEqual(['/algo/people', '/algo/catch-up']);
    TestBed.resetTestingModule();
    expect(options(render('goodStuff', true, demote))).toEqual([
      '/algo',
      '/algo/people',
      '/algo/catch-up',
    ]);
  });

  it('choosing a view navigates to its route', () => {
    const el = render('goodStuff', false);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    el.querySelector<HTMLAnchorElement>('a[href="/algo/catch-up"]')!.click();
    expect(TestBed.inject(Router).serializeUrl(navigate.mock.calls[0][0] as UrlTree)).toBe(
      '/algo/catch-up',
    );
  });

  it('hides itself when only one view is available', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: NATIVE_PROFILES, useValue: null }],
    });
    TestBed.inject(Auth).enterAnonymous('https://social.example');
    const fixture = TestBed.createComponent(AlgoViewTabs);
    fixture.componentRef.setInput('view', 'goodStuff');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('nav')).toBeNull();
  });
});

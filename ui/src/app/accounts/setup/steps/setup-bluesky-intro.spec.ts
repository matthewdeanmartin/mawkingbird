import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlueskyApi } from '../../../connections/bluesky/bluesky-api';
import { SetupState } from '../setup-state';
import { SetupBlueskyIntro } from './setup-bluesky-intro';

describe('Bluesky setup introduction', () => {
  const api = {
    post: vi.fn(),
    setPinnedPost: vi.fn(),
    resolveHandle: vi.fn(),
  };

  beforeEach(() => {
    localStorage.clear();
    vi.resetAllMocks();
    api.post.mockReturnValue(
      of({ uri: 'at://did:plc:alice/app.bsky.feed.post/first', cid: 'cid' }),
    );
    TestBed.configureTestingModule({
      providers: [provideRouter([]), SetupState, { provide: BlueskyApi, useValue: api }],
    });
  });

  function render() {
    const fixture = TestBed.createComponent(SetupBlueskyIntro);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    input.value = 'Hello from my new account';
    input.dispatchEvent(new Event('input'));
    return fixture;
  }

  it('Next publishes once and remembers the post on returning', async () => {
    const fixture = render();
    const state = TestBed.inject(SetupState);
    await state.commit?.();
    await state.commit?.();
    expect(api.post).toHaveBeenCalledTimes(1);
    fixture.destroy();
    const returned = TestBed.createComponent(SetupBlueskyIntro);
    returned.detectChanges();
    expect(returned.nativeElement.textContent).toContain('View post');
    expect(returned.nativeElement.querySelector('textarea')).toBeNull();
    await state.commit?.();
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('keeps text and refuses to advance after a failed post', async () => {
    api.post.mockReturnValue(throwError(() => new Error('offline')));
    const fixture = render();
    await expect(TestBed.inject(SetupState).commit?.()).rejects.toThrow();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('That didn’t post');
    expect(TestBed.inject(SetupState).record().intro?.text).toBe('Hello from my new account');
  });

  it('remembers text when leaving without publishing', () => {
    const fixture = render();
    fixture.destroy();
    const returned = TestBed.createComponent(SetupBlueskyIntro);
    returned.detectChanges();
    expect(returned.nativeElement.querySelector('textarea').value).toBe(
      'Hello from my new account',
    );
    expect(api.post).not.toHaveBeenCalled();
  });
});

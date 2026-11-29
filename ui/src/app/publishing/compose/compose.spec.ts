import { Router } from '@angular/router';
import { ConnectionMeter } from '../../platform/network/connection-meter';
import { readOutbox } from '../../platform/offline/outbox-summary';
import { AppDialogs } from '../../shell/app-dialogs';
import { HttpErrorResponse, provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Signal, WritableSignal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { Pseudonymity } from '../../accounts/pseudonymity';
import { Drafts, emptyDraftSnapshot } from '../drafts';
import { PageDiagnostics } from '../../platform/diagnostics/page-diagnostics';
import { Status } from '../../platform/api/models';
import { Auth } from '../../platform/session/auth';
import { Server } from '../../platform/http/server';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BlueskyVideo, BlueskyVideoError } from '../../connections/bluesky/bluesky-video';
import { BlueskyLinkCard } from '../../connections/bluesky/bluesky-link-card';
import { BlueskyPostControls } from '../../connections/bluesky/bluesky-post-controls';
import { CorsProxySettings } from '../../connections/cors-proxy/cors-proxy-settings';
import { ShortenerSettings } from '../../connections/shortener/shortener-settings';
import { Compose, cameraCaptureSupport, PostTarget, describePostFailure } from './compose';
import { ImageDescriber } from '../image-describer/image-describer';
import { MataroaSettings } from '../../connections/mataroa/mataroa-settings';
import { BloggerSession } from '../../connections/blogger/blogger-session';
import { HugoSettings } from '../../connections/hugo/hugo-settings';
import { HugoEdit, HugoEditSession } from '../../connections/hugo/hugo-edit-session';
import { HugoDeployWatch } from '../../connections/hugo/hugo-deploy-watch';
import { enableProxyFlags } from '../../testing/enable-proxy-flags';

/** Edit codes are stored apart from the records — see storage-registry.ts. */
function storedEditKeys(): Record<string, string> {
  return JSON.parse(localStorage.getItem('mockingbird_paste_edit_keys') ?? '{}');
}

/** Expose the protected internals for white-box testing. */
interface ComposeInternals {
  text: WritableSignal<string>;
  previewVisible: Signal<boolean>;
  submitting: WritableSignal<boolean>;
  uploading: WritableSignal<boolean>;
  visibility: WritableSignal<string>;
  cwOpen: WritableSignal<boolean>;
  spoilerText: WritableSignal<string>;
  sensitive: WritableSignal<boolean>;
  // `file` is the original bytes, kept so a Bluesky leg can upload them to its
  // own repo — Mastodon's upload is not reusable there.
  media: WritableSignal<{ media: { id: string }; description: string; file?: File }[]>;
  metadataDescribed: Signal<ReadonlySet<string>>;
  setMediaDescription(index: number, description: string): void;
  prefillDescription(file: File, embedded: Promise<string | null>): Promise<void>;
  aiDescribed: Signal<ReadonlySet<string>>;
  describeWithAi(index: number): Promise<void>;
  mediaNotice: WritableSignal<string>;
  uploadFiles(files: File[]): void;
  pollOpen: WritableSignal<boolean>;
  pollOptions: WritableSignal<string[]>;
  pollMultiple: WritableSignal<boolean>;
  pollExpiresIn: WritableSignal<number>;
  canSubmit: Signal<boolean>;
  altTextNote: Signal<string | null>;
  altTextMissing: Signal<boolean>;
  canAttachMedia: Signal<boolean>;
  canAddPoll: Signal<boolean>;
  countdown: Signal<number | null>;
  scheduleOpen: WritableSignal<boolean>;
  scheduleAt: WritableSignal<string>;
  thread: WritableSignal<string[]>;
  segments: Signal<string[]>;
  overLimit: Signal<boolean>;
  effectiveMax: Signal<number>;
  addThreadBox(): void;
  setThreadText(index: number, value: string): void;
  removeThreadBox(index: number): void;
  cancelSend(): void;
  publishNow(): void;
  target: WritableSignal<PostTarget>;
  pasteLanguage: WritableSignal<string>;
  pasteExpiry: WritableSignal<string>;
  pasteProviderId: WritableSignal<string>;
  onPasteProviderChange(providerId: string): void;
  onPasteExpiryChange(expiry: string): void;
  onTargetChange(target: PostTarget): void;
  onVisibilityChange(visibility: string): void;
  cancelHugoEdit(): void;
  pendingSelfCleanup: WritableSignal<string | null>;
  selfCleanupError: WritableSignal<string | null>;
  draftSaved: WritableSignal<boolean>;
  draftSaveFailed: WritableSignal<boolean>;
  saveDraft(): void;
  deleteSelfDraftCopy(): void;
  showTargetPicker: Signal<boolean>;
  crossPostError: Signal<string | null>;
  postError: Signal<{ message: string } | null>;
  toggleCw(): void;
  togglePoll(): void;
  addPollOption(): void;
  removePollOption(index: number): void;
  setPollOption(index: number, value: string): void;
  removeMedia(index: number): void;
  submit(): void;
  blogDraft: WritableSignal<boolean>;
  postLanguage: WritableSignal<string>;
  langMismatch: WritableSignal<{ picked: string; detected: string } | null>;
  onLanguageChange(code: string): void;
  dismissLangMismatch(): void;
  pkmWarning: WritableSignal<string[] | null>;
  confirmPkmAndSend(): void;
  dismissPkmWarning(): void;
  showReplyMentionHint: Signal<boolean>;
  shortenError: WritableSignal<string | null>;
  shortenerConsentPrompt: WritableSignal<{
    carriesCredential: boolean;
    proxy: { label: string };
  } | null>;
  shortenLinks(): Promise<void>;
  acceptShortenerConsent(): Promise<void>;
  declineShortenerConsent(): void;
  openInWrite(): Promise<void>;
}

function internals(fixture: ComponentFixture<Compose>): ComposeInternals {
  return fixture.componentInstance as unknown as ComposeInternals;
}

describe('Compose', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    // The Blogger token lives in sessionStorage; without this a test that links
    // it leaks a connected state into every test that follows.
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    // These specs use a third-party proxy as the vehicle for testing proxy
    enableProxyFlags();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  function setUp(): ComponentFixture<Compose> {
    const fixture = TestBed.createComponent(Compose);
    fixture.detectChanges();
    return fixture;
  }

  it('uses shared compact actions and a keyboard-accessible attachment button', () => {
    const fixture = setUp();
    const element = fixture.nativeElement as HTMLElement;
    const file = element.querySelector('input[type="file"]') as HTMLInputElement;
    const openFile = vi.spyOn(file, 'click').mockImplementation(() => undefined);
    const attach = element.querySelector('button[aria-label^="Attach media"]') as HTMLButtonElement;
    expect(attach.hasAttribute('mbPostAction')).toBe(true);
    expect(attach.type).toBe('button');
    attach.click();
    expect(openFile).toHaveBeenCalledOnce();
    const sensitive = element.querySelector(
      'button[aria-label="Mark media sensitive"]',
    ) as HTMLButtonElement;
    sensitive.click();
    fixture.detectChanges();
    expect(sensitive.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('.compose-tools')?.tagName).toBe('MB-POST-ACTIONS');
    expect(element.querySelector('button[mbButton][mbPostAction]')).toBeNull();
  });

  it('suggests a Feed Builder future tag for a post in its language, and adds it only on a click', () => {
    localStorage.setItem(
      'mockingbird_future_tag_hints',
      JSON.stringify({
        'science-fiction.it': {
          lang: 'it',
          futures: [{ tag: 'Fantascienza', source: 'ScienceFiction' }],
          topicTags: ['ScienceFiction', 'SciFi'],
        },
      }),
    );
    const f = setUp();
    const element = f.nativeElement as HTMLElement;
    internals(f).postLanguage.set('it');
    internals(f).text.set('Appena finito Dune #ScienceFiction');
    f.detectChanges();
    const add = element.querySelector('.future-tag-hint button') as HTMLButtonElement;
    expect(add.textContent).toContain('#Fantascienza');
    expect(internals(f).text()).toBe('Appena finito Dune #ScienceFiction');
    add.click();
    f.detectChanges();
    expect(internals(f).text()).toBe('Appena finito Dune #ScienceFiction #Fantascienza');
    expect(element.querySelector('.future-tag-hint')).toBeNull();
    // Another language: no suggestion.
    internals(f).postLanguage.set('en');
    internals(f).text.set('Just finished Dune #ScienceFiction');
    f.detectChanges();
    expect(element.querySelector('.future-tag-hint')).toBeNull();
  });

  // ---------------------------------------------------------------- alt text

  it('checks a manually typed reply handle before posting and keeps misspelled replies intact', async () => {
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent');
    f.componentRef.setInput('replyToHandle', 'original');
    f.detectChanges();
    internals(f).text.set('@original @typo hello');
    await internals(f).submit();
    httpMock.expectNone('/api/v1/statuses');
    httpMock
      .expectOne((req) => req.url === '/api/v2/search' && req.params.get('q') === 'typo')
      .flush({ accounts: [] });
    await vi.waitFor(() => expect(internals(f).crossPostError()).toContain('No exact account'));
    expect(internals(f).text()).toBe('@original @typo hello');
    httpMock.expectNone('/api/v1/statuses');
  });

  it('publishes an unchanged reply only after reviewing the resolved mention', async () => {
    vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent');
    f.detectChanges();
    internals(f).text.set('@alice hello');
    await internals(f).submit();
    httpMock
      .expectOne((req) => req.url === '/api/v2/search')
      .flush({
        accounts: [
          {
            acct: 'alice',
            username: 'alice',
            display_name: 'Alice',
            url: 'https://home.test/@alice',
          },
        ],
      });
    await vi.waitFor(() => expect(AppDialogs.prototype.confirm).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    const sent = httpMock.expectOne('/api/v1/statuses');
    expect(sent.request.body.status).toBe('@alice hello');
    sent.flush({ id: 'reply' });
  });

  it('warns before sending a reply that mentions nobody, and sends only when confirmed', async () => {
    const confirm = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(false);
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent');
    f.componentRef.setInput('replyToHandle', 'alice');
    f.detectChanges();
    internals(f).text.set('hello with no handle');
    await internals(f).submit();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(String(confirm.mock.calls[0][0])).toContain('will not be notified');
    await new Promise((resolve) => setTimeout(resolve, 0));
    httpMock.expectNone('/api/v1/statuses');

    confirm.mockResolvedValue(true);
    await internals(f).submit();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 0));
    httpMock.expectOne('/api/v1/statuses').flush({ id: 'reply' });
  });

  it('says a private message with no mention reaches nobody', async () => {
    const confirm = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(false);
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent');
    f.componentRef.setInput('initialVisibility', 'direct');
    f.componentRef.setInput('expectedMentions', ['alice']);
    f.detectChanges();
    internals(f).text.set('just between us');
    await internals(f).submit();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(String(confirm.mock.calls[0][0])).toContain('nobody else will receive it');
    await new Promise((resolve) => setTimeout(resolve, 0));
    httpMock.expectNone('/api/v1/statuses');
  });

  it('does not ask to confirm the chat partner it was told to expect', async () => {
    const confirm = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent');
    f.componentRef.setInput('initialVisibility', 'direct');
    f.componentRef.setInput('expectedMentions', ['alice']);
    f.detectChanges();
    internals(f).text.set('@alice see you at six');
    await internals(f).submit();
    httpMock.expectNone((req) => req.url === '/api/v2/search');
    expect(confirm).not.toHaveBeenCalled();
    const sent = httpMock.expectOne('/api/v1/statuses');
    expect(sent.request.body.status).toBe('@alice see you at six');
    sent.flush({ id: 'dm' });
  });

  describe('1:1 chat partner', () => {
    function chat(kind: 'public' | 'private') {
      const f = TestBed.createComponent(Compose);
      f.componentRef.setInput('inReplyToId', 'parent');
      f.componentRef.setInput('chatMode', true);
      f.componentRef.setInput('initialVisibility', kind === 'private' ? 'direct' : 'public');
      f.componentRef.setInput('expectedMentions', ['alice']);
      f.componentRef.setInput('chatPartner', { handle: 'alice', kind });
      f.componentRef.setInput('initialText', '@alice ');
      f.detectChanges();
      return f;
    }

    for (const kind of ['private', 'public'] as const) {
      it(`puts @partner in front of a ${kind} message that mentions nobody, with no dialog`, async () => {
        const confirm = vi.spyOn(AppDialogs.prototype, 'confirm');
        const f = chat(kind);
        internals(f).text.set('see you at six');
        await internals(f).submit();
        expect(confirm).not.toHaveBeenCalled();
        const sent = httpMock.expectOne('/api/v1/statuses');
        expect(sent.request.body.status).toBe('@alice see you at six');
        sent.flush({ id: 'm1', visibility: kind === 'private' ? 'direct' : 'public' });
      });
    }

    it('leaves a message that already mentions the partner alone', async () => {
      const f = chat('private');
      internals(f).text.set('ok @alice@home.test, six it is');
      await internals(f).submit();
      const sent = httpMock.expectOne('/api/v1/statuses');
      expect(sent.request.body.status).toBe('ok @alice@home.test, six it is');
      sent.flush({ id: 'm1' });
    });

    it('also mentions the partner in a public chat that mentions only someone else', async () => {
      const confirm = vi.spyOn(AppDialogs.prototype, 'confirm');
      const f = chat('public');
      internals(f).text.set('have you met @bob?');
      await internals(f).submit();
      httpMock.expectNone((req) => req.url === '/api/v2/search');
      expect(confirm).not.toHaveBeenCalled();
      const sent = httpMock.expectOne('/api/v1/statuses');
      expect(sent.request.body.status).toBe('@alice have you met @bob?');
      sent.flush({ id: 'm1' });
    });

    it('stops a private message that mentions only someone else, without a dialog', async () => {
      const confirm = vi.spyOn(AppDialogs.prototype, 'confirm');
      const f = chat('private');
      internals(f).text.set('@bob secret');
      await internals(f).submit();
      expect(confirm).not.toHaveBeenCalled();
      httpMock.expectNone('/api/v1/statuses');
      expect(internals(f).crossPostError()).toContain('@bob');
      expect(internals(f).text()).toBe('@bob secret');
    });

    it('refills the box with the mention after sending', async () => {
      const f = chat('private');
      internals(f).text.set('@alice first');
      await internals(f).submit();
      httpMock.expectOne('/api/v1/statuses').flush({ id: 'm1', visibility: 'direct' });
      await vi.waitFor(() => expect(internals(f).text()).toBe('@alice '));
    });
  });

  it('does not send edited text after a mention check started for an older reply', async () => {
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent');
    f.detectChanges();
    internals(f).text.set('@alice original');
    await internals(f).submit();
    internals(f).text.set('@someoneelse changed');
    httpMock
      .expectOne((req) => req.url === '/api/v2/search')
      .flush({ accounts: [{ acct: 'alice', username: 'alice' }] });
    await vi.waitFor(() => expect(internals(f).crossPostError()).toBeTruthy());
    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).text()).toBe('@someoneelse changed');
  });

  it('Fullscreen edit hands text and quote to Write', async () => {
    const f = setUp();
    const quotedStatus = { id: 'q1', content: '<p>quoted</p>' } as unknown as Status;
    f.componentRef.setInput('quotedStatusId', 'q1');
    f.componentRef.setInput('quotedStatus', quotedStatus);
    f.componentRef.setInput('fullscreenEdit', true);
    f.detectChanges();
    internals(f).text.set('my thoughts on this');
    internals(f).pollOpen.set(true);
    internals(f).pollOptions.set(['Yes', '', 'No']);
    internals(f).pollMultiple.set(true);
    internals(f).pollExpiresIn.set(300);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    await internals(f).openInWrite();

    const handoff = TestBed.inject(Drafts).takeHandoff();
    expect(handoff?.snapshot.segments).toEqual(['my thoughts on this']);
    expect(handoff?.snapshot.poll).toEqual({
      options: ['Yes', '', 'No'],
      multiple: true,
      expiresIn: 300,
    });
    expect(handoff?.snapshot.quotedStatusId).toBe('q1');
    expect(handoff?.quotedStatus).toBe(quotedStatus);
    expect(navigate).toHaveBeenCalledWith(['/write'], { queryParams: { handoff: 1 } });
  });

  it('keeps the mini composer draft when navigation to Write is cancelled', async () => {
    const f = setUp();
    f.componentRef.setInput('fullscreenEdit', true);
    f.detectChanges();
    const drafts = TestBed.inject(Drafts);
    internals(f).text.set('still here');
    drafts.autosave('new', { ...emptyDraftSnapshot('private'), segments: ['still here'] });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(false);
    await internals(f).openInWrite();
    expect(drafts.takeHandoff()).toBeNull();
    expect(drafts.loadAutosave('new')?.segments).toEqual(['still here']);
    expect(internals(f).text()).toBe('still here');
  });

  describe('alt text', () => {
    /** A minimal JPEG whose EXIF ImageDescription is the given text. */
    function jpegDescribed(text: string): Uint8Array<ArrayBuffer> {
      const value = [...new TextEncoder().encode(text), 0];
      const le16 = (n: number) => [n & 255, (n >> 8) & 255];
      const le32 = (n: number) => [...le16(n), (n >> 16) & 255, (n >>> 24) & 255];
      const chars = (t: string) => Array.from(t, (c) => c.charCodeAt(0));
      const tiff = [...chars('II'), ...le16(42), ...le32(8), ...le16(1), ...le16(0x010e)];
      tiff.push(...le16(2), ...le32(value.length), ...le32(26), ...le32(0), ...value);
      const app1 = [...chars('Exif'), 0, 0, ...tiff];
      const len = app1.length + 2;
      return Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, len >> 8, len & 255, ...app1, 0xff, 0xda]);
    }

    it('prefills alt text from the image metadata and drops the note once edited', async () => {
      const f = setUp();
      const file = new File([jpegDescribed('A heron on a post')], 'heron.jpg', {
        type: 'image/jpeg',
      });
      internals(f).uploadFiles([file]);
      await vi.waitFor(() =>
        httpMock
          .expectOne('/api/v2/media')
          .flush({ id: 'm9', type: 'image', url: 'u', preview_url: 'p', description: null }),
      );
      await vi.waitFor(() => expect(internals(f).media()[0].description).toBe('A heron on a post'));
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('.alt-from-metadata')?.textContent).toContain(
        'Filled in from the description saved in this image',
      );
      internals(f).setMediaDescription(0, 'A grey heron on a mooring post');
      f.detectChanges();
      expect(el.querySelector('.alt-from-metadata')).toBeNull();
    });

    it('describes an image with AI on request, for review, and never over typed text', async () => {
      const describer = TestBed.inject(ImageDescriber);
      vi.spyOn(describer, 'available').mockReturnValue(true);
      const describe = vi.spyOn(describer, 'describe').mockResolvedValue('A heron on a post');
      const f = setUp();
      const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
      internals(f).media.set([
        { media: { id: 'm1', type: 'image', preview_url: 'p' } as never, description: '', file },
      ]);
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('.describe-ai')).not.toBeNull();
      await internals(f).describeWithAi(0);
      f.detectChanges();
      expect(describe.mock.calls[0][0]).toBe(file);
      expect(internals(f).media()[0].description).toBe('A heron on a post');
      expect(el.querySelector('.alt-from-metadata')?.textContent).toContain('Written by AI');
      // Still offered (to try again) until the writer edits it themselves.
      expect(el.querySelector('.describe-ai')).not.toBeNull();
      internals(f).setMediaDescription(0, 'A grey heron');
      f.detectChanges();
      expect(internals(f).aiDescribed().size).toBe(0);
      expect(el.querySelector('.describe-ai')).toBeNull();
    });

    it('shows nothing AI-related when OpenRouter is not configured', () => {
      const f = setUp();
      internals(f).media.set([{ media: { id: 'm1', type: 'image' } as never, description: '' }]);
      f.detectChanges();
      expect((f.nativeElement as HTMLElement).querySelector('.describe-ai')).toBeNull();
    });

    it('offers the camera only on touch-first devices', () => {
      const win = (coarse: boolean, ua: string) =>
        ({
          matchMedia: () => ({ matches: coarse }),
          navigator: { userAgent: ua },
        }) as unknown as Window;
      expect(cameraCaptureSupport(win(false, 'Mozilla/5.0 (Windows NT 10.0)'))).toBeNull();
      expect(cameraCaptureSupport(win(true, 'Mozilla/5.0 (Linux; Android 14)'))).toEqual({
        accept: 'image/*',
      });
      expect(
        cameraCaptureSupport(win(true, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1')),
      ).toEqual({ accept: 'image/*,video/*' });
    });

    it('never overwrites a description the writer already typed', async () => {
      const f = setUp();
      const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
      internals(f).media.set([
        { media: { id: 'm1', type: 'image' } as never, description: 'Mine', file },
      ]);
      await internals(f).prefillDescription(file, Promise.resolve('From metadata'));
      expect(internals(f).media()[0].description).toBe('Mine');
      expect(internals(f).metadataDescribed().size).toBe(0);
    });

    function attach(f: ComponentFixture<Compose>, type: string, description = ''): void {
      internals(f).media.set([
        { media: { id: 'm1', type, description: null } as never, description },
      ]);
      f.detectChanges();
    }

    /**
     * Advisory unless the user asked for the friction. Blocking a send on a
     * setting nobody turned on is how a composer trains people to attach
     * nothing rather than to describe what they attach.
     */
    it('advises without blocking when the requirement is off', () => {
      TestBed.inject(ClientPrefs).requireAltText.set(false);
      const f = setUp();
      internals(f).text.set('a post with a picture');
      attach(f, 'image');

      expect(internals(f).altTextNote()).toContain('Screen readers will skip');
      expect(internals(f).altTextMissing()).toBe(false);
      expect(internals(f).canSubmit()).toBe(true);
    });

    it('blocks sending once the user opts into the requirement', () => {
      TestBed.inject(ClientPrefs).requireAltText.set(true);
      const f = setUp();
      internals(f).text.set('a post with a picture');
      attach(f, 'image');

      expect(internals(f).altTextMissing()).toBe(true);
      expect(internals(f).canSubmit()).toBe(false);
    });

    it('is satisfied by a description', () => {
      TestBed.inject(ClientPrefs).requireAltText.set(true);
      const f = setUp();
      internals(f).text.set('a post with a picture');
      attach(f, 'image', 'a photograph of a cat');

      expect(internals(f).altTextNote()).toBeNull();
      expect(internals(f).canSubmit()).toBe(true);
    });

    /** An upload the server could not place may never publish; nagging is noise. */
    it('does not nag about an attachment the server could not place', () => {
      TestBed.inject(ClientPrefs).requireAltText.set(true);
      const f = setUp();
      internals(f).text.set('a post with a mystery file');
      attach(f, 'unknown');

      expect(internals(f).altTextMissing()).toBe(false);
      expect(internals(f).canSubmit()).toBe(true);
    });
  });

  // ---------------------------------------------------------------- canSubmit

  it('canSubmit is false when text is empty', () => {
    const f = setUp();
    expect(internals(f).canSubmit()).toBe(false);
  });

  it('canSubmit is true when text has non-whitespace content', () => {
    const f = setUp();
    internals(f).text.set('Hello world');
    expect(internals(f).canSubmit()).toBe(true);
  });

  it('canSubmit is false when text is only whitespace', () => {
    const f = setUp();
    internals(f).text.set('   ');
    expect(internals(f).canSubmit()).toBe(false);
  });

  it('canSubmit is false while submitting', () => {
    const f = setUp();
    internals(f).text.set('Hello');
    internals(f).submitting.set(true);
    expect(internals(f).canSubmit()).toBe(false);
  });

  it('canSubmit is false while uploading media', () => {
    const f = setUp();
    internals(f).text.set('Hello');
    internals(f).uploading.set(true);
    expect(internals(f).canSubmit()).toBe(false);
  });

  // ---------------------------------------------------------- link shortening

  // A credentialed provider rather than is.gd, and that swap is the point. is.gd
  // answers browsers directly, so it is marked `corsOpen` and never offers a
  // proxy at all; the keyed shorteners genuinely refuse browsers, which is what
  // makes them the honest subject for the consent flow. Dub specifically because
  // it needs only a key — Short.io additionally requires a domain.
  it('asks before the proxy sees a credentialed request, then retries after consent', async () => {
    const settings = TestBed.inject(ShortenerSettings);
    settings.setKey('dub', 'dub_test');
    settings.activate('dub');
    TestBed.inject(CorsProxySettings).select('allorigins');
    const f = setUp();
    const original = 'See https://example.com/a-very-long-destination-that-needs-shortening';
    internals(f).text.set(original);

    const firstAttempt = internals(f).shortenLinks();
    httpMock
      .expectOne((request) => request.url.startsWith('https://api.dub.co'))
      .error(new ProgressEvent('error'), { status: 0 });
    await firstAttempt;

    // A key is on the line here, so the disclosure has to say so.
    expect(internals(f).shortenerConsentPrompt()?.carriesCredential).toBe(true);
    expect(internals(f).text()).toBe(original);
    httpMock.expectNone((request) => request.url.startsWith('https://api.allorigins.win/raw'));

    const retry = internals(f).acceptShortenerConsent();
    httpMock
      .expectOne((request) => request.url.startsWith('https://api.dub.co'))
      .error(new ProgressEvent('error'), { status: 0 });
    httpMock
      .expectOne((request) => request.url.startsWith('https://api.allorigins.win/raw'))
      .flush({ shortLink: 'https://dub.sh/abc123', id: 'x1', key: 'abc123' });
    await retry;

    expect(internals(f).text()).toBe('See https://dub.sh/abc123');
    expect(internals(f).shortenerConsentPrompt()).toBeNull();
  });

  it('keeps the post unchanged and suggests alternatives when proxy consent is declined', async () => {
    const settings = TestBed.inject(ShortenerSettings);
    settings.setKey('dub', 'dub_test');
    settings.activate('dub');
    TestBed.inject(CorsProxySettings).select('allorigins');
    const f = setUp();
    const original = 'See https://example.com/a-very-long-destination-that-needs-shortening';
    internals(f).text.set(original);

    const attempt = internals(f).shortenLinks();
    httpMock
      .expectOne((request) => request.url.startsWith('https://api.dub.co'))
      .error(new ProgressEvent('error'), { status: 0 });
    await attempt;
    internals(f).declineShortenerConsent();

    expect(internals(f).text()).toBe(original);
    expect(internals(f).shortenError()).toContain('different CORS proxy');
  });

  it('canSubmit is true with an open poll that has at least 2 non-empty options', () => {
    const f = setUp();
    internals(f).pollOpen.set(true);
    internals(f).pollOptions.set(['Option A', 'Option B']);
    expect(internals(f).canSubmit()).toBe(true);
  });

  it('canSubmit is false with a poll where fewer than 2 options are filled', () => {
    const f = setUp();
    internals(f).pollOpen.set(true);
    internals(f).pollOptions.set(['Only one', '']);
    expect(internals(f).canSubmit()).toBe(false);
  });

  // ---------------------------------------------------------------- canAttachMedia / canAddPoll

  it('canAttachMedia is true when no poll is open', () => {
    const f = setUp();
    internals(f).pollOpen.set(false);
    expect(internals(f).canAttachMedia()).toBe(true);
  });

  it('canAttachMedia is false when poll is open', () => {
    const f = setUp();
    internals(f).pollOpen.set(true);
    expect(internals(f).canAttachMedia()).toBe(false);
  });

  it('canAddPoll is true when no media is attached', () => {
    const f = setUp();
    expect(internals(f).canAddPoll()).toBe(true);
  });

  it('canAddPoll is false when media is attached', () => {
    const f = setUp();
    internals(f).media.set([{ media: { id: '1' }, description: '' }]);
    expect(internals(f).canAddPoll()).toBe(false);
  });

  // ---------------------------------------------------------------- toggleCw

  it('toggleCw opens the CW field', () => {
    const f = setUp();
    expect(internals(f).cwOpen()).toBe(false);
    internals(f).toggleCw();
    expect(internals(f).cwOpen()).toBe(true);
  });

  it('toggleCw closes the CW field and clears the spoiler text', () => {
    const f = setUp();
    internals(f).toggleCw();
    internals(f).spoilerText.set('spoiler!');
    internals(f).toggleCw();
    expect(internals(f).cwOpen()).toBe(false);
    expect(internals(f).spoilerText()).toBe('');
  });

  // ---------------------------------------------------------------- togglePoll

  it('togglePoll opens the poll section', () => {
    const f = setUp();
    internals(f).togglePoll();
    expect(internals(f).pollOpen()).toBe(true);
  });

  it('togglePoll closes the poll and resets options', () => {
    const f = setUp();
    internals(f).togglePoll();
    internals(f).pollOptions.set(['A', 'B', 'C']);
    internals(f).pollMultiple.set(true);
    internals(f).togglePoll();
    expect(internals(f).pollOpen()).toBe(false);
    expect(internals(f).pollOptions()).toEqual(['', '']);
    expect(internals(f).pollMultiple()).toBe(false);
  });

  // ---------------------------------------------------------------- poll option management

  it('addPollOption appends an empty option', () => {
    const f = setUp();
    internals(f).addPollOption();
    expect(internals(f).pollOptions()).toEqual(['', '', '']);
  });

  it('addPollOption does nothing when 4 options exist', () => {
    const f = setUp();
    internals(f).pollOptions.set(['A', 'B', 'C', 'D']);
    internals(f).addPollOption();
    expect(internals(f).pollOptions()).toHaveLength(4);
  });

  it('removePollOption removes the option at the given index', () => {
    const f = setUp();
    internals(f).pollOptions.set(['A', 'B', 'C']);
    internals(f).removePollOption(1);
    expect(internals(f).pollOptions()).toEqual(['A', 'C']);
  });

  it('removePollOption does nothing when only 2 options remain', () => {
    const f = setUp();
    // Default starts with ['', ''].
    internals(f).removePollOption(0);
    expect(internals(f).pollOptions()).toEqual(['', '']);
  });

  it('setPollOption updates the value at the correct index', () => {
    const f = setUp();
    internals(f).setPollOption(0, 'Yes');
    internals(f).setPollOption(1, 'No');
    expect(internals(f).pollOptions()).toEqual(['Yes', 'No']);
  });

  // ---------------------------------------------------------------- media management

  it('previews processing video uploads locally before posting and releases the preview on removal', () => {
    const create = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:https://media.test/preview');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const f = setUp();
    const file = new File(['clip'], 'clip.webm', { type: 'video/webm' });
    const pending = {
      media: { id: 'processing', type: 'video', url: '', preview_url: '', description: null },
      description: '',
      file,
    };
    internals(f).media.set([pending]);
    f.detectChanges();
    expect(f.nativeElement.querySelector('app-video-player')).not.toBeNull();
    expect(create).toHaveBeenCalledOnce();
    internals(f).removeMedia(0);
    f.detectChanges();
    expect(revoke).toHaveBeenCalledWith('blob:https://media.test/preview');
    create.mockRestore();
    revoke.mockRestore();
  });

  it('setMediaDescription updates the description for the correct item', () => {
    const f = setUp();
    internals(f).media.set([
      { media: { id: '1' }, description: '' },
      { media: { id: '2' }, description: '' },
    ]);
    internals(f).setMediaDescription(0, 'A cat');
    expect(internals(f).media()[0].description).toBe('A cat');
    expect(internals(f).media()[1].description).toBe('');
  });

  it('removeMedia removes the attachment at the given index', () => {
    const f = setUp();
    internals(f).media.set([
      { media: { id: '1' }, description: '' },
      { media: { id: '2' }, description: '' },
    ]);
    internals(f).removeMedia(0);
    expect(
      internals(f)
        .media()
        .map((m) => m.media.id),
    ).toEqual(['2']);
  });

  // ---------------------------------------------------------------- submit()

  it('submit() does nothing when canSubmit is false', () => {
    const f = setUp();
    // text is empty, so canSubmit is false
    internals(f).submit();
    httpMock.expectNone('/api/v1/statuses');
  });

  it('submit() POSTs the trimmed text and emits the posted status', () => {
    const f = setUp();
    const posted: Status[] = [];
    f.componentInstance.posted.subscribe((s) => posted.push(s));

    internals(f).text.set('  Hello world  ');
    internals(f).submit();

    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.status).toBe('Hello world');

    const stub = { id: '100', content: '<p>Hello world</p>' } as Status;
    req.flush(stub);

    expect(posted).toHaveLength(1);
    expect(posted[0].id).toBe('100');
  });

  // ------------------------------------------------------- PKM publish warning

  it('warns instead of publishing when the post is tagged as a to-do', () => {
    const f = setUp();
    internals(f).text.set('answer this later #todo');
    internals(f).submit();

    // The absence of the request is the only thing that really proves it.
    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).pkmWarning()).toEqual(['todo']);
  });

  it('names every kind the post carries', () => {
    const f = setUp();
    internals(f).text.set('#note and #todo');
    internals(f).submit();

    expect(internals(f).pkmWarning()).toEqual(['todo', 'note']);
    httpMock.expectNone('/api/v1/statuses');
  });

  it('publishes when the warning is confirmed', () => {
    const f = setUp();
    internals(f).text.set('deliberately public #note');
    internals(f).submit();
    internals(f).confirmPkmAndSend();

    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' } as Status);
    expect(internals(f).pkmWarning()).toBeNull();
  });

  it('publishes nothing when the warning is dismissed', () => {
    const f = setUp();
    internals(f).text.set('not ready #todo');
    internals(f).submit();
    internals(f).dismissPkmWarning();

    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).pkmWarning()).toBeNull();
  });

  it('does not warn about an untagged post', () => {
    const f = setUp();
    internals(f).text.set('an ordinary post');
    internals(f).submit();

    expect(internals(f).pkmWarning()).toBeNull();
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' } as Status);
  });

  it('does not warn when the user turned the warning off', () => {
    TestBed.inject(ClientPrefs).warnOnPkmPublish.set(false);
    const f = setUp();
    internals(f).text.set('publishing notes on purpose #note');
    internals(f).submit();

    expect(internals(f).pkmWarning()).toBeNull();
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' } as Status);
  });

  it('respects a custom vocabulary in both directions', () => {
    TestBed.inject(ClientPrefs).setPkmVocabulary({ note: [], todo: ['aufgabe'], cal: [] });
    const f = setUp();

    // The English word is no longer a to-do...
    internals(f).text.set('#todo');
    internals(f).submit();
    expect(internals(f).pkmWarning()).toBeNull();
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' } as Status);

    // ...and the configured one is.
    internals(f).text.set('#aufgabe');
    internals(f).submit();
    expect(internals(f).pkmWarning()).toEqual(['todo']);
    httpMock.expectNone('/api/v1/statuses');
  });

  it('submit() resets the composer after a successful post', () => {
    const f = setUp();
    internals(f).text.set('Test post');
    internals(f).cwOpen.set(true);
    internals(f).spoilerText.set('cw');
    internals(f).submit();

    const req = httpMock.expectOne('/api/v1/statuses');
    req.flush({ id: '1' });

    expect(internals(f).text()).toBe('');
    expect(internals(f).cwOpen()).toBe(false);
    expect(internals(f).spoilerText()).toBe('');
    expect(internals(f).submitting()).toBe(false);
  });

  it('submit() clears the submitting flag on HTTP error', () => {
    const f = setUp();
    internals(f).text.set('Test post');
    internals(f).submit();

    httpMock.expectOne('/api/v1/statuses').flush('', { status: 500, statusText: 'Error' });

    expect(internals(f).submitting()).toBe(false);
  });

  it('submit() includes spoiler_text when the CW is open and non-empty', () => {
    const f = setUp();
    internals(f).text.set('Post text');
    internals(f).cwOpen.set(true);
    internals(f).spoilerText.set('Content warning');
    internals(f).submit();

    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.spoiler_text).toBe('Content warning');
    req.flush({ id: '1' });
  });

  it('submit() omits spoiler_text when CW is open but text is whitespace-only', () => {
    const f = setUp();
    internals(f).text.set('Post text');
    internals(f).cwOpen.set(true);
    internals(f).spoilerText.set('   ');
    internals(f).submit();

    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.spoiler_text).toBeUndefined();
    req.flush({ id: '1' });
  });

  it('submit() includes media_ids when media is attached', () => {
    const f = setUp();
    // This case exercises attachment IDs when the writer explicitly opts out of descriptions.
    TestBed.inject(ClientPrefs).setRequireAltText(false);
    internals(f).text.set('Photo post');
    internals(f).media.set([
      { media: { id: 'media-1' }, description: '' },
      { media: { id: 'media-2' }, description: '' },
    ]);
    internals(f).submit();

    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.media_ids).toEqual(['media-1', 'media-2']);
    req.flush({ id: '1' });
  });

  it('saves a chosen focus point with the description before posting', () => {
    const f = setUp();
    internals(f).text.set('Photo post');
    internals(f).media.set([
      {
        media: { id: 'media-1', type: 'image' },
        description: 'A heron',
        focus: { x: -0.4, y: 0.7 },
      },
    ] as never);
    internals(f).submit();

    const meta = httpMock.expectOne('/api/v1/media/media-1');
    expect(meta.request.body).toEqual({ description: 'A heron', focus: '-0.4,0.7' });
    meta.flush({ id: 'media-1' });
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
  });

  it('waits for every media description before creating a status', () => {
    const f = setUp();
    internals(f).text.set('Photo post');
    internals(f).media.set([
      { media: { id: 'media-1' }, description: 'First image' },
      { media: { id: 'media-2' }, description: 'Second image' },
    ]);
    internals(f).submit();

    const first = httpMock.expectOne('/api/v1/media/media-1');
    const second = httpMock.expectOne('/api/v1/media/media-2');
    httpMock.expectNone('/api/v1/statuses');

    first.flush({ id: 'media-1' });
    httpMock.expectNone('/api/v1/statuses');
    second.flush({ id: 'media-2' });

    const post = httpMock.expectOne('/api/v1/statuses');
    expect(post.request.body.media_ids).toEqual(['media-1', 'media-2']);
    post.flush({ id: '1' });
  });

  it.each(['audience', 'destination', 'text', 'attachments', 'server', 'account', 'destroy'])(
    'does not publish a changed %s after attachment metadata finishes',
    (change) => {
      linkBsky();
      const f = setUp();
      internals(f).onTargetChange('both');
      internals(f).text.set('Pending writing');
      internals(f).media.set([{ media: { id: 'media-1' }, description: 'Image' }]);
      internals(f).submit();
      const metadata = httpMock.expectOne('/api/v1/media/media-1');
      switch (change) {
        case 'audience':
          internals(f).onVisibilityChange('private');
          break;
        case 'destination':
          internals(f).onTargetChange('fedi');
          break;
        case 'text':
          internals(f).text.set('Edited writing');
          break;
        case 'attachments':
          internals(f).removeMedia(0);
          break;
        case 'server':
          TestBed.inject(Server).setBaseUrl('https://other.example');
          break;
        case 'account':
          TestBed.inject(Auth).account.set({ id: 'other' } as never);
          break;
        case 'destroy':
          f.destroy();
          break;
      }
      metadata.flush({ id: 'media-1' });
      httpMock.expectNone(CREATE_RECORD);
      httpMock.expectNone('/api/v1/statuses');
      if (change !== 'destroy') {
        expect(internals(f).submitting()).toBe(false);
        expect(internals(f).text()).not.toBe('');
        expect(internals(f).crossPostError()).toContain('Review your post');
      }
    },
  );

  it('does not add a public Bluesky leg to a private Fedi post during metadata saving', () => {
    linkBsky();
    const f = setUp();
    internals(f).text.set('Private writing');
    internals(f).onVisibilityChange('private');
    internals(f).media.set([{ media: { id: 'media-1' }, description: 'Image' }]);
    internals(f).submit();
    const metadata = httpMock.expectOne('/api/v1/media/media-1');
    internals(f).onTargetChange('both');
    internals(f).removeMedia(0);
    metadata.flush({ id: 'media-1' });
    httpMock.expectNone(CREATE_RECORD);
    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).visibility()).toBe('private');
    expect(internals(f).text()).toBe('Private writing');
  });

  it('keeps text, attachment, and description when a media description update fails', () => {
    const f = setUp();
    internals(f).text.set('A recoverable post');
    internals(f).media.set([{ media: { id: 'media-1' }, description: 'A careful description' }]);
    internals(f).submit();

    httpMock
      .expectOne('/api/v1/media/media-1')
      .flush({ error: 'metadata unavailable' }, { status: 503, statusText: 'Unavailable' });

    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).submitting()).toBe(false);
    expect(internals(f).text()).toBe('A recoverable post');
    expect(internals(f).media()).toHaveLength(1);
    expect(internals(f).media()[0].media.id).toBe('media-1');
    expect(internals(f).media()[0].description).toBe('A careful description');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('nothing was posted');

    internals(f).submit();
    httpMock.expectOne('/api/v1/media/media-1').flush({ id: 'media-1' });
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
  });

  it('waits for media descriptions before creating a scheduled status', () => {
    const f = setUp();
    internals(f).text.set('Later with alt text');
    internals(f).media.set([{ media: { id: 'media-1' }, description: 'Sunset' }]);
    internals(f).scheduleOpen.set(true);
    internals(f).scheduleAt.set(new Date(Date.now() + 10 * 60_000).toISOString().slice(0, 16));
    internals(f).submit();

    const metadata = httpMock.expectOne('/api/v1/media/media-1');
    httpMock.expectNone('/api/v1/statuses');
    metadata.flush({ id: 'media-1' });
    const post = httpMock.expectOne('/api/v1/statuses');
    expect(post.request.body.scheduled_at).toBeDefined();
    post.flush({ id: 'scheduled-1', params: {} });
  });

  it('submit() includes poll params when poll is open and valid', () => {
    const f = setUp();
    internals(f).pollOpen.set(true);
    internals(f).pollOptions.set(['Yes', 'No']);
    internals(f).pollExpiresIn.set(3600);
    internals(f).submit();

    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.poll).toEqual({
      options: ['Yes', 'No'],
      expires_in: 3600,
      multiple: false,
    });
    req.flush({ id: '1' });
  });

  // ---------------------------------------------------------------- thread boxes

  it('renders the complete thread hint with a live count and translation-owned order', () => {
    const f = setUp();
    internals(f).text.set('first');
    internals(f).thread.set(['second']);
    f.detectChanges();
    const hint = (): HTMLElement => f.nativeElement.querySelector('.thread-hint.muted');
    expect(hint().textContent?.trim()).toBe('Will post as a thread of 2.');

    const transloco = TestBed.inject(TranslocoService);
    const original = transloco.getTranslation('en');
    try {
      transloco.setTranslation({ 'compose.threadSummary': '{{count}} <b>items</b>!' }, 'en');
      internals(f).thread.set(['second', 'third']);
      f.detectChanges();
      expect(hint().textContent?.trim()).toBe('3 <b>items</b>!');
      expect(hint().querySelector('b')).toBeNull();
    } finally {
      transloco.setTranslation(original, 'en', { merge: false });
    }
  });

  it('thread boxes post as a chained self-reply thread', () => {
    const f = setUp();
    const posted: Status[] = [];
    f.componentInstance.posted.subscribe((s) => posted.push(s));

    internals(f).text.set('first post');
    internals(f).addThreadBox();
    internals(f).setThreadText(0, 'second post');
    internals(f).addThreadBox();
    internals(f).setThreadText(1, 'third post');
    internals(f).submit();

    const first = httpMock.expectOne('/api/v1/statuses');
    expect(first.request.body.status).toBe('first post');
    expect(first.request.body.in_reply_to_id).toBeUndefined();
    first.flush({ id: 'root' });

    const second = httpMock.expectOne('/api/v1/statuses');
    expect(second.request.body.status).toBe('second post');
    expect(second.request.body.in_reply_to_id).toBe('root');
    second.flush({ id: 'child' });

    const third = httpMock.expectOne('/api/v1/statuses');
    expect(third.request.body.status).toBe('third post');
    expect(third.request.body.in_reply_to_id).toBe('child');
    third.flush({ id: 'tail' });

    // The root status (not the tail) is what containers receive.
    expect(posted).toHaveLength(1);
    expect(posted[0].id).toBe('root');
    expect(internals(f).text()).toBe('');
    expect(internals(f).thread()).toEqual([]);
  });

  it('empty thread boxes are skipped when posting', () => {
    const f = setUp();
    internals(f).text.set('only real post');
    internals(f).addThreadBox();
    internals(f).submit();

    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
    httpMock.expectNone('/api/v1/statuses');
  });

  it('over-limit text blocks posting instead of auto-splitting', () => {
    const f = setUp();
    internals(f).text.set('x'.repeat(501));

    expect(internals(f).overLimit()).toBe(true);
    expect(internals(f).canSubmit()).toBe(false);
    internals(f).submit();
    httpMock.expectNone('/api/v1/statuses');
  });

  it('short text posts as a single unmarked status', () => {
    const f = setUp();
    internals(f).text.set('just a short post');
    internals(f).submit();

    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.status).toBe('just a short post');
    req.flush({ id: '1' });
    httpMock.expectNone('/api/v1/statuses');
  });

  // ---------------------------------------------------------------- undo send

  function enableUndoSend(): void {
    const prefs = TestBed.inject(ClientPrefs);
    prefs.setConfirmBeforePost(true);
    prefs.setDelayedSend(true);
  }

  it('undo-send asks for confirmation and defers the POST by 30 seconds', async () => {
    vi.useFakeTimers();
    enableUndoSend();
    const confirmSpy = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);

    const f = setUp();
    internals(f).text.set('risky post');
    await internals(f).submit();

    expect(confirmSpy).toHaveBeenCalledWith('Do you really want to post that?');
    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).countdown()).toBe(30);

    vi.advanceTimersByTime(29_000);
    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).countdown()).toBe(1);

    vi.advanceTimersByTime(1_000);
    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.status).toBe('risky post');
    req.flush({ id: '1' });
    expect(internals(f).countdown()).toBeNull();
  });

  it('uses the private-message risks in the confirmation for a private message', async () => {
    TestBed.inject(ClientPrefs).setConfirmBeforePost(true);
    const confirmSpy = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(false);
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('initialVisibility', 'direct');
    f.detectChanges();
    internals(f).text.set('@alice private plans');
    await internals(f).submit();
    await vi.waitFor(() => expect(confirmSpy).toHaveBeenCalled());
    expect(String(confirmSpy.mock.calls[0][0])).toContain(
      "aren't encrypted, so server admins can read them",
    );
    httpMock.expectNone('/api/v1/statuses');
  });

  it('declining the confirmation aborts without posting and keeps the draft', async () => {
    enableUndoSend();
    vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(false);

    const f = setUp();
    internals(f).text.set('never mind');
    await internals(f).submit();

    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).text()).toBe('never mind');
    expect(internals(f).countdown()).toBeNull();
  });

  it('cancelSend() stops the countdown and keeps the draft', async () => {
    vi.useFakeTimers();
    enableUndoSend();
    vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);

    const f = setUp();
    internals(f).text.set('second thoughts');
    await internals(f).submit();
    vi.advanceTimersByTime(10_000);
    internals(f).cancelSend();
    vi.advanceTimersByTime(60_000);

    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).text()).toBe('second thoughts');
    expect(internals(f).countdown()).toBeNull();
  });

  it('publishNow() during the countdown posts immediately', async () => {
    vi.useFakeTimers();
    enableUndoSend();
    vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);

    const f = setUp();
    internals(f).text.set('impatient post');
    await internals(f).submit();
    vi.advanceTimersByTime(5_000);
    internals(f).publishNow();

    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.status).toBe('impatient post');
    req.flush({ id: '1' });
    expect(internals(f).countdown()).toBeNull();

    // The dead timer must not fire a second post.
    vi.advanceTimersByTime(60_000);
    httpMock.expectNone('/api/v1/statuses');
  });

  it('confirm-only (no delay) posts immediately after an accepted confirmation', async () => {
    TestBed.inject(ClientPrefs).setConfirmBeforePost(true);
    const confirmSpy = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);

    const f = setUp();
    internals(f).text.set('confirmed post');
    await internals(f).submit();

    expect(confirmSpy).toHaveBeenCalled();
    expect(internals(f).countdown()).toBeNull();
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
  });

  it('cancelling the PA reminder keeps the reply draft and sends no post', async () => {
    TestBed.inject(Auth).setToken('pa-composer');
    TestBed.inject(Pseudonymity).setEnabled(true);
    const dialog = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(false);
    const f = setUp();
    internals(f).text.set('Potential personal information');
    await internals(f).submit();
    expect(dialog).toHaveBeenCalledTimes(1);
    expect(dialog.mock.calls[0][0]).toContain('Pseudonymity mode is on');
    expect(internals(f).text()).toBe('Potential personal information');
    httpMock.expectNone('/api/v1/statuses');
  });

  it('delay-only (no confirm) starts the countdown without asking', async () => {
    vi.useFakeTimers();
    TestBed.inject(ClientPrefs).setDelayedSend(true);
    const confirmSpy = vi.spyOn(AppDialogs.prototype, 'confirm');

    const f = setUp();
    internals(f).text.set('slow post');
    await internals(f).submit();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(internals(f).countdown()).toBe(30);
    vi.advanceTimersByTime(30_000);
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
  });

  it('undo-send disabled: posts immediately without confirmation', async () => {
    const confirmSpy = vi.spyOn(AppDialogs.prototype, 'confirm');
    const f = setUp();
    internals(f).text.set('normal post');
    await internals(f).submit();

    expect(confirmSpy).not.toHaveBeenCalled();
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
  });

  // -------------------------------------------------------------- post target

  const CREATE_RECORD = 'https://bsky.social/xrpc/com.atproto.repo.createRecord';

  function linkBsky(): void {
    TestBed.inject(BlueskySession).session.set({
      service: 'https://bsky.social',
      handle: 'me.bsky.social',
      did: 'did:plc:me',
      accessJwt: 'jwt',
      refreshJwt: 'refresh',
    });
  }

  it('shows the target picker for Paste and posts to Fedi by default without Bluesky', () => {
    const f = setUp();
    expect(internals(f).showTargetPicker()).toBe(true);
    expect(internals(f).target()).toBe('fedi');
    internals(f).text.set('plain post');
    internals(f).submit();
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
  });

  it('defaults to Fedi even when Bluesky is linked', () => {
    // A *connector* is a place you can also post; it does not change where the
    // composer opens. Contrast the Bluesky-primary case below, where Bluesky is
    // not a second destination but the account itself.
    linkBsky();
    const f = setUp();
    expect(internals(f).showTargetPicker()).toBe(true);
    expect(internals(f).target()).toBe('fedi');
    internals(f).text.set('fedi post');
    internals(f).submit();
    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
    httpMock.expectNone(CREATE_RECORD);
  });

  it('keeps replies Fedi-only even if a stale top-level target says Both', () => {
    linkBsky();
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent-1');
    f.detectChanges();
    internals(f).target.set('both');
    internals(f).text.set('reply stays here');
    internals(f).submit();

    httpMock.expectNone(CREATE_RECORD);
    const request = httpMock.expectOne('/api/v1/statuses');
    expect(request.request.body.in_reply_to_id).toBe('parent-1');
    request.flush({ id: 'reply-1' });
  });

  it('defaults to Bluesky when Bluesky is the account', () => {
    // Every quick post used to open aimed at Mastodon for a Bluesky-primary
    // account — the one network they actually are — so posting where they live
    // took a correction every single time.
    linkBsky();
    vi.spyOn(TestBed.inject(Auth), 'isBlueskyPrimary', 'get').mockReturnValue(true);

    expect(internals(setUp()).target()).toBe('bsky');
  });

  it('offers only Bluesky to a Bluesky-primary account without a Mastodon connector', () => {
    linkBsky();
    const auth = TestBed.inject(Auth);
    vi.spyOn(auth, 'isBlueskyPrimary', 'get').mockReturnValue(true);
    vi.spyOn(auth, 'lacksMastodonToken', 'get').mockReturnValue(true);

    const fixture = setUp();
    const values = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('.target-select option'),
    ].map((option) => option.getAttribute('value'));
    expect(internals(fixture).target()).toBe('bsky');
    expect(values).toContain('bsky');
    expect(values).not.toContain('fedi');
    expect(values).not.toContain('both');
  });

  it('falls back to Fedi when a Bluesky-primary session cannot post', () => {
    // Through `restorableTarget`, not a bare 'bsky': with stale or missing
    // Bluesky credentials the composer must not open on a target it cannot
    // submit to. No linkBsky() here, so the session is absent.
    vi.spyOn(TestBed.inject(Auth), 'isBlueskyPrimary', 'get').mockReturnValue(true);

    expect(internals(setUp()).target()).not.toBe('bsky');
  });

  /** A finished Blogger OAuth flow with a blog chosen, driven through real state. */
  function linkBlogger(name = 'My Blog'): void {
    const session = TestBed.inject(BloggerSession);
    session.adoptToken('tok', 3600);
    session.chooseBlog('123', name, 'https://my.blogspot.com/');
  }

  it('offers Mataroa and Blogger as separate, simultaneous blog targets', () => {
    TestBed.inject(MataroaSettings).connect('key', 'https://writer.mataroa.blog/');
    linkBlogger();

    const f = setUp();
    const values = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLOptionElement>(
        '.target-select option',
      ),
    ].map((option) => option.value);

    // Two different blogs, not one "Blog" that means whichever is connected.
    expect(values).toContain('blog');
    expect(values).toContain('blogger');
  });

  it('offers the draft toggle only for Blogger, which is the only target with drafts', () => {
    TestBed.inject(MataroaSettings).connect('key', 'https://writer.mataroa.blog/');
    linkBlogger();
    const f = setUp();

    internals(f).onTargetChange('blog');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.blog-draft')).toBeNull();

    internals(f).onTargetChange('blogger');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.blog-draft')).not.toBeNull();
  });

  it('clears the draft flag when leaving a blog target, so it cannot leak into a toot', () => {
    linkBlogger();
    const f = setUp();
    internals(f).onTargetChange('blogger');
    internals(f).blogDraft.set(true);

    internals(f).onTargetChange('fedi');
    expect(internals(f).blogDraft()).toBe(false);
  });

  it('names the Mataroa blog target and requires a title', () => {
    TestBed.inject(MataroaSettings).connect('key', 'https://writer.mataroa.blog/');
    const f = setUp();
    const blogOption = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLOptionElement>(
        '.target-select option',
      ),
    ].find((option) => option.value === 'blog');

    // Named per service now that Blogger is a second, simultaneous blog target
    // — a generic "Blog" would not say which one a post is going to.
    expect(blogOption?.textContent).toContain('Mataroa');
    internals(f).onTargetChange('blog');
    internals(f).text.set('## A Markdown body');
    expect(internals(f).canSubmit()).toBe(false);

    internals(f).spoilerText.set('A title');
    expect(internals(f).canSubmit()).toBe(true);
    expect(internals(f).canAttachMedia()).toBe(false);
    expect(internals(f).canAddPoll()).toBe(false);
  });

  /** A connected Hugo repo, driven through real state like the others. */
  function linkHugo(): void {
    TestBed.inject(HugoSettings).connect('github_pat_secret', {
      owner: 'mistersql',
      repo: 'my-blog',
      branch: 'main',
      contentPath: 'content/posts',
      siteUrl: 'https://mistersql.github.io/my-blog/',
    });
  }

  it('offers Hugo as a third simultaneous blog target, named for its repo', () => {
    TestBed.inject(MataroaSettings).connect('key', 'https://writer.mataroa.blog/');
    linkBlogger();
    linkHugo();
    const f = setUp();

    const options = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLOptionElement>(
        '.target-select option',
      ),
    ];
    expect(options.map((option) => option.value)).toEqual(
      expect.arrayContaining(['blog', 'blogger', 'hugo']),
    );
    // Named for the repo, so a user with three blogs can tell where a post goes.
    expect(options.find((option) => option.value === 'hugo')?.textContent).toContain(
      'mistersql/my-blog',
    );
  });

  it('applies every blog rule to Hugo without naming it anywhere', () => {
    linkHugo();
    const f = setUp();
    internals(f).onTargetChange('hugo');
    internals(f).text.set('## A Markdown body');

    // Title required, media and polls unavailable — all inherited from
    // isBlogTarget rather than restated per service.
    expect(internals(f).canSubmit()).toBe(false);
    internals(f).spoilerText.set('A title');
    expect(internals(f).canSubmit()).toBe(true);
    expect(internals(f).canAttachMedia()).toBe(false);
    expect(internals(f).canAddPoll()).toBe(false);
  });

  it('offers the draft toggle for Hugo, which has a native draft state', () => {
    linkHugo();
    const f = setUp();

    internals(f).onTargetChange('hugo');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.blog-draft')).not.toBeNull();
  });

  it('does not offer Hugo when only the repo is stored and the token has gone', () => {
    // The state an imported-settings browser is in: coordinates, no credential.
    // The repo half alone cannot publish, so offering the target would be a
    // button whose only outcome is an error.
    localStorage.setItem(
      'mockingbird_hugo_repo',
      JSON.stringify({ owner: 'mistersql', repo: 'my-blog' }),
    );
    const f = setUp();

    expect(TestBed.inject(HugoSettings).repo()).not.toBeNull();
    const values = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLOptionElement>(
        '.target-select option',
      ),
    ].map((option) => option.value);
    expect(values).not.toContain('hugo');
  });

  /** The state the connector page leaves behind when you click "Edit". */
  function parkHugoEdit(over: Partial<HugoEdit> = {}): void {
    linkHugo();
    TestBed.inject(HugoEditSession).start({
      path: 'content/posts/hello-world.md',
      sha: 'blob-1',
      format: 'toml',
      date: '2020-03-04T05:06:07Z',
      extraLines: ['weight = 5'],
      originalTitle: 'Hello World',
      ...over,
    });
  }

  it('opens on the Hugo target when an edit is parked, not on Fedi', () => {
    parkHugoEdit();
    const f = setUp();

    // The user clicked Edit on a specific file; opening on Fedi would offer to
    // post their blog post as a toot.
    expect(internals(f).target()).toBe('hugo');
  });

  it('shows an unmistakable editing banner naming the file', () => {
    parkHugoEdit();
    const f = setUp();

    const banner = (f.nativeElement as HTMLElement).querySelector('.hugo-editing');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain('Hello World');
    expect(banner?.textContent).toContain('content/posts/hello-world.md');
  });

  it('labels the button Update post rather than Publish while editing', () => {
    parkHugoEdit();
    const f = setUp();
    internals(f).spoilerText.set('Hello World');
    internals(f).text.set('Revised.');
    f.detectChanges();

    const label = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button[mbButton]'),
    ]
      .map((b) => b.textContent?.trim())
      .find((t) => t === 'Update post' || t === 'Publish');
    expect(label).toBe('Update post');
  });

  it('abandons the edit when the target moves off Hugo', () => {
    parkHugoEdit();
    const f = setUp();

    internals(f).onTargetChange('fedi');

    // A parked path and sha that outlived the target would attach to whatever
    // the user writes next.
    expect(TestBed.inject(HugoEditSession).editing()).toBe(false);
  });

  it('abandons the edit when the user cancels, leaving the file alone', () => {
    parkHugoEdit();
    const f = setUp();

    internals(f).cancelHugoEdit();

    expect(TestBed.inject(HugoEditSession).editing()).toBe(false);
    expect(internals(f).text()).toBe('');
  });

  it('shows build status after publishing, and dismisses it on demand', () => {
    linkHugo();
    const f = setUp();
    const watch = TestBed.inject(HugoDeployWatch);
    watch.watch('commit-abc');
    f.detectChanges();

    const chip = (f.nativeElement as HTMLElement).querySelector('.hugo-deploy');
    expect(chip).not.toBeNull();
    // "Published" alone was the lie: the commit landed, the build has not run.
    expect(chip?.textContent).toContain('Committed');

    watch.stop();
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.hugo-deploy')).toBeNull();
  });

  it('stops watching a build when the composer goes away', () => {
    linkHugo();
    const f = setUp();
    const watch = TestBed.inject(HugoDeployWatch);
    watch.watch('commit-abc');

    f.destroy();

    // A publish followed by navigating away must not leave a poller running.
    expect(watch.current()).toBeNull();
  });

  // ------------------------------------------------- paste visibility clamping
  //
  // Paste services only speak public/unlisted, so selecting Paste has to narrow
  // whatever the user picked. The bug these cover is that it used to be a
  // one-way trip: coming back to Fedi left the post silently downgraded to
  // unlisted, quietly overriding a deliberate choice.

  it('restores the pre-paste visibility when the target leaves paste', () => {
    const f = setUp();
    internals(f).onVisibilityChange('private');
    internals(f).onTargetChange('paste');
    expect(internals(f).visibility()).toBe('unlisted');

    internals(f).onTargetChange('fedi');
    expect(internals(f).visibility()).toBe('private');
  });

  it('restores what the user chose before ANY paste clamp, across providers', () => {
    const f = setUp();
    internals(f).onVisibilityChange('direct');
    internals(f).onTargetChange('paste');
    internals(f).onPasteProviderChange('rentry');
    internals(f).onPasteProviderChange('tinyurl');

    internals(f).onTargetChange('fedi');
    expect(internals(f).visibility()).toBe('direct');
  });

  it('a hand-picked visibility on paste outranks the stashed one', () => {
    const f = setUp();
    internals(f).onVisibilityChange('private');
    internals(f).onTargetChange('paste');
    // The user deliberately chooses public while on Paste.
    internals(f).onVisibilityChange('public');

    internals(f).onTargetChange('fedi');
    expect(internals(f).visibility()).toBe('public');
  });

  it('falls back to the account posting default when nothing was stashed', () => {
    TestBed.inject(ClientPrefs).setDefaultVisibility('private');
    const f = setUp();
    // Straight to paste from the default public — a clamp happens, but then the
    // user picks by hand, dropping the stash.
    internals(f).onTargetChange('paste');
    internals(f).onVisibilityChange('unlisted');

    internals(f).onTargetChange('fedi');
    expect(internals(f).visibility()).toBe('private');
  });

  it('a composer that never touches paste keeps its visibility', () => {
    const f = setUp();
    internals(f).onVisibilityChange('private');
    internals(f).onTargetChange('bsky');
    internals(f).onTargetChange('fedi');
    expect(internals(f).visibility()).toBe('private');
  });

  it('opens on the account posting default rather than assuming public', () => {
    TestBed.inject(ClientPrefs).setDefaultVisibility('unlisted');
    const f = setUp();
    expect(internals(f).visibility()).toBe('unlisted');
  });

  it('can publish an unlisted Rentry page and stores its edit code locally', () => {
    const f = setUp();
    internals(f).target.set('paste');
    internals(f).onPasteProviderChange('rentry');
    internals(f).text.set('A durable browser draft');
    internals(f).cwOpen.set(true);
    internals(f).spoilerText.set('Draft title');

    internals(f).submit();

    const request = httpMock.expectOne('https://rentry.co/api/new');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.get('text')).toBe('# Draft title\n\nA durable browser draft');
    request.flush({
      status: '200',
      url: 'https://rentry.co/browser-draft',
      edit_code: 'rentry-secret',
    });

    const stored = JSON.parse(localStorage.getItem('mockingbird_pastes') ?? '[]');
    expect(stored[0].providerId).toBe('rentry');
    expect(stored[0].editKey).toBeUndefined();
    expect(Object.values(storedEditKeys())).toContain('rentry-secret');
    expect(stored[0].expiry).toBe('never');
    expect(stored[0].visibility).toBe('unlisted');
  });

  it('keeps the user-picked paste provider when the seed effect re-runs (stale autosave)', () => {
    // Reproduces the bug where selecting Rentry still posted to the previously
    // autosaved TinyURL: the seed effect re-ran, reloaded the old autosave,
    // and clobbered the live pick. Seed a stale tinyurl autosave first.
    TestBed.inject(Drafts).autosave('new', {
      segments: ['stale draft body'],
      spoilerText: '',
      sensitive: false,
      visibility: 'unlisted',
      poll: null,
      target: 'paste',
      pasteProviderId: 'tinyurl',
      pasteLanguage: 'plaintext',
      pasteExpiry: '1w',
    });

    const f = setUp();
    // The stale autosave seeded tinyurl…
    expect(internals(f).pasteProviderId()).toBe('tinyurl');

    // …the user now picks Rentry…
    internals(f).target.set('paste');
    internals(f).onPasteProviderChange('rentry');
    internals(f).text.set('A durable browser draft');

    // …and something re-triggers the seed effect (a tracked input changes).
    f.componentRef.setInput('initialText', 'nudged');
    f.detectChanges();

    // The pick must survive — not revert to the stale tinyurl.
    expect(internals(f).pasteProviderId()).toBe('rentry');

    internals(f).submit();
    const request = httpMock.expectOne('https://rentry.co/api/new');
    request.flush({ status: '200', url: 'https://rentry.co/ok', edit_code: 'k' });
    expect(JSON.parse(localStorage.getItem('mockingbird_pastes') ?? '[]')[0].providerId).toBe(
      'rentry',
    );
  });

  it('replacing with a translation relabels the post language', () => {
    const f = setUp();
    internals(f).text.set('Hello everyone');
    internals(f).postLanguage.set('en');

    f.componentInstance.useTranslation({ text: 'Saluton al ĉiuj', mode: 'replace', code: 'eo' });

    expect(internals(f).text()).toBe('Saluton al ĉiuj');
    // A post rewritten into Esperanto that still declares en is exactly the
    // mislabelling the feed filter is built to catch.
    expect(internals(f).postLanguage()).toBe('eo');
  });

  it('appending keeps both versions and leaves the language alone', () => {
    const f = setUp();
    internals(f).text.set('Hello everyone');
    internals(f).postLanguage.set('en');

    f.componentInstance.useTranslation({ text: 'Saluton al ĉiuj', mode: 'append', code: 'eo' });

    expect(internals(f).text()).toBe('Hello everyone\n\nSaluton al ĉiuj');
    // A bilingual post has no single language, so guessing one would be worse
    // than leaving the user's choice.
    expect(internals(f).postLanguage()).toBe('en');
  });

  it('Anonymous defaults to Paste and cannot reach the Mastodon-backed destinations', () => {
    TestBed.inject(Auth).enterAnonymous('https://mastodon.social');
    const f = setUp();

    expect(internals(f).target()).toBe('paste');
    const options = [...(f.nativeElement as HTMLElement).querySelectorAll('.target-select option')];
    // Fedi needs a token; with no Bluesky link there is nothing else to offer.
    expect(options.some((option) => option.getAttribute('value') === 'fedi')).toBe(false);
    expect(options.some((option) => option.getAttribute('value') === 'bsky')).toBe(false);
    expect(options.some((option) => option.getAttribute('value') === 'paste')).toBe(true);
  });

  it('Anonymous can post to a linked Bluesky, but not to Fedi or Both', () => {
    // Bluesky carries its own credential, so it works without a Mastodon
    // account — the point of the connector for Bluesky-first readers. "Both"
    // still includes a Fedi post, so it stays out.
    TestBed.inject(Auth).enterAnonymous('https://mastodon.social');
    linkBsky();
    const f = setUp();

    const values = [...(f.nativeElement as HTMLElement).querySelectorAll('.target-select option')]
      .map((option) => option.getAttribute('value'))
      .filter((value): value is string => value !== null);
    expect(values).toContain('bsky');
    expect(values).not.toContain('fedi');
    expect(values).not.toContain('both');
  });

  it('target=bsky posts a record to Bluesky only and emits a local status', () => {
    linkBsky();
    const f = setUp();
    const posted: Status[] = [];
    f.componentInstance.posted.subscribe((s: Status) => posted.push(s));

    internals(f).target.set('bsky');
    internals(f).text.set('hello butterfly');
    internals(f).submit();

    httpMock.expectNone('/api/v1/statuses');
    const req = httpMock.expectOne(CREATE_RECORD);
    expect(req.request.body.collection).toBe('app.bsky.feed.post');
    expect(req.request.body.record.text).toBe('hello butterfly');
    req.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/xyz', cid: 'cid1' });

    expect(posted).toHaveLength(1);
    expect(posted[0].provider).toBe('bluesky');
    expect(posted[0].id).toBe('bsky:at://did:plc:me/app.bsky.feed.post/xyz');
    expect(internals(f).text()).toBe('');
  });

  it('target=both posts to Fedi and Bluesky, emitting the Fedi status', () => {
    linkBsky();
    const f = setUp();
    const posted: Status[] = [];
    f.componentInstance.posted.subscribe((s: Status) => posted.push(s));

    internals(f).target.set('both');
    internals(f).text.set('everywhere at once');
    internals(f).submit();

    const bsky = httpMock.expectOne(CREATE_RECORD);
    bsky.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/abc', cid: 'cid2' });
    const fedi = httpMock.expectOne('/api/v1/statuses');
    expect(fedi.request.body.status).toBe('everywhere at once');
    fedi.flush({ id: 'm1' });

    expect(posted).toHaveLength(1);
    expect(posted[0].id).toBe('m1');
  });

  it('requires public visibility for Bluesky and Both without widening a private draft', () => {
    linkBsky();
    const f = setUp();
    internals(f).text.set('restricted writing');
    for (const target of ['bsky', 'both'] as const) {
      for (const visibility of ['private', 'direct', 'unlisted']) {
        internals(f).onVisibilityChange(visibility);
        internals(f).onTargetChange(target);
        f.detectChanges();
        expect(internals(f).visibility()).toBe(visibility);
        expect(internals(f).canSubmit()).toBe(false);
        expect((f.nativeElement as HTMLElement).textContent).toContain('Bluesky posts are public');
        internals(f).submit();
        httpMock.expectNone(CREATE_RECORD);
        httpMock.expectNone('/api/v1/statuses');
      }
    }
    internals(f).onVisibilityChange('public');
    expect(internals(f).canSubmit()).toBe(true);
    internals(f).onTargetChange('fedi');
    internals(f).onVisibilityChange('private');
    expect(internals(f).canSubmit()).toBe(true);
  });

  it('rechecks the Bluesky audience when an undo-send countdown finishes', () => {
    vi.useFakeTimers();
    linkBsky();
    TestBed.inject(ClientPrefs).setDelayedSend(true);
    const f = setUp();
    internals(f).onTargetChange('both');
    internals(f).text.set('pending post');
    internals(f).submit();
    expect(internals(f).countdown()).toBe(30);
    internals(f).onVisibilityChange('private');
    vi.advanceTimersByTime(30_000);
    httpMock.expectNone(CREATE_RECORD);
    httpMock.expectNone('/api/v1/statuses');
    expect(internals(f).text()).toBe('pending post');
  });

  it('a failed Bluesky leg on "both" retains the Fedi result for a Bluesky-only retry', () => {
    linkBsky();
    const f = setUp();
    const posted: Status[] = [];
    f.componentInstance.posted.subscribe((s: Status) => posted.push(s));

    internals(f).target.set('both');
    internals(f).text.set('half delivered');
    internals(f).submit();

    const failedBsky = httpMock.expectOne(CREATE_RECORD);
    const bskyRkey = failedBsky.request.body.rkey;
    failedBsky.flush({ error: 'boom' }, { status: 500, statusText: 'ISE' });
    httpMock.expectOne('/api/v1/statuses').flush({ id: 'm2' });

    expect(posted).toEqual([]);
    expect(internals(f).text()).toBe('half delivered');
    expect(internals(f).crossPostError()).toContain('Bluesky');

    internals(f).submit();
    httpMock.expectNone('/api/v1/statuses');
    const retriedBsky = httpMock.expectOne(CREATE_RECORD);
    expect(retriedBsky.request.body.rkey).toBe(bskyRkey);
    retriedBsky.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/retry', cid: 'cid-retry' });

    expect(posted.map((s) => s.id)).toEqual(['m2']);
    expect(internals(f).text()).toBe('');
  });

  it('hands a post to the Outbox when the device is offline, keeping its key', () => {
    TestBed.inject(Auth).setToken('outbox-composer');
    const f = setUp();
    internals(f).text.set('written on the bus');
    internals(f).submit();
    const lost = httpMock.expectOne('/api/v1/statuses');
    const key = lost.request.headers.get('Idempotency-Key');
    TestBed.inject(ConnectionMeter).hints.set({ online: false });
    lost.flush(null, { status: 0, statusText: 'Unknown Error' });

    const [queued] = readOutbox();
    expect(queued.parts).toEqual(['written on the bus']);
    expect(`${queued.id}:fedi:0`).toBe(key);
    expect(internals(f).text()).toBe('');
  });

  it('reuses a Mastodon key after a committed write loses its response, but not after an edit', () => {
    const f = setUp();
    internals(f).text.set('send exactly once');
    internals(f).submit();

    const lost = httpMock.expectOne('/api/v1/statuses');
    const firstKey = lost.request.headers.get('Idempotency-Key');
    expect(firstKey).toBeTruthy();
    lost.flush(null, { status: 0, statusText: 'Unknown Error' });

    internals(f).submit();
    const retry = httpMock.expectOne('/api/v1/statuses');
    expect(retry.request.headers.get('Idempotency-Key')).toBe(firstKey);
    retry.flush(null, { status: 0, statusText: 'Unknown Error' });

    internals(f).text.set('edited before retry');
    internals(f).submit();
    const edited = httpMock.expectOne('/api/v1/statuses');
    expect(edited.request.headers.get('Idempotency-Key')).not.toBe(firstKey);
    edited.flush({ id: 'edited-1' });
  });

  it('resumes a Fedi thread at the failed segment with its original key and parent', () => {
    const f = setUp();
    internals(f).text.set('one');
    internals(f).addThreadBox();
    internals(f).setThreadText(0, 'two');
    internals(f).addThreadBox();
    internals(f).setThreadText(1, 'three');
    internals(f).submit();

    const root = httpMock.expectOne('/api/v1/statuses');
    const rootKey = root.request.headers.get('Idempotency-Key');
    root.flush({ id: 'm1' });
    const halfway = httpMock.expectOne('/api/v1/statuses');
    const halfwayKey = halfway.request.headers.get('Idempotency-Key');
    expect(halfwayKey).not.toBe(rootKey);
    halfway.flush({ error: 'temporary' }, { status: 503, statusText: 'Unavailable' });

    expect(internals(f).postError()?.message).toContain('retry will skip');
    internals(f).submit();
    const resumed = httpMock.expectOne('/api/v1/statuses');
    expect(resumed.request.body).toMatchObject({ status: 'two', in_reply_to_id: 'm1' });
    expect(resumed.request.headers.get('Idempotency-Key')).toBe(halfwayKey);
    resumed.flush({ id: 'm2' });
    const tail = httpMock.expectOne('/api/v1/statuses');
    expect(tail.request.body).toMatchObject({ status: 'three', in_reply_to_id: 'm2' });
    expect(tail.request.headers.get('Idempotency-Key')).not.toBe(halfwayKey);
    tail.flush({ id: 'm3' });
  });

  it('retains the Bluesky root when an unfinished thread segment is edited', () => {
    linkBsky();
    const f = setUp();
    const c = internals(f);
    c.target.set('bsky');
    c.text.set('one');
    c.addThreadBox();
    c.setThreadText(0, 'two');
    c.submit();
    httpMock.expectOne(CREATE_RECORD).flush({ uri: 'at://root', cid: 'root' });
    const failed = httpMock.expectOne(CREATE_RECORD);
    const key = failed.request.body.rkey;
    failed.flush({ error: 'InvalidRequest' }, { status: 400, statusText: 'Bad Request' });
    c.setThreadText(0, 'shorter two');
    c.submit();
    const resumed = httpMock.expectOne(CREATE_RECORD);
    expect(resumed.request.body.rkey).toBe(key);
    expect(resumed.request.body.record.text).toBe('shorter two');
    expect(resumed.request.body.record.reply.parent).toEqual({ uri: 'at://root', cid: 'root' });
    resumed.flush({ uri: 'at://second', cid: 'second' });
  });

  it('skips a completed Bluesky leg when Fedi fails, regardless of response ordering', () => {
    linkBsky();
    const f = setUp();
    const posted: Status[] = [];
    f.componentInstance.posted.subscribe((status: Status) => posted.push(status));
    internals(f).target.set('both');
    internals(f).text.set('bsky landed first');
    internals(f).submit();

    httpMock
      .expectOne(CREATE_RECORD)
      .flush({ uri: 'at://did:plc:me/app.bsky.feed.post/first', cid: 'b1' });
    httpMock
      .expectOne('/api/v1/statuses')
      .flush({ error: 'temporary' }, { status: 503, statusText: 'Unavailable' });
    expect(posted).toEqual([]);
    expect(internals(f).postError()?.message).toContain('Bluesky copy was already published');

    internals(f).submit();
    httpMock.expectNone(CREATE_RECORD);
    httpMock.expectOne('/api/v1/statuses').flush({ id: 'm-after-bsky' });
    expect(posted.map((status) => status.id)).toEqual(['m-after-bsky']);
  });

  it('waits for Mastodon media descriptions before starting either "both" destination', () => {
    linkBsky();
    const f = setUp();
    internals(f).target.set('both');
    internals(f).text.set('described everywhere');
    internals(f).media.set([{ media: { id: 'media-1' }, description: 'A fox crossing the snow' }]);
    internals(f).submit();

    const metadata = httpMock.expectOne('/api/v1/media/media-1');
    httpMock.expectNone(CREATE_RECORD);
    httpMock.expectNone('/api/v1/statuses');

    metadata.flush({}, { status: 503, statusText: 'Unavailable' });
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('nothing was posted');
    expect(internals(f).text()).toBe('described everywhere');
    httpMock.expectNone(CREATE_RECORD);
    httpMock.expectNone('/api/v1/statuses');

    internals(f).submit();
    const retry = httpMock.expectOne('/api/v1/media/media-1');
    expect(retry.request.body).toEqual({ description: 'A fox crossing the snow' });
    httpMock.expectNone(CREATE_RECORD);
    httpMock.expectNone('/api/v1/statuses');
    retry.flush({ id: 'media-1' });
    httpMock
      .expectOne(CREATE_RECORD)
      .flush({ uri: 'at://did:plc:me/app.bsky.feed.post/abc', cid: 'cid1' });
    const mastodon = httpMock.expectOne('/api/v1/statuses');
    expect(mastodon.request.body.media_ids).toEqual(['media-1']);
    mastodon.flush({ id: 'm1' });
    expect(internals(f).text()).toBe('');
  });

  it('blocks submit when a Bluesky-bound post exceeds 300 graphemes', () => {
    linkBsky();
    const f = setUp();
    internals(f).target.set('both');
    internals(f).text.set('x'.repeat(301));
    expect(internals(f).canSubmit()).toBe(false);
    internals(f).target.set('fedi');
    expect(internals(f).canSubmit()).toBe(true);
  });

  it('uses the Mastodon server limit for the counter, threads and cross-posting', async () => {
    const auth = TestBed.inject(Auth);
    auth.setToken('server-limit-token');
    auth.setAccount({ id: 'me', username: 'me', acct: 'me' } as never);
    linkBsky();
    const f = setUp();
    (f.nativeElement as HTMLElement).querySelector('textarea')?.focus();
    httpMock.expectOne('/api/v2/instance').flush({
      configuration: { statuses: { max_characters: 200 } },
    });
    await vi.waitFor(() => expect(internals(f).effectiveMax()).toBe(200));
    internals(f).text.set('x'.repeat(201));
    expect(internals(f).canSubmit()).toBe(false);
    internals(f).text.set('short');
    internals(f).addThreadBox();
    internals(f).setThreadText(0, 'x'.repeat(201));
    expect(internals(f).overLimit()).toBe(true);
    internals(f).thread.set([]);
    internals(f).target.set('both');
    expect(internals(f).effectiveMax()).toBe(200);
    internals(f).text.set('x'.repeat(201));
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.seg-count')?.textContent).toContain(
      'Mastodon 201/200',
    );
    expect(internals(f).canSubmit()).toBe(false);
  });

  it('allows a longer Mastodon limit while keeping Bluesky at 300', async () => {
    const auth = TestBed.inject(Auth);
    auth.setToken('long-server-token');
    auth.setAccount({ id: 'me', username: 'me', acct: 'me' } as never);
    linkBsky();
    const f = setUp();
    (f.nativeElement as HTMLElement).querySelector('textarea')?.focus();
    httpMock.expectOne('/api/v2/instance').flush({
      configuration: { statuses: { max_characters: 800 } },
    });
    await vi.waitFor(() => expect(internals(f).effectiveMax()).toBe(800));
    internals(f).text.set('x'.repeat(600));
    expect(internals(f).effectiveMax()).toBe(800);
    expect(internals(f).canSubmit()).toBe(true);
    internals(f).target.set('both');
    expect(internals(f).effectiveMax()).toBe(300);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.seg-count')?.textContent).toContain(
      'Bluesky 600/300',
    );
    expect(internals(f).canSubmit()).toBe(false);
  });

  it('measures thread boxes against the Bluesky limit, not the Fedi one', () => {
    // 400 characters is fine on Fedi and over on Bluesky. The composer used to
    // measure every box against 500 whatever the target, so this was invisible
    // until the network refused it.
    linkBsky();
    const f = setUp();
    internals(f).target.set('bsky');
    internals(f).text.set('root post');
    internals(f).addThreadBox();
    internals(f).setThreadText(0, 'x'.repeat(400));
    expect(internals(f).overLimit()).toBe(true);

    internals(f).target.set('fedi');
    expect(internals(f).overLimit()).toBe(false);
  });

  it('posts a Bluesky thread as a chain of replies', () => {
    linkBsky();
    const f = setUp();
    internals(f).target.set('bsky');
    internals(f).text.set('first');
    internals(f).addThreadBox();
    internals(f).setThreadText(0, 'second');

    // The whole point: a filled second box no longer kills the button.
    expect(internals(f).canSubmit()).toBe(true);
    internals(f).submit();

    const root = httpMock.expectOne(CREATE_RECORD);
    expect(root.request.body.record.text).toBe('first');
    expect(root.request.body.record.reply).toBeUndefined();
    root.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/one', cid: 'cid1' });

    const reply = httpMock.expectOne(CREATE_RECORD);
    expect(reply.request.body.record.text).toBe('second');
    // Bluesky wants both refs; for a two-post thread the root *is* the parent.
    expect(reply.request.body.record.reply).toEqual({
      root: { uri: 'at://did:plc:me/app.bsky.feed.post/one', cid: 'cid1' },
      parent: { uri: 'at://did:plc:me/app.bsky.feed.post/one', cid: 'cid1' },
    });
    reply.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/two', cid: 'cid2' });
  });

  it('a thread that fails midway says how much of it went out', () => {
    linkBsky();
    const f = setUp();
    internals(f).target.set('bsky');
    internals(f).text.set('first');
    internals(f).addThreadBox();
    internals(f).setThreadText(0, 'second');
    internals(f).submit();

    const root = httpMock.expectOne(CREATE_RECORD);
    const rootRkey = root.request.body.rkey;
    root.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/one', cid: 'cid1' });
    const failedReply = httpMock.expectOne(CREATE_RECORD);
    const replyRkey = failedReply.request.body.rkey;
    expect(replyRkey).not.toBe(rootRkey);
    failedReply.flush('nope', { status: 500, statusText: 'Server Error' });

    // Re-sending would duplicate the post that landed, so the message has to
    // say what happened rather than offering a plain retry.
    expect(internals(f).crossPostError()).toContain('first post');

    internals(f).submit();
    const resumed = httpMock.expectOne(CREATE_RECORD);
    expect(resumed.request.body.rkey).toBe(replyRkey);
    expect(resumed.request.body.record.reply).toEqual({
      root: { uri: 'at://did:plc:me/app.bsky.feed.post/one', cid: 'cid1' },
      parent: { uri: 'at://did:plc:me/app.bsky.feed.post/one', cid: 'cid1' },
    });
    resumed.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/two', cid: 'cid2' });
  });

  /**
   * Images to Bluesky.
   *
   * This used to be "blocks a bsky-only post that has media attached", which
   * described the bug rather than a rule: `canAttachMedia` never consulted the
   * target, so the 📎 was live and a file could be picked — and then `canSubmit`
   * returned false and the post button silently went dead. The only explanation
   * was a muted hint elsewhere on screen. The reader's report was "I can't
   * attach an image", and they were right.
   */
  it('allows a bsky-only post with an image attached', () => {
    linkBsky();
    const f = setUp();
    internals(f).target.set('bsky');
    internals(f).text.set('with a picture');
    internals(f).media.set([
      {
        media: { id: 'm1' },
        description: 'A photo attached to the post',
        file: new File([''], 'a.png', { type: 'image/png' }),
      },
    ]);

    expect(internals(f).canSubmit()).toBe(true);
  });

  describe('posting images to Bluesky', () => {
    const UPLOAD_BLOB = 'https://bsky.social/xrpc/com.atproto.repo.uploadBlob';

    /** A blob ref shaped the way uploadBlob really answers. */
    const blobRef = (link: string) => ({
      blob: { $type: 'blob', ref: { $link: link }, mimeType: 'image/jpeg', size: 1000 },
    });

    beforeEach(() => {
      // The downscaler is covered on its own in bluesky-image.spec.ts; here it
      // is stubbed so these tests are about the posting flow.
      vi.stubGlobal('createImageBitmap', () =>
        Promise.resolve({ width: 800, height: 600, close: vi.fn() }),
      );
    });

    afterEach(() => vi.unstubAllGlobals());

    /** The composer's Bluesky metadata controls, which ComposeInternals does not list. */
    function meta(f: ComponentFixture<Compose>) {
      return f.componentInstance as unknown as {
        sensitive: WritableSignal<boolean>;
        bskyLabel: WritableSignal<string | null>;
        bskyLabelOffered: Signal<boolean>;
      };
    }

    it('writes reply and quote limits beside a new thread once it is posted', async () => {
      linkBsky();
      const write = vi.fn().mockResolvedValue(undefined);
      Object.assign(TestBed.inject(BlueskyPostControls), { write });
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('Just for my followers to answer');
      const controls = f.componentInstance as unknown as {
        bskyControlsOffered: Signal<boolean>;
        bskyPostControls: WritableSignal<unknown>;
      };
      expect(controls.bskyControlsOffered()).toBe(true);
      controls.bskyPostControls.set({ replies: ['follower'], quotes: false });

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      httpMock
        .expectOne(CREATE_RECORD)
        .flush({ uri: 'at://did:plc:me/app.bsky.feed.post/t', cid: 't-cid' });
      await new Promise((r) => setTimeout(r, 0));

      expect(write).toHaveBeenCalledWith('at://did:plc:me/app.bsky.feed.post/t', {
        replies: ['follower'],
        quotes: false,
      });
    });

    it('does not offer thread limits on a reply, which Bluesky only allows on a first post', () => {
      linkBsky();
      const f = setUp();
      f.componentRef.setInput('initialTarget', 'bsky');
      f.componentRef.setInput('blueskyReplyTo', {
        uri: 'at://did:plc:peer/app.bsky.feed.post/p',
        cid: 'p',
        replyRoot: { uri: 'at://did:plc:peer/app.bsky.feed.post/p', cid: 'p' },
        likeUri: null,
        repostUri: null,
        replyParentUri: null,
        externalUri: null,
      });
      f.detectChanges();

      expect(
        (
          f.componentInstance as unknown as { bskyControlsOffered: Signal<boolean> }
        ).bskyControlsOffered(),
      ).toBe(false);
    });

    it('sends the post language as Bluesky langs', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).onLanguageChange('de');
      internals(f).text.set('Guten Morgen, wie geht es dir heute? Das Wetter ist schön.');

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));

      const post = httpMock.expectOne(CREATE_RECORD);
      expect(post.request.body.record.langs).toEqual(['de']);
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/l', cid: 'l-cid' });
    });

    it('offers a Bluesky label for sensitive media and sends the one picked', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('Careful');
      attach(f);
      expect(meta(f).bskyLabelOffered()).toBe(false);

      meta(f).sensitive.set(true);
      f.detectChanges();
      expect(meta(f).bskyLabelOffered()).toBe(true);
      expect((f.nativeElement as HTMLElement).textContent).toContain('Pick a Bluesky label too');
      meta(f).bskyLabel.set('graphic-media');

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      httpMock.expectOne(UPLOAD_BLOB).flush(blobRef('labelled'));
      await new Promise((r) => setTimeout(r, 0));

      const post = httpMock.expectOne(CREATE_RECORD);
      expect(post.request.body.record.labels).toEqual({
        $type: 'com.atproto.label.defs#selfLabels',
        values: [{ val: 'graphic-media' }],
      });
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/s', cid: 's-cid' });
    });

    it('attaches a link card to a link-only post, and posts without one when it fails', async () => {
      linkBsky();
      const card = {
        $type: 'app.bsky.embed.external' as const,
        external: { uri: 'https://example.com/post', title: 'A post', description: 'About it' },
      };
      const build = vi.fn().mockResolvedValueOnce(card).mockResolvedValueOnce(null);
      Object.assign(TestBed.inject(BlueskyLinkCard), { build });

      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('Worth a read: https://example.com/post.');
      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));

      expect(build).toHaveBeenCalledWith('https://example.com/post', expect.any(Boolean));
      const withCard = httpMock.expectOne(CREATE_RECORD);
      expect(withCard.request.body.record.embed).toEqual(card);
      withCard.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/c', cid: 'c-cid' });
      await new Promise((r) => setTimeout(r, 0));

      internals(f).text.set('Another: https://example.com/down');
      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      const without = httpMock.expectOne(CREATE_RECORD);
      expect(without.request.body.record.embed).toBeUndefined();
      without.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/d', cid: 'd-cid' });
    });

    function attach(f: ComponentFixture<Compose>, name = 'a.jpg', description = 'A photo'): void {
      internals(f).media.update((list) => [
        ...list,
        {
          media: { id: `local:${name}` },
          description,
          // Small enough that prepareImageForBluesky passes it straight through.
          file: new File(['x'], name, { type: 'image/jpeg' }),
        },
      ]);
    }

    it('pastes an image into a Bluesky reply and retains the parent and thread root', async () => {
      linkBsky();
      const f = setUp();
      const ref = {
        uri: 'at://did:plc:peer/app.bsky.feed.post/parent',
        cid: 'parent-cid',
        replyRoot: { uri: 'at://did:plc:peer/app.bsky.feed.post/root', cid: 'root-cid' },
        likeUri: null,
        repostUri: null,
        replyParentUri: null,
        externalUri: null,
      };
      f.componentRef.setInput('initialTarget', 'bsky');
      f.componentRef.setInput('initialVisibility', 'public');
      f.componentRef.setInput('blueskyReplyTo', ref);
      f.detectChanges();
      internals(f).text.set('A screenshot');
      const preventDefault = vi.fn();
      f.componentInstance.onPaste({
        clipboardData: {
          files: [],
          items: [
            {
              kind: 'file',
              getAsFile: () => new File(['image'], 'clip.jpg', { type: 'image/jpeg' }),
            },
          ],
        },
        preventDefault,
      } as unknown as ClipboardEvent);
      expect(preventDefault).toHaveBeenCalledOnce();
      expect(internals(f).media()).toHaveLength(1);
      f.componentInstance.setMediaDescription(0, 'A screenshot');
      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      httpMock.expectOne(UPLOAD_BLOB).flush(blobRef('reply-image'));
      await new Promise((r) => setTimeout(r, 0));
      const post = httpMock.expectOne(CREATE_RECORD);
      expect(post.request.body.record.reply).toEqual({
        root: ref.replyRoot,
        parent: { uri: ref.uri, cid: ref.cid },
      });
      expect(post.request.body.record.embed.images[0].image.ref.$link).toBe('reply-image');
      httpMock.expectNone('/api/v1/statuses');
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/reply', cid: 'reply-cid' });
    });

    it('posts a native Bluesky quote with an attached image', async () => {
      linkBsky();
      const f = setUp();
      const ref = {
        uri: 'at://did:plc:peer/app.bsky.feed.post/quoted',
        cid: 'quoted-cid',
        replyRoot: { uri: 'at://root', cid: 'root' },
        likeUri: null,
        repostUri: null,
        replyParentUri: null,
        externalUri: null,
      };
      f.componentRef.setInput('initialTarget', 'bsky');
      f.componentRef.setInput('initialVisibility', 'public');
      f.componentRef.setInput('blueskyQuote', ref);
      f.detectChanges();
      internals(f).text.set('My comment');
      attach(f, 'quote.jpg', 'Description');
      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      httpMock.expectOne(UPLOAD_BLOB).flush(blobRef('quote-image'));
      await new Promise((r) => setTimeout(r, 0));
      const post = httpMock.expectOne(CREATE_RECORD);
      expect(post.request.body.record.embed).toMatchObject({
        $type: 'app.bsky.embed.recordWithMedia',
        record: { $type: 'app.bsky.embed.record', record: { uri: ref.uri, cid: ref.cid } },
        media: { $type: 'app.bsky.embed.images', images: [{ alt: 'Description' }] },
      });
      expect(post.request.body.record.reply).toBeUndefined();
      httpMock.expectNone('/api/v1/statuses');
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/quote', cid: 'quote-cid' });
    });

    it('restores a saved Bluesky quote without losing its destination or quoted record', () => {
      linkBsky();
      const f = setUp();
      const ref = {
        uri: 'at://did:plc:peer/app.bsky.feed.post/saved',
        cid: 'saved-cid',
        replyRoot: { uri: 'at://root', cid: 'root' },
        likeUri: null,
        repostUri: null,
        replyParentUri: null,
        externalUri: null,
      };
      f.componentRef.setInput('initialDraft', {
        ...emptyDraftSnapshot('public'),
        id: 'saved-quote',
        updatedAt: '2026-10-16T12:00:00Z',
        segments: ['Restored comment'],
        target: 'bsky',
        blueskyQuote: ref,
      });
      f.detectChanges();
      expect(internals(f).text()).toBe('Restored comment');
      expect(internals(f).target()).toBe('bsky');
      internals(f).submit();
      const post = httpMock.expectOne(CREATE_RECORD);
      expect(post.request.body.record.embed).toEqual({
        $type: 'app.bsky.embed.record',
        record: { uri: ref.uri, cid: ref.cid },
      });
      httpMock.expectNone('/api/v1/statuses');
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/restored', cid: 'restored-cid' });
    });

    it('uploads the blob, then posts a record embedding it', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('look at this');
      attach(f);

      internals(f).submit();
      // The upload has to finish before the record exists, so let the promise
      // chain settle before the request is expected.
      await new Promise((r) => setTimeout(r, 0));

      const upload = httpMock.expectOne(UPLOAD_BLOB);
      expect(upload.request.headers.get('Content-Type')).toBe('image/jpeg');
      upload.flush(blobRef('bafy-1'));
      await new Promise((r) => setTimeout(r, 0));

      const post = httpMock.expectOne(CREATE_RECORD);
      const embed = post.request.body.record.embed;
      expect(embed.$type).toBe('app.bsky.embed.images');
      expect(embed.images).toHaveLength(1);
      expect(embed.images[0].image.ref.$link).toBe('bafy-1');
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/1', cid: 'cid1' });
    });

    it('carries the alt text through to the embed', async () => {
      // Bluesky's lexicon requires the key, and an image with no description is
      // a real accessibility loss — the composer already collects one.
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('with alt');
      attach(f, 'a.jpg', 'a tabby asleep on a keyboard');

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      httpMock.expectOne(UPLOAD_BLOB).flush(blobRef('bafy-1'));
      await new Promise((r) => setTimeout(r, 0));

      const post = httpMock.expectOne(CREATE_RECORD);
      expect(post.request.body.record.embed.images[0].alt).toBe('a tabby asleep on a keyboard');
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/1', cid: 'cid1' });
    });

    it('posts nothing when an upload fails', async () => {
      // A post that silently dropped one of the photos would leave the reader to
      // notice the omission themselves, after publishing.
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('should not post');
      attach(f);

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      httpMock.expectOne(UPLOAD_BLOB).flush('no', { status: 500, statusText: 'Server Error' });
      await new Promise((r) => setTimeout(r, 0));

      httpMock.expectNone(CREATE_RECORD);
      expect(internals(f).crossPostError()).toContain('nothing was posted');
    });

    it('attaches images to the first post of a thread only', async () => {
      // The attachments belong to the post being written; repeating them down
      // the chain would publish the same photos several times.
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('first');
      internals(f).thread.set(['second']);
      attach(f);

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));
      httpMock.expectOne(UPLOAD_BLOB).flush(blobRef('bafy-1'));
      await new Promise((r) => setTimeout(r, 0));

      const first = httpMock.expectOne(CREATE_RECORD);
      expect(first.request.body.record.embed).toBeDefined();
      first.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/1', cid: 'cid1' });

      const second = httpMock.expectOne(CREATE_RECORD);
      expect(second.request.body.record.embed).toBeUndefined();
      second.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/2', cid: 'cid2' });
    });

    it('does not upload to Mastodon for a Bluesky-only post', () => {
      // There is no Mastodon post to attach it to, so uploading there would
      // spend a call and store a file nothing will ever reference.
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      internals(f).uploadFiles([new File(['x'], 'a.jpg', { type: 'image/jpeg' })]);

      httpMock.expectNone('/api/v1/media');
      expect(internals(f).media()).toHaveLength(1);
      expect(internals(f).media()[0].file).toBeDefined();
    });

    it('leaves video out and says so, rather than failing at submit', () => {
      // Bluesky takes video now, but only on its own: picked beside a photo,
      // the video cannot ride along and is refused at the pick, with the reason.
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      internals(f).uploadFiles([
        new File(['x'], 'a.jpg', { type: 'image/jpeg' }),
        new File(['x'], 'clip.mp4', { type: 'video/mp4' }),
      ]);

      expect(
        internals(f)
          .media()
          .map((m) => m.file?.type),
      ).toEqual(['image/jpeg']);
      expect(internals(f).mediaNotice()).toContain('the video was left out');
    });

    it('leaves audio out and says so, rather than failing at submit', () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      internals(f).uploadFiles([new File(['x'], 'song.mp3', { type: 'audio/mpeg' })]);

      expect(internals(f).media()).toHaveLength(0);
      expect(internals(f).mediaNotice()).toContain('images and video only');
    });

    // Bluesky takes up to ten images since galleries (parity sprint 6); four
    // or fewer still post as the classic images embed.
    it('caps at ten images and says how many were left out', () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      internals(f).uploadFiles(
        Array.from({ length: 12 }, (_, i) => new File(['x'], `${i}.jpg`, { type: 'image/jpeg' })),
      );

      expect(internals(f).media()).toHaveLength(10);
      expect(internals(f).mediaNotice()).toContain('2 were left out');
    });
  });

  /**
   * Bluesky has taken video since 2024; only this client refused it. A video
   * goes through Bluesky's video service (see bluesky-video.spec.ts) and must
   * be the post's only media, so the composer enforces that when picking.
   */
  describe('posting video to Bluesky', () => {
    const BLOB = { $type: 'blob', ref: { $link: 'bafy-video' }, mimeType: 'video/mp4', size: 4 };
    let video: {
      metadata: ReturnType<typeof vi.fn>;
      checkLimits: ReturnType<typeof vi.fn>;
      upload: ReturnType<typeof vi.fn>;
    };

    beforeEach(() => {
      video = {
        metadata: vi.fn().mockResolvedValue({ width: 1280, height: 720, duration: 30 }),
        checkLimits: vi.fn().mockResolvedValue(undefined),
        upload: vi.fn(async (_file: File, progress?: (p: unknown) => void) => {
          progress?.({ phase: 'uploading' });
          progress?.({ phase: 'processing', percent: 50 });
          return BLOB;
        }),
      };
      // The module is already instantiated by the outer setup, so the real
      // service's methods are replaced in place.
      Object.assign(TestBed.inject(BlueskyVideo), video);
    });

    const clip = (name = 'clip.mp4') => new File(['vid'], name, { type: 'video/mp4' });
    const photo = (name = 'a.jpg') => new File(['x'], name, { type: 'image/jpeg' });

    async function pick(f: ComponentFixture<Compose>, files: File[]): Promise<void> {
      internals(f).uploadFiles(files);
      await new Promise((r) => setTimeout(r, 0));
    }

    it('accepts one video on its own and holds it locally for a Bluesky-only post', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      await pick(f, [clip()]);

      httpMock.expectNone('/api/v1/media');
      expect(internals(f).media()).toHaveLength(1);
      expect(internals(f).mediaNotice()).toBe('');
    });

    it('refuses a video beside photos, attached or picked with it', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      await pick(f, [photo(), clip()]);
      expect(
        internals(f)
          .media()
          .map((m) => m.file?.type),
      ).toEqual(['image/jpeg']);
      expect(internals(f).mediaNotice()).toContain('photos or a video, not both');

      await pick(f, [clip()]);
      expect(internals(f).media()).toHaveLength(1);
      expect(internals(f).mediaNotice()).toContain('photos or a video, not both');
    });

    it('refuses anything more once a video is attached, and a second video', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      await pick(f, [clip('one.mp4'), clip('two.mp4')]);
      expect(internals(f).media()).toHaveLength(0);
      expect(internals(f).mediaNotice()).toContain('one video per post');

      await pick(f, [clip('one.mp4')]);
      await pick(f, [photo()]);
      expect(internals(f).media()).toHaveLength(1);
      expect(internals(f).mediaNotice()).toContain('Remove the video');
    });

    it("refuses a video over Bluesky's size and length limits", async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');

      const big = clip('big.mp4');
      Object.defineProperty(big, 'size', { value: 301_000_000 });
      await pick(f, [big]);
      expect(internals(f).media()).toHaveLength(0);
      expect(internals(f).mediaNotice()).toContain('300 MB');

      video.metadata.mockResolvedValue({ width: 1280, height: 720, duration: 11 * 60 });
      await pick(f, [clip('long.mp4')]);
      expect(internals(f).media()).toHaveLength(0);
      expect(internals(f).mediaNotice()).toContain('10-minute');
    });

    it('posts the video embed with alt text and aspect ratio', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('Look at this');
      await pick(f, [clip()]);
      f.componentInstance.setMediaDescription(0, 'Waves at dusk');

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));

      expect(video.checkLimits).toHaveBeenCalled();
      expect(video.upload.mock.calls[0][0].name).toBe('clip.mp4');
      const post = httpMock.expectOne(CREATE_RECORD);
      expect(post.request.body.record.embed).toEqual({
        $type: 'app.bsky.embed.video',
        video: BLOB,
        alt: 'Waves at dusk',
        aspectRatio: { width: 1280, height: 720 },
      });
      httpMock.expectNone('/api/v1/statuses');
      post.flush({ uri: 'at://did:plc:me/app.bsky.feed.post/v', cid: 'v-cid' });
    });

    it('says why when Bluesky refuses the video, and posts nothing there', async () => {
      linkBsky();
      const f = setUp();
      internals(f).target.set('bsky');
      internals(f).text.set('Look at this');
      await pick(f, [clip()]);
      f.componentInstance.setMediaDescription(0, 'Waves at dusk');
      video.checkLimits.mockRejectedValue(
        new BlueskyVideoError('You have reached your daily video limit'),
      );

      internals(f).submit();
      await new Promise((r) => setTimeout(r, 0));

      httpMock.expectNone(CREATE_RECORD);
      expect(video.upload).not.toHaveBeenCalled();
      expect(internals(f).crossPostError()).toContain('You have reached your daily video limit');
    });
  });

  it('still blocks a bsky-only post with a poll, which the protocol has no record for', () => {
    // The one thing a Bluesky leg genuinely cannot carry. Kept as the contrast:
    // media was lumped in with this and should not have been.
    linkBsky();
    const f = setUp();
    internals(f).target.set('bsky');
    internals(f).text.set('pick one');
    internals(f).pollOpen.set(true);

    expect(internals(f).canSubmit()).toBe(false);
  });

  // --------------------------------------------------- language-mismatch banner

  /** English text that detects confidently as `en` (rich in stop-words). */
  const ENGLISH_BODY = 'the cat is on the table and the dog is here with them';

  it('raises the language-mismatch banner when picked language disagrees with text', () => {
    const f = setUp();
    internals(f).text.set(ENGLISH_BODY);
    internals(f).onLanguageChange('de'); // picked German, text is English
    internals(f).submit();
    expect(internals(f).langMismatch()).toEqual({ picked: 'de', detected: 'en' });
  });

  it('"Keep editing" dismisses the banner and does not re-raise on next submit', () => {
    const f = setUp();
    internals(f).text.set(ENGLISH_BODY);
    internals(f).onLanguageChange('de');
    internals(f).submit();
    expect(internals(f).langMismatch()).not.toBeNull();

    internals(f).dismissLangMismatch();
    expect(internals(f).langMismatch()).toBeNull();

    // The exact same mismatch must not pop straight back up: the next submit
    // proceeds to actually post (as the picked language) instead of re-warning.
    internals(f).submit();
    expect(internals(f).langMismatch()).toBeNull();
    const req = httpMock.expectOne('/api/v1/statuses');
    expect(req.request.body.language).toBe('de');
    req.flush({ id: '1' });
  });

  it('re-arms the warning after a dismissal once the picked language changes', () => {
    const f = setUp();
    internals(f).text.set(ENGLISH_BODY);
    internals(f).onLanguageChange('de');
    internals(f).submit();
    internals(f).dismissLangMismatch();

    // Pick a different (still-wrong) language: the dismissal no longer applies.
    internals(f).onLanguageChange('fr');
    internals(f).submit();
    expect(internals(f).langMismatch()).toEqual({ picked: 'fr', detected: 'en' });
  });

  // ------------------------------------------------------- reply mention seeding

  it('requires rendered Markdown before showing a preview', () => {
    const fixture = setUp();
    for (const text of [
      'plain text',
      'https://example.com/*star',
      '*unfinished',
      '#hashtag',
      '@person hello',
    ]) {
      internals(fixture).text.set(text);
      expect(internals(fixture).previewVisible(), text).toBe(false);
    }
    for (const text of ['**bold**', '*italic*', '`code`', '# Heading']) {
      internals(fixture).text.set(text);
      expect(internals(fixture).previewVisible(), text).toBe(true);
    }
  });

  it('previews user content but never the automatic reply mention alone', () => {
    const f = setUp();
    f.componentRef.setInput('inReplyToId', 's1');
    f.componentRef.setInput('replyToHandle', 'alice@dmv.community');
    f.detectChanges();
    expect(internals(f).previewVisible()).toBe(false);

    internals(f).text.update((text) => text + 'H');
    expect(internals(f).previewVisible()).toBe(false);
    internals(f).text.update((text) => text + ' **hello**');
    expect(internals(f).previewVisible()).toBe(true);
    internals(f).text.set('@alice@dmv.community ');
    expect(internals(f).previewVisible()).toBe(false);
    internals(f).text.set('');
    expect(internals(f).previewVisible()).toBe(false);
    internals(f).text.set('H');
    expect(internals(f).previewVisible()).toBe(false);
  });

  it('does not preview an initial group of reply mentions', () => {
    const f = setUp();
    f.componentRef.setInput('inReplyToId', 's1');
    f.componentRef.setInput('initialText', '@alice@dmv.community @bob@example.com ');
    f.detectChanges();
    expect(internals(f).previewVisible()).toBe(false);
    internals(f).text.update((text) => text + 'Hello');
    expect(internals(f).previewVisible()).toBe(false);
    internals(f).text.update((text) => text + ' *world*');
    expect(internals(f).previewVisible()).toBe(true);
  });

  it('seeds the parent author @handle for a reply so it notifies them', () => {
    const f = setUp();
    f.componentRef.setInput('inReplyToId', 's1');
    f.componentRef.setInput('replyToHandle', 'alice@dmv.community');
    f.detectChanges();

    expect(internals(f).text()).toBe('@alice@dmv.community ');
    expect(internals(f).showReplyMentionHint()).toBe(true);
  });

  it('drops the mention hint once the seeded @handle is removed', () => {
    const f = setUp();
    f.componentRef.setInput('inReplyToId', 's1');
    f.componentRef.setInput('replyToHandle', 'alice@dmv.community');
    f.detectChanges();
    expect(internals(f).showReplyMentionHint()).toBe(true);

    // User deletes the handle to reply silently: hint disappears.
    internals(f).text.set('just a quiet thread reply');
    expect(internals(f).showReplyMentionHint()).toBe(false);
  });

  it('does not seed your own handle when replying to yourself', () => {
    TestBed.inject(Auth).account.set({ id: '1', acct: 'me@dmv.community' } as never);
    const f = setUp();
    f.componentRef.setInput('inReplyToId', 's1');
    f.componentRef.setInput('replyToHandle', 'me@dmv.community');
    f.detectChanges();

    expect(internals(f).text()).toBe('');
    expect(internals(f).showReplyMentionHint()).toBe(false);
  });

  it('never shows the mention hint outside a reply (top-level compose)', () => {
    const f = setUp();
    internals(f).text.set('@someone hello');
    // No inReplyToId → not a reply → no hint even if text leads with a mention.
    expect(internals(f).showReplyMentionHint()).toBe(false);
  });

  it('lets an explicit initialText override the auto-seeded reply handle', () => {
    const f = setUp();
    f.componentRef.setInput('inReplyToId', 's1');
    f.componentRef.setInput('replyToHandle', 'alice@dmv.community');
    f.componentRef.setInput('initialText', '@alice@dmv.community @bob@x.social ');
    f.detectChanges();

    // The caller's multi-mention seed wins (e.g. group chat), not the single handle.
    expect(internals(f).text()).toBe('@alice@dmv.community @bob@x.social ');
    expect(internals(f).showReplyMentionHint()).toBe(true);
  });

  // ------------------------------------------------- "Edit for post" handoff
  //
  // The one destructive path in the whole drafts feature. The ordering is the
  // point: publish first, offer to delete second. Delete-then-publish is what
  // the mastodon.social folk recipe does, and it is how people lose posts.

  it('seeds from a pending handoff and offers cleanup only after publishing', () => {
    const drafts = TestBed.inject(Drafts);
    drafts.handoff(
      {
        segments: ['promoted from a private note'],
        spoilerText: '',
        sensitive: false,
        visibility: 'public',
        poll: null,
      },
      'self-99',
    );

    const f = setUp();
    expect(internals(f).text()).toBe('promoted from a private note');
    // Nothing offered yet — the post hasn't happened.
    expect(internals(f).pendingSelfCleanup()).toBeNull();

    internals(f).submit();
    httpMock.expectOne('/api/v1/statuses').flush({ id: 'new-1' });

    expect(internals(f).pendingSelfCleanup()).toBe('self-99');
  });

  it('immediately publishes a handoff already reviewed by the writing wizard', () => {
    vi.useFakeTimers();
    TestBed.inject(Drafts).handoff(
      {
        segments: ['reviewed and ready'],
        spoilerText: 'A warning',
        sensitive: true,
        visibility: 'unlisted',
        poll: null,
        postLanguage: 'eo',
        target: 'fedi',
      },
      undefined,
      { publishImmediately: true },
    );

    const f = setUp();
    vi.advanceTimersByTime(0);
    const request = httpMock.expectOne('/api/v1/statuses');
    expect(request.request.body).toMatchObject({
      status: 'reviewed and ready',
      spoiler_text: 'A warning',
      sensitive: true,
      visibility: 'unlisted',
      language: 'eo',
    });
    request.flush({ id: 'new-1' });
    expect(internals(f).text()).toBe('');
  });

  it('never offers cleanup when the publish fails', () => {
    const drafts = TestBed.inject(Drafts);
    drafts.handoff(
      {
        segments: ['this will not post'],
        spoilerText: '',
        sensitive: false,
        visibility: 'public',
        poll: null,
      },
      'self-99',
    );
    const f = setUp();

    internals(f).submit();
    httpMock.expectOne('/api/v1/statuses').error(new ProgressEvent('500'));

    // The private copy is still the only copy — it must survive.
    expect(internals(f).pendingSelfCleanup()).toBeNull();
  });

  it('deletes the private copy on confirm', () => {
    const f = setUp();
    internals(f).pendingSelfCleanup.set('self-99');

    internals(f).deleteSelfDraftCopy();

    httpMock.expectOne({ url: '/api/v1/statuses/self-99', method: 'DELETE' }).flush({});
    expect(internals(f).pendingSelfCleanup()).toBeNull();
  });

  it('reports a failed cleanup rather than pretending the copy is gone', () => {
    const f = setUp();
    internals(f).pendingSelfCleanup.set('self-99');

    internals(f).deleteSelfDraftCopy();
    httpMock
      .expectOne({ url: '/api/v1/statuses/self-99', method: 'DELETE' })
      .error(new ProgressEvent('500'));

    expect(internals(f).selfCleanupError()).toContain('still in your messages');
  });

  it('a handoff seeds exactly once and does not survive into the next composer', () => {
    const drafts = TestBed.inject(Drafts);
    drafts.handoff({
      segments: ['one shot'],
      spoilerText: '',
      sensitive: false,
      visibility: 'public',
      poll: null,
    });

    expect(internals(setUp()).text()).toBe('one shot');
    // Drained: a second composer starts empty rather than re-seeding.
    expect(drafts.takeHandoff()).toBeNull();
  });

  // -------------------------------------------------------- thoughtful posting
  //
  // The gate's whole value is that it cannot be walked around. These assert the
  // *absence* of a network call, which is the only thing that really proves it.

  it('a gated composer saves a draft instead of posting', () => {
    TestBed.inject(ClientPrefs).setThoughtfulPosting(true);
    const drafts = TestBed.inject(Drafts);
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('gateable', true);
    f.detectChanges();

    internals(f).text.set('a thought worth sitting on');
    internals(f).submit();

    // Nothing was published — httpMock.verify() in afterEach enforces it.
    expect(drafts.drafts()).toHaveLength(1);
    expect(drafts.drafts()[0].segments[0]).toBe('a thought worth sitting on');
    expect(internals(f).text()).toBe('');
  });

  it('keeps the editor and reports unsaved when an explicit draft write fails', () => {
    const f = setUp();
    internals(f).text.set('the only copy');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    internals(f).saveDraft();
    f.detectChanges();

    expect(internals(f).text()).toBe('the only copy');
    expect(internals(f).draftSaved()).toBe(false);
    expect(internals(f).draftSaveFailed()).toBe(true);
    expect(f.nativeElement.textContent).toContain("Drafts aren't being saved");
    expect(TestBed.inject(Drafts).drafts()).toEqual([]);
  });

  it('reports a failed autosave without clearing the editor', () => {
    vi.useFakeTimers();
    const f = setUp();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    internals(f).text.set('autosave must keep this');
    f.detectChanges();
    vi.advanceTimersByTime(500);
    f.detectChanges();

    expect(internals(f).text()).toBe('autosave must keep this');
    expect(internals(f).draftSaveFailed()).toBe(true);
    // A quiet status line, not an alert, and no download fallback.
    const hint = f.nativeElement.querySelector('[role="status"].thread-hint');
    expect(hint?.textContent).toContain("Drafts aren't being saved");
    expect(f.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(f.nativeElement.textContent).not.toContain('Download a copy');
  });

  it('logs a failed autosave once with the browser reason', () => {
    vi.useFakeTimers();
    const f = setUp();
    const warn = vi.spyOn(TestBed.inject(PageDiagnostics), 'warn');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    internals(f).text.set('first');
    f.detectChanges();
    vi.advanceTimersByTime(500);
    internals(f).text.set('second');
    f.detectChanges();
    vi.advanceTimersByTime(500);

    const failures = warn.mock.calls.filter(([, event]) => event === 'draft:storage-failed');
    expect(failures).toHaveLength(1);
    expect(failures[0][2]).toMatchObject({
      action: 'autosave',
      error: 'QuotaExceededError: quota',
    });
  });

  it('never writes or warns for a reply holding only the seeded @handle', () => {
    vi.useFakeTimers();
    const f = setUp();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    f.componentRef.setInput('inReplyToId', 's1');
    f.componentRef.setInput('replyToHandle', 'alice@dmv.community');
    f.detectChanges();
    vi.advanceTimersByTime(500);
    f.detectChanges();

    expect(internals(f).text()).toBe('@alice@dmv.community ');
    expect(setItem).not.toHaveBeenCalled();
    expect(internals(f).draftSaveFailed()).toBe(false);
  });

  it('an opted-in composer still posts normally while the pref is off', () => {
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('gateable', true);
    f.detectChanges();

    internals(f).text.set('ordinary post');
    internals(f).submit();

    httpMock.expectOne('/api/v1/statuses').flush({ id: '1' });
    expect(TestBed.inject(Drafts).drafts()).toHaveLength(0);
  });

  // Replies are urgent; mellowing them in a queue destroys what they're for.
  // A mount that never opts in must be untouched even with the pref on.
  it('a reply is never gated, even with thoughtful posting on', () => {
    TestBed.inject(ClientPrefs).setThoughtfulPosting(true);
    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent-1');
    f.detectChanges();

    internals(f).text.set('urgent reply');
    internals(f).submit();

    httpMock.expectOne('/api/v1/statuses').flush({ id: '2' });
    expect(TestBed.inject(Drafts).drafts()).toHaveLength(0);
  });

  it('a non-opted-in top-level composer (paste share, chat) is not gated', () => {
    TestBed.inject(ClientPrefs).setThoughtfulPosting(true);
    const f = setUp();

    internals(f).text.set('sharing a paste link');
    internals(f).submit();

    httpMock.expectOne('/api/v1/statuses').flush({ id: '3' });
    expect(TestBed.inject(Drafts).drafts()).toHaveLength(0);
  });

  it('a reply composer never swallows a top-level handoff', () => {
    const drafts = TestBed.inject(Drafts);
    drafts.handoff({
      segments: ['meant for the main box'],
      spoilerText: '',
      sensitive: false,
      visibility: 'public',
      poll: null,
    });

    const f = TestBed.createComponent(Compose);
    f.componentRef.setInput('inReplyToId', 'parent-1');
    f.detectChanges();

    expect(internals(f).text()).not.toContain('meant for the main box');
    expect(drafts.takeHandoff()).not.toBeNull();
  });
});

describe('describePostFailure', () => {
  // The bug this guards: every post-failure handler threw the error away, so a
  // server that said exactly why it refused (too long, contains a link,
  // moderated) produced a silent no-op and the user retried forever.
  it('surfaces the server-supplied reason', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: { error: "Links aren't allowed in posts.", code: 'url_not_allowed' },
    });
    expect(describePostFailure(err).message).toBe("Links aren't allowed in posts.");
  });

  it('parses a JSON body that arrived as a string', () => {
    // Angular leaves the body unparsed when the error response's content type
    // isn't JSON, which real servers get wrong often enough to matter.
    const err = new HttpErrorResponse({
      status: 422,
      error: '{"error":"Too long","code":"unprocessable"}',
    });
    expect(describePostFailure(err).message).toBe('Too long');
  });

  it('prefers error_description when a server sends both', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: { error: 'invalid_request', error_description: 'Status is over the limit.' },
    });
    expect(describePostFailure(err).message).toBe('Status is over the limit.');
  });

  it('explains an opaque CORS/network failure rather than blaming the post', () => {
    expect(describePostFailure(new HttpErrorResponse({ status: 0 })).message).toContain(
      "Couldn't reach the server",
    );
  });

  it('points a rejected token at reauthentication', () => {
    expect(describePostFailure(new HttpErrorResponse({ status: 401 })).message).toContain(
      'reauthenticate',
    );
  });

  it('falls back to the status code when the body is unusable', () => {
    const err = new HttpErrorResponse({ status: 503, error: '<html>gateway</html>' });
    expect(describePostFailure(err).message).toContain('503');
  });

  // Server-side validation evolves. A client that only understands the codes it
  // was written against gets steadily less useful as new rules appear, so every
  // unrecognized field is surfaced rather than dropped.
  it('surfaces fields it has never seen as labelled detail rows', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: {
        error: 'That word is not in the dictionary.',
        code: 'word_not_recognized',
        rejected_word: 'speedbomber21',
        suggestion: 'Describe the behaviour instead of naming the person.',
      },
    });

    const failure = describePostFailure(err);
    expect(failure.message).toBe('That word is not in the dictionary.');
    const labels = failure.details.map((d) => d.label);
    expect(labels).toContain('Rejected word');
    expect(labels).toContain('Suggestion');
    expect(failure.details.find((d) => d.label === 'Rejected word')?.value).toBe('speedbomber21');
  });

  it('renders an array value as a readable list', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: { error: 'Some words were rejected.', unknown_words: ['asdf', 'qwerty'] },
    });
    expect(describePostFailure(err).details[0].value).toBe('asdf, qwerty');
  });

  it('flattens a nested object rather than printing [object Object]', () => {
    const err = new HttpErrorResponse({
      status: 429,
      error: { error: 'Slow down.', limits: { per_minute: 5, retry_after: 30 } },
    });
    const value = describePostFailure(err).details[0].value;
    expect(value).toContain('Per minute: 5');
    expect(value).toContain('Retry after: 30');
  });

  // request_id is for a bug report, not for the person trying to post.
  it('hides plumbing fields from the user', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: { error: 'Nope.', request_id: 'abc123', field: 'status' },
    });
    const labels = describePostFailure(err).details.map((d) => d.label);
    expect(labels).not.toContain('Request id');
    expect(labels).toContain('Field');
  });

  // A body with no recognized message field still has to reach the user.
  it('still reports a body that names no known message field', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: { reason_code: 'moderation_hold', review_eta: 'about an hour' },
    });
    const failure = describePostFailure(err);
    expect(failure.message).toContain('rejected');
    expect(failure.details).toHaveLength(2);
  });
});

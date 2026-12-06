import {
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { AutoTranslateEligibility } from '../language/trend-language-filter';
import { ClientPrefs } from '../platform/storage/client-prefs';
import { Status } from '../platform/api/models';
import { AnonymousCapabilities } from '../accounts/anonymous/anonymous-capabilities';
import { serverKnowsStatus } from '../connections/provider';
import { hasTranslatableText, RouteOutcome, TranslationRouter } from './translation-router';
import { htmlToPlainText } from './ai-translate';
import { translatedBody, translatedPoll } from './translated-poll';

@Directive({
  selector: '[appExcerptTranslation]',
  exportAs: 'excerptTranslation',
  host: { '(mouseenter)': 'hovered.set(true)' },
})
export class ExcerptTranslation {
  readonly status = input.required<Status | null | undefined>({ alias: 'appExcerptTranslation' });
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly prefs = inject(ClientPrefs);
  private readonly eligibility = inject(AutoTranslateEligibility);
  private readonly router = inject(TranslationRouter);
  private readonly capabilities = inject(AnonymousCapabilities);
  protected readonly hovered = signal(false);
  private readonly result = signal<RouteOutcome | null>(null);
  readonly text = computed(() => {
    const result = this.result();
    return result?.kind === 'text'
      ? translatedBody(result.text, this.status()?.poll)
      : result?.kind === 'server'
        ? htmlToPlainText(result.translation.content)
        : '';
  });
  readonly append = computed(() => {
    const post = this.status();
    return !!post && this.eligibility.appends(post);
  });
  readonly poll = computed(() => {
    const result = this.result();
    return translatedPoll(
      this.status()?.poll ?? null,
      result?.kind === 'server' ? result.translation.poll : null,
      result?.kind === 'text' ? translatedBody(result.text, this.status()?.poll) : undefined,
    );
  });

  constructor() {
    effect((cleanup) => {
      this.result.set(null);
      const mode = this.prefs.autoTranslateMode();
      if (mode === 'off') return;
      const status = this.status();
      if (!status || !this.eligibility.shouldTranslate(status) || !hasTranslatableText(status))
        return;
      const privatePost = status.visibility === 'direct' || status.visibility === 'private';
      const localOnly = privatePost && !this.prefs.translatePrivateExternally();
      let active = true;
      let started = false;
      let observer: IntersectionObserver | undefined;
      const run = () => {
        if (!active || started) return;
        started = true;
        observer?.disconnect();
        void this.router
          .translate({
            status,
            mode: 'auto',
            serverCanTranslate:
              this.capabilities.canUseServerActions && serverKnowsStatus(status.provider),
            aiAvailable: !localOnly && this.router.aiConnected(),
            skip: localOnly
              ? ['mastodon', 'misskey', 'apertium', 'mymemory', 'openrouter']
              : privatePost
                ? ['mastodon', 'misskey']
                : undefined,
          })
          .then((result) => {
            if (active) this.result.set(result);
          })
          .catch(() => undefined);
      };
      if (mode === 'hover' && this.hovered()) untracked(run);
      if (mode === 'view' && typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) run();
          },
          { rootMargin: '0px 0px 600px 0px' },
        );
        observer.observe(this.host.nativeElement);
      }
      cleanup(() => {
        active = false;
        observer?.disconnect();
      });
    });
  }
}

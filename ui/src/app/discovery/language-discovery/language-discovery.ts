import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { accountProfilePath } from '../../accounts/account-route';
import { MbButton } from '../../design-system/button/button';
import { UiLocale } from '../../i18n/locale';
import { languageName, LANGUAGE_CODES } from '../../language/language-catalog';
import { LanguageSelect } from '../../language/language-select/language-select';
import { KnownLanguages } from '../../language/trend-language-filter';
import { AdultCollapsed, AdultFilterControl } from '../../moderation/adult-content/adult-explain';
import { AdultResults } from '../../moderation/adult-content/adult-results';
import { AuthorModeration } from '../../moderation/author-moderation';
import { Account } from '../../platform/api/models';
import { Auth } from '../../platform/session/auth';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { RUNTIME_POLICY } from '../../platform/build/runtime-policy';
import { AccountResultCard } from '../search/account-result-card';
import { discoveryLanguage } from './language-evidence';
import { LanguageDiscoveryService } from './language-discovery-service';

// i18n languageDiscovery.heading: Build your own starter kit
// i18n languageDiscovery.pitch: Find people posting in your language and choose who to follow.
// i18n languageDiscovery.language: Posting language
// i18n languageDiscovery.choose: Choose a language
// i18n languageDiscovery.find: Find people posting in {{language}}
// i18n languageDiscovery.login: Log in with Mastodon to search.
// i18n languageDiscovery.searching: Finding people…
// i18n languageDiscovery.empty: No matching accounts found in this search.
// i18n languageDiscovery.partial: Some results couldn’t be checked. Try again.
// i18n languageDiscovery.count: People shown: {{count}}
// i18n languageDiscovery.possible: Possible language match
// i18n languageDiscovery.more: Find more people
// i18n languageDiscovery.showMore: Show more
// i18n languageDiscovery.retry: Try again
// i18n languageDiscovery.actionFailed: That didn’t work. Try again.
// i18n languageDiscovery.installNative: Install Mawkingbird Native
@Component({
  selector: 'app-language-discovery',
  imports: [
    RouterLink,
    TranslocoPipe,
    MbButton,
    LanguageSelect,
    AccountResultCard,
    AdultCollapsed,
    AdultFilterControl,
  ],
  templateUrl: './language-discovery.html',
  styleUrl: './language-discovery.css',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LanguageDiscovery {
  readonly showHeading = input(true);
  protected readonly browser = inject(RUNTIME_POLICY).hostedServices;
  protected readonly discovery = inject(LanguageDiscoveryService);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly locale = inject(UiLocale);
  private readonly moderation = inject(AuthorModeration);
  private readonly known = inject(KnownLanguages);
  protected readonly language = signal('');
  protected readonly name = computed(() => languageName(this.language(), this.locale.active()));
  protected readonly signedIn = computed(
    () => this.auth.kind() === 'mastodon' && !!this.auth.token(),
  );
  protected readonly returnHere = computed(() => ({
    next: `/build-your-own-starter-kit/${this.language()}?search=1`,
  }));
  protected readonly busyAccounts = signal<ReadonlySet<string>>(new Set());
  protected readonly actionFailed = signal(false);
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());
  protected readonly limit = signal(25);
  protected readonly adult = new AdultResults(
    inject(ClientPrefs),
    () => [],
    () => this.discovery.people(),
  );
  private readonly filtered = computed(() =>
    this.adult
      .keepPeople(this.discovery.people())
      .filter((item) => !this.moderation.isMuted({ account: item.account, native: true })),
  );
  protected readonly items = computed(() => this.filtered().slice(0, this.limit()));
  protected readonly hasMoreLoaded = computed(() => this.filtered().length > this.limit());
  protected readonly accountLink = accountProfilePath;

  constructor() {
    afterNextRender(() => {
      if (
        this.route.snapshot.queryParamMap.get('search') === '1' &&
        this.signedIn() &&
        !this.discovery.searched()
      )
        this.search();
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const value = discoveryLanguage(
        params.get('language') ??
          (this.route.snapshot.data['discoveryLanguage'] || [...this.known.codes()][0] || 'en'),
      );
      this.language.set(LANGUAGE_CODES.includes(value) ? value : '');
      this.limit.set(25);
      this.discovery.select(this.language());
    });
    effect(() => {
      if (!this.signedIn()) {
        this.busyAccounts.set(new Set());
        this.actionFailed.set(false);
      }
    });
  }

  protected select(value: string): void {
    this.discovery.select(discoveryLanguage(value));
    const publicPage = !!this.route.snapshot.data['discoveryLanguage'];
    if (publicPage && value)
      void this.router.navigate(['/build-your-own-starter-kit', discoveryLanguage(value)]);
    else
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { language: value, people: 'language' },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
  }

  protected search(restart = false): void {
    if (!this.language()) return;
    this.actionFailed.set(false);
    this.discovery.search(this.language(), restart);
  }

  protected toggle(id: string): void {
    this.expanded.update((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected follow(account: Account, unfollow = false): void {
    if (this.busyAccounts().has(account.id) || !this.signedIn()) return;
    this.busyAccounts.update((current) => new Set([...current, account.id]));
    this.actionFailed.set(false);
    this.discovery
      .follow(account, unfollow)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.busyAccounts.update((current) => {
            const next = new Set(current);
            next.delete(account.id);
            return next;
          });
        }),
      )
      .subscribe({
        next: (rel) => {
          if (!rel) this.actionFailed.set(true);
        },
        error: () => this.actionFailed.set(true),
      });
  }

  protected moderate(account: Account, seconds?: number | null): void {
    const target = { account, native: true };
    if (!this.moderation.route(target)) return;
    (seconds === undefined ? this.moderation.block(target) : this.moderation.mute(target, seconds))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => this.actionFailed.set(true) });
  }
}

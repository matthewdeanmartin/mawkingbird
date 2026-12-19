import { READ_PARAM } from './portable-address';
import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { catchError, firstValueFrom, of, timeout } from 'rxjs';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import {
  anonymousStatusRouteRef,
  parseAnonymousStatusRouteRef,
} from '../../accounts/anonymous/anonymous-route-ref';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { MbNotice } from '../../design-system/notice/notice';
import { Api } from '../../platform/api/api';
import { Server } from '../../platform/http/server';
import { Auth } from '../../platform/session/auth';
import { isTwitterHandle, serverHost } from './deep-links';

// i18n deepLink.opening: Opening…
// i18n deepLink.notFound: This link could not be opened here.
// i18n deepLink.openOriginal: Open it on {{host}}

/** Which copied-link shape the route matched. Set as route `data.kind`. */
export type DeepLinkKind =
  'mastodon-post' | 'post-ref' | 'account' | 'bsky-post' | 'bsky-profile' | 'twitter' | 'foreign';

const RESOLVE_TIMEOUT_MS = 15_000;
/** An id the reader's own server issued, as opposed to a public ref. */
const LOCAL_ID = /^[A-Za-z0-9]+$/;

/**
 * Lands a copied mawkingbird.com link (see deep-links.ts) on the reader's own
 * view of the post or account, then gets out of the way: every navigation
 * replaces this URL, so Back does not bounce through the resolver.
 *
 * Mastodon posts follow Elk: same server → the id as is; another server → ask
 * the reader's server to resolve the issuing server's URL for the post;
 * Anonymous → read it from the issuing server's public API.
 */
@Component({
  selector: 'app-deep-link-page',
  imports: [TranslocoPipe, MbNotice],
  template: `
    <section class="deep-link">
      @if (failed()) {
        <mb-notice tone="info" announcement="alert">
          {{ 'deepLink.notFound' | transloco }}
          @if (original(); as url) {
            <a [href]="url" target="_blank" rel="noopener noreferrer">{{
              'deepLink.openOriginal' | transloco: { host: originalHost() }
            }}</a>
          }
        </mb-notice>
      } @else {
        <p class="muted" aria-live="polite">{{ 'deepLink.opening' | transloco }}</p>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .deep-link {
      padding: 24px 16px;
    }
    mb-notice a {
      margin-left: 6px;
    }
  `,
})
export class DeepLinkPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(Api);
  private readonly anonymousPublic = inject(AnonymousPublicApi);
  private readonly bluesky = inject(BlueskyApi);
  private readonly server = inject(Server);
  private readonly auth = inject(Auth);

  protected readonly failed = signal(false);
  /** The post or profile on its home network, offered when it cannot be opened here. */
  protected readonly original = signal<string | null>(null);
  protected readonly originalHost = signal('');

  async ngOnInit(): Promise<void> {
    const params = this.route.snapshot.paramMap;
    const kind = this.route.snapshot.data['kind'] as DeepLinkKind;
    const target = await this.resolve(kind, (name) => params.get(name) ?? '').catch(() => null);
    if (target) {
      // A reader page's portable address (see portable-address.ts) reopens
      // the reader, not the thread around it.
      const reader =
        target[0] === '/statuses' && this.route.snapshot.queryParamMap?.get(READ_PARAM) === '1';
      // A Lite link lands in Lite, when Lite has the post (a home-server id).
      const lite =
        this.route.snapshot.data['lite'] === true &&
        (LOCAL_ID.test(target[1]) || (this.auth.isBlueskyPrimary && target[1].startsWith('bsky:')));
      // `/<server>/@<acct>/<id>/analytics` lands on that post's analytics.
      const suffix = this.route.snapshot.data['suffix'] as string | undefined;
      const full = suffix && target[0] === '/statuses' ? [...target, suffix] : target;
      await this.router.navigate(
        reader ? ['/read', target[1]] : lite ? [`/m${target[0]}`, target[1]] : full,
        { replaceUrl: true },
      );
    } else {
      this.failed.set(true);
    }
  }

  private async resolve(
    kind: DeepLinkKind,
    param: (name: string) => string,
  ): Promise<string[] | null> {
    switch (kind) {
      case 'mastodon-post':
        return this.mastodonPost(
          param('server'),
          param('id'),
          `https://${serverHost(param('server'))}/@${param('acct')}/${param('id')}`,
        );
      case 'post-ref': {
        const ref = parseAnonymousStatusRouteRef(param('ref'));
        return ref ? this.mastodonPost(ref.server, ref.id, ref.originalUrl) : null;
      }
      case 'account':
        return ['/accounts', `@${param('acct')}`];
      case 'bsky-post':
      case 'bsky-profile': {
        const actor = param('actor');
        this.setOriginal(
          kind === 'bsky-post'
            ? `https://bsky.app/profile/${actor}/post/${param('rkey')}`
            : `https://bsky.app/profile/${actor}`,
        );
        const did = await this.blueskyDid(actor);
        if (!did) return null;
        return kind === 'bsky-post'
          ? ['/statuses', `bsky:at://${did}/app.bsky.feed.post/${param('rkey')}`]
          : ['/accounts', `bsky:${did}`];
      }
      case 'twitter': {
        const user = param('user');
        const id = param('id');
        if (!isTwitterHandle(user) || (id && !/^\d+$/.test(id))) return null;
        // Links shared before built-in Twitter reading was removed: nothing to
        // open here any more, so offer the post where it lives.
        this.setOriginal(id ? `https://x.com/${user}/status/${id}` : `https://x.com/${user}`);
        return null;
      }
      case 'foreign':
        // Nothing here to open: say so, and offer the page where it lives.
        this.setOriginal(`https://${param('address')}`);
        return null;
      default:
        return null;
    }
  }

  private async mastodonPost(
    server: string,
    id: string,
    original: string | undefined,
  ): Promise<string[] | null> {
    const host = serverHost(server);
    if (!host) return null;
    if (original) this.setOriginal(original);
    const ref = { server: `https://${host}`, id, ...(original ? { originalUrl: original } : {}) };
    // The post as its own server shows it to the public: all there is for
    // Anonymous, and for Bluesky or Misskey without a Mastodon connection.
    const asPublic = ['/statuses', anonymousStatusRouteRef(ref)];
    if (this.auth.isAnonymous || this.auth.lacksMastodonToken) return asPublic;
    if (serverHost(this.server.baseUrl()) === host) {
      return ['/statuses', id];
    }
    // Elk's route: the issuing server's page for the post is a URL the
    // reader's server can fetch and resolve. Some servers (authorized fetch,
    // Misskey forks) refuse that, so fall back to the post's canonical
    // ActivityPub id, read from the issuing server's public API.
    const viaPage = original ? await this.resolveOnHome(original) : null;
    if (viaPage) return ['/statuses', viaPage];
    const remote = await firstValueFrom(
      this.anonymousPublic.getStatus(ref).pipe(catchError(() => of(null))),
    );
    if (!remote) return null;
    const canonical = remote.uri || remote.url;
    const viaUri = canonical && canonical !== original ? await this.resolveOnHome(canonical) : null;
    // The reader's server can't have it, but anyone can read it where it lives.
    return viaUri ? ['/statuses', viaUri] : asPublic;
  }

  private async resolveOnHome(url: string): Promise<string | null> {
    const status = await firstValueFrom(
      this.api.resolveStatusOnHome(url).pipe(
        timeout(RESOLVE_TIMEOUT_MS),
        catchError(() => of(null)),
      ),
    );
    return status?.id ?? null;
  }

  private async blueskyDid(actor: string): Promise<string | null> {
    if (actor.startsWith('did:')) return actor;
    const resolved = await firstValueFrom(
      this.bluesky.resolveHandle(actor).pipe(
        timeout(RESOLVE_TIMEOUT_MS),
        catchError(() => of(null)),
      ),
    );
    return resolved?.did ?? null;
  }

  private setOriginal(url: string): void {
    this.original.set(url);
    this.originalHost.set(serverHost(url) ?? url);
  }
}

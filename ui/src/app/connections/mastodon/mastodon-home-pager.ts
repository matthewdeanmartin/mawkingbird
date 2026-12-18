import { map, Observable } from 'rxjs';
import { Api } from '../../platform/api/api';
import { FeedPage, FeedPager } from '../provider';

/** Authenticated timeline for one aggregator. A short page can still have a next link. */
export class MastodonHomePager implements FeedPager {
  readonly id = 'mastodon';
  readonly singlePagePerRound = true;
  private maxId?: string;
  private readonly seen = new Set<string>();

  constructor(private readonly api: Api) {}

  reset(): void {
    this.maxId = undefined;
    this.seen.clear();
  }

  fetchPage(): Observable<FeedPage> {
    return this.api.homeTimelinePage(this.maxId).pipe(
      map(({ statuses, nextMaxId, cursorSource }) => {
        const stalled = !!nextMaxId && this.seen.has(nextMaxId);
        const advanced = !!nextMaxId && !stalled;
        if (nextMaxId && advanced) {
          this.maxId = nextMaxId;
          this.seen.add(nextMaxId);
        }
        return {
          items: statuses,
          hasMore: advanced,
          cursor: { source: cursorSource, advanced, stalled },
        };
      }),
    );
  }
}

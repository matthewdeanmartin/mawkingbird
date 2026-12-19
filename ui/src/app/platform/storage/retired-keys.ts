/**
 * Browser data left by features that no longer exist, deleted once at startup.
 *
 * Built-in Twitter reading (TwitterAPI.io and friends) was removed in favour of
 * local connectors (spec/generic-connector/). Its API key is a credential, so
 * it is deleted rather than left behind. The registry keeps classifying these
 * keys so an export taken before this runs still excludes them.
 */
const RETIRED_LOCAL_KEYS = [
  'mockingbird_twitter',
  'mockingbird_twitter_usage',
  'mockingbird_nitter_host',
];
/** Account-suffixed keys: every scope's copy goes. */
const RETIRED_LOCAL_PREFIXES = ['mockingbird_twitter_follows'];
const RETIRED_DATABASES = ['mockingbird_twitter'];

/**
 * The desktop app kept the old Twitter API key in the OS keychain and only a
 * `native-twitter:` reference here. Delete the keychain entry first, then the
 * reference, so the key never outlives the feature.
 */
async function forgetNativeTwitterKeys(): Promise<void> {
  const raw = localStorage.getItem('mockingbird_twitter_keys');
  if (!raw) return;
  const bridge = (
    window as unknown as {
      __TAURI__?: { core: { invoke(command: string, args: object): Promise<unknown> } };
    }
  ).__TAURI__;
  const handles = raw.match(/native-twitter:[A-Za-z0-9_-]{43}/g) ?? [];
  if (bridge && handles.length) {
    // A failure leaves the reference, so the next start tries again.
    await Promise.all(
      [...new Set(handles)].map((handle) =>
        bridge.core.invoke('forget_social_account', { handle }),
      ),
    );
  }
  localStorage.removeItem('mockingbird_twitter_keys');
}

export function purgeRetiredData(): void {
  forgetNativeTwitterKeys().catch(() => undefined);
  try {
    for (const key of RETIRED_LOCAL_KEYS) localStorage.removeItem(key);
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && RETIRED_LOCAL_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Storage disabled: there is nothing stored to delete either.
  }
  if (typeof indexedDB !== 'undefined') {
    for (const name of RETIRED_DATABASES) {
      try {
        indexedDB.deleteDatabase(name);
      } catch {
        // Private mode or blocked: the next start tries again.
      }
    }
  }
}

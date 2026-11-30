/** Self-contained for Playwright page.evaluate: inspect the caches the app reads. */
export async function offlineCopyReady(englishPath) {
  if (!navigator.serviceWorker.controller) return false;
  const scope = new URL('./', document.baseURI);
  const tag = scope.pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
  const shell = await caches.open(`mawkingbird-${tag}-shell`);
  if (!(await shell.match('__shell__')) || !(await shell.match(new URL('boot.js', scope).href)))
    return false;
  const dictionaries = await caches.open(`mawkingbird-dictionaries:${scope.href}`);
  if (!(await dictionaries.match(new URL(englishPath, scope).href))) return false;
  const build = await caches.open(`mawkingbird-${tag}-build`);
  const scripts = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((url) => /[-.][a-z0-9_-]{8}\.(js|css)$/i.test(url));
  return (
    scripts.length > 0 && (await Promise.all(scripts.map((url) => build.match(url)))).every(Boolean)
  );
}

import { API_PATHS } from './api-paths.generated';

/**
 * Score how well a normalized path fits a documented template: -1 for no match,
 * otherwise the number of segments that matched *literally*.
 *
 * `:id` in the template matches any single segment — not just the ones
 * `normalizeEndpoint` collapsed, because plenty of real ids don't look like ids
 * (a tag name, a short username) and would otherwise never find their docs.
 * That permissiveness is why the score matters: `/api/v1/accounts/:id` and
 * `/api/v1/accounts/verify_credentials` both "match" the latter path, and the
 * caller must take the one with more literal segments.
 */
export function score(pathSegments: string[], template: string): number {
  const tpl = template.split('/');
  let literals = 0;
  for (let i = 0; i < tpl.length; i++) {
    if (tpl[i] === ':id') {
      continue;
    }
    if (tpl[i] !== pathSegments[i]) {
      return -1;
    }
    literals++;
  }
  return literals;
}

/**
 * The documented path template a request path belongs to, or null.
 *
 * Exported for {@link normalizeEndpoint}, which has the same problem this
 * module already solved and used to solve it badly. Guessing whether a segment
 * is an identifier from its *shape* cannot work: `/api/v1/tags/SciFi` and
 * `/api/v1/tags/100DaysOfCode` are the same endpoint, but only the second
 * looks id-like, so the two were recorded as different rows — and every tag a
 * person searched became a row of its own, in a table whose whole design is to
 * stay bounded.
 *
 * The API's own shape is the answer. A path that matches a documented template
 * takes that template's `:id` positions, whatever the values look like.
 *
 * Method-insensitive on purpose. A GET to a path documented only for DELETE is
 * still that path, and grouping it under the template is better than leaking
 * the id — the endpoint *rows* keep the method, so nothing is conflated by it.
 */
export function documentedTemplate(path: string): string | null {
  const segments = path.split('/');
  let best: string | null = null;
  let bestScore = -1;
  for (const rows of methodAgnosticIndex().get(segments.length) ?? []) {
    const s = score(segments, rows);
    if (s > bestScore) {
      best = rows;
      bestScore = s;
    }
  }
  return best;
}

/** Templates bucketed by segment count, with duplicates across methods folded. */
let bySegmentCount: Map<number, string[]> | null = null;

function methodAgnosticIndex(): Map<number, string[]> {
  if (bySegmentCount) {
    return bySegmentCount;
  }
  bySegmentCount = new Map<number, string[]>();
  const seen = new Set<string>();
  for (const template of API_PATHS) {
    if (seen.has(template)) {
      continue;
    }
    seen.add(template);
    const n = template.split('/').length;
    const bucket = bySegmentCount.get(n);
    if (bucket) {
      bucket.push(template);
    } else {
      bySegmentCount.set(n, [template]);
    }
  }
  return bySegmentCount;
}

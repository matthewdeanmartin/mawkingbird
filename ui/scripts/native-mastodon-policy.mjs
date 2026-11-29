import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Run the host's own pure predicates on representative paths during review.
// The normal web check verifies their digest without requiring a Rust toolchain.
export function mastodonPolicy(host) {
  function section(file, start, end) {
    const source = readFileSync(join(host, 'src', file), 'utf8').replaceAll('\r\n', '\n');
    const begin = source.indexOf(start);
    const finish = source.indexOf(end, begin);
    if (begin < 0 || finish < 0) throw new Error('Review changed host policy in ' + file);
    return source.slice(begin, finish);
  }
  return (
    section('public_mastodon.rs', 'fn public_id(', 'pub(crate) fn validate_url(') +
    section('mastodon_write.rs', 'fn id(', 'fn granted(')
  );
}

export function digest(policy) {
  return createHash('sha256').update(policy).digest('hex');
}

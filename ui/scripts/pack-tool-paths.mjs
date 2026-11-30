import { readFileSync, writeFileSync } from 'node:fs';

const publicPages = new URL('../src/app/public-pages/', import.meta.url);
const readJson = (name) => JSON.parse(readFileSync(new URL(name, publicPages), 'utf8'));
const tools = readJson('focused-tools.json');
const paths = readJson('tool-translations/paths.json');
const indexes = readJson('tools/tools-index-metadata.json');
const slugs = [
  ...new Set(
    Object.entries(paths).flatMap(([lang, entries]) =>
      Object.entries(entries).map(([id, path]) => {
        const [folder, slug, extra] = path.split('/');
        if (
          folder !== lang.toLowerCase() ||
          !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
          extra !== undefined ||
          !tools.some((tool) => tool.id === id)
        ) {
          throw new Error(`Invalid translated tool path: ${lang} ${id} ${path}`);
        }
        return slug;
      }),
    ),
  ),
];

// Use capital letters for repeated slug words and base-36 positions for slugs.
// The browser needs this small index at startup for routing and sign-in returns.
const counts = new Map();
for (const slug of slugs) {
  for (const word of slug.split('-')) counts.set(word, (counts.get(word) ?? 0) + 1);
}
const words = [...counts.entries()]
  .map(([word, count]) => ({ word, savings: count * (word.length - 1) - word.length - 3 }))
  .filter(({ savings }) => savings > 0)
  .sort((a, b) => b.savings - a.savings || a.word.localeCompare(b.word, 'en'))
  .slice(0, 26)
  .map(({ word }) => word);
const slugNumbers = new Map(slugs.map((slug, i) => [slug, i + 1]));
const width = slugs.length.toString(36).length;
const compact = {
  words,
  slugs: slugs
    .map((slug) =>
      slug
        .split('-')
        .map((word) => {
          const code = words.indexOf(word);
          return code < 0 ? word : String.fromCharCode(65 + code);
        })
        .join('-'),
    )
    .join('|'),
  languages: Object.fromEntries(
    Object.entries(paths).map(([lang, entries]) => [
      lang,
      tools
        .map(({ id }) => {
          const slug = entries[id]?.split('/')[1];
          return (slugNumbers.get(slug) ?? 0).toString(36).padStart(width, '0');
        })
        .join(''),
    ]),
  ),
  indexes: Object.keys(indexes),
  sharedIndexes: Object.keys(indexes).filter((lang) => 'groups' in indexes[lang]),
};
const output = new URL('tool-translations/paths.generated.json', publicPages);
const packed = JSON.stringify(compact, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== packed)
    throw new Error('The tool path index is stale. Run npm run seo:pack-paths.');
} else {
  writeFileSync(output, packed, 'utf8');
}
console.log(
  `Packed tool paths: ${slugs.length} slugs, ${Buffer.byteLength(JSON.stringify(compact))} bytes.`,
);

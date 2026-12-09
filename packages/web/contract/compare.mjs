// The comparator of LUN's web markup contract (LUN-18.2): two pieces of HTML are the same when their elements, attributes
// (in any order, a class list in any order) and their text agree. Whitespace between elements, comments and the way a void
// or empty element is closed do not count. A product runs it against the HTML its server renders:
//   import { sameMarkup } from '@lun-ds/web/contract/compare';
//   const { same, difference } = sameMarkup(renderedHtml, fixtureHtml);
const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);
const ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#x27;': "'",
  '&#39;': "'",
  '&nbsp;': ' ',
};
const TOKEN =
  /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
const ATTRIBUTE = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

const decode = (text) =>
  text.replace(/&(?:amp|lt|gt|quot|#x27|#39|nbsp);/g, (entity) => ENTITIES[entity]);

/** The canonical lines of a piece of HTML: one per open tag, close tag and text. */
export function normalizeHtml(html) {
  const lines = [];
  for (const match of html.matchAll(TOKEN)) {
    const [whole, closing, name, attributes = '', selfClosing, text] = match;
    if (whole.startsWith('<!--')) continue;
    if (text !== undefined) {
      const clean = decode(text).replace(/\s+/g, ' ').trim();
      if (clean) lines.push(`text ${clean}`);
      continue;
    }
    const tag = name.toLowerCase();
    if (closing) {
      lines.push(`/${tag}`);
      continue;
    }
    const list = [...attributes.matchAll(ATTRIBUTE)].map(([, key, a, b, c]) => {
      const value = decode(a ?? b ?? c ?? '');
      return [
        key.toLowerCase(),
        key.toLowerCase() === 'class' ? value.split(/\s+/).filter(Boolean).sort().join(' ') : value,
      ];
    });
    list.sort(([x], [y]) => x.localeCompare(y));
    lines.push(`<${tag}${list.map(([key, value]) => ` ${key}="${value}"`).join('')}>`);
    if (selfClosing && !VOID.has(tag)) lines.push(`/${tag}`);
  }
  return lines.join('\n');
}

/** Whether two pieces of HTML are the same markup, and the first line where they differ. */
export function sameMarkup(actual, expected) {
  const a = normalizeHtml(actual).split('\n');
  const b = normalizeHtml(expected).split('\n');
  const at = a.findIndex((line, index) => line !== b[index]);
  if (at === -1 && a.length === b.length) return { same: true, difference: '' };
  const index = at === -1 ? a.length : at;
  return {
    same: false,
    difference: `line ${index + 1}: got "${a[index] ?? '(end)'}", expected "${b[index] ?? '(end)'}"`,
  };
}

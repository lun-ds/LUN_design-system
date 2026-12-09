// A small CSS reader for the token files: rules with declarations, one level of @media. Used by the tests.
// Returns Map<"media|selector", Map<property, value>> with comments removed and values normalised.
export function normalise(value) {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*([,:()])\s*/g, '$1')
    .toLowerCase();
}

export function parseCss(text) {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = new Map();
  let i = 0;
  const readBlock = (media) => {
    while (i < css.length) {
      const open = css.indexOf('{', i);
      const close = css.indexOf('}', i);
      if (close !== -1 && (open === -1 || close < open)) {
        i = close + 1;
        return;
      }
      if (open === -1) return;
      const head = css.slice(i, open).trim().replace(/\s+/g, ' ');
      i = open + 1;
      if (head.startsWith('@media')) {
        readBlock(head.replace(/\s*([:()])\s*/g, '$1'));
        continue;
      }
      const end = css.indexOf('}', i);
      const decls = new Map();
      for (const decl of css.slice(i, end).split(';')) {
        const colon = decl.indexOf(':');
        if (colon === -1) continue;
        const name = decl.slice(0, colon).trim();
        if (decls.has(name)) throw new Error(`Duplicate property ${name} in ${head}`);
        decls.set(name, normalise(decl.slice(colon + 1)));
      }
      i = end + 1;
      // Several @font-face rules of one family are told apart by their weight (DINish has three cuts).
      const face = head === '@font-face' ? `[${decls.get('font-weight')}]` : '';
      const key = `${media}|${head.replace(/\s*,\s*/g, ',')}${face}`;
      if (rules.has(key)) throw new Error(`Duplicate rule ${key}`);
      rules.set(key, decls);
    }
  };
  readBlock('');
  return rules;
}

export function diffRules(expected, actual) {
  const out = [];
  for (const [key, decls] of expected) {
    const other = actual.get(key);
    if (!other) {
      out.push(`missing rule ${key}`);
      continue;
    }
    for (const [name, value] of decls) {
      if (!other.has(name)) out.push(`${key}: missing ${name}`);
      else if (other.get(name) !== value)
        out.push(`${key}: ${name} is ${other.get(name)}, expected ${value}`);
    }
    for (const name of other.keys()) if (!decls.has(name)) out.push(`${key}: extra ${name}`);
  }
  for (const key of actual.keys()) if (!expected.has(key)) out.push(`extra rule ${key}`);
  return out;
}

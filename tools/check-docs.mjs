// Checks every Markdown link and anchor of the repository.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

const SKIP = new Set(['node_modules', '.git', 'dist', 'release']);

export function markdownFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory() && SKIP.has(entry.name)) return [];
    return entry.isDirectory() ? markdownFiles(path) : extname(path) === '.md' ? [path] : [];
  });
}

export function slug(heading) {
  return heading
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s/g, '-');
}

function anchors(markdown) {
  const counts = new Map();
  const result = new Set();
  for (const [, heading] of markdown.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const base = slug(heading);
    const count = counts.get(base) ?? 0;
    result.add(count ? `${base}-${count}` : base);
    counts.set(base, count + 1);
  }
  for (const [, id] of markdown.matchAll(/\bid=["']([^"']+)["']/g)) result.add(id);
  return result;
}

function withoutFences(markdown) {
  return markdown.replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '');
}

export function linkErrors(paths) {
  const errors = [];
  for (const source of paths) {
    const markdown = withoutFences(readFileSync(source, 'utf8'));
    const links = [
      ...markdown.matchAll(/\[[^\]]*\]\(([^)]+)\)/g),
      ...markdown.matchAll(/^\s{0,3}\[[^\]]+\]:\s*(<[^>]+>|\S+)/gm),
    ];
    for (const [, raw] of links) {
      const href = raw.trim().replace(/^<|>$/g, '').split(/\s+"/)[0];
      if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('//')) continue;
      const [pathname, fragment] = href.split('#', 2);
      let target;
      try {
        target = resolve(dirname(source), decodeURIComponent(pathname || '.'));
      } catch {
        errors.push(`${relative(root, source)}: invalid link ${raw}`);
        continue;
      }
      if (!pathname) target = source;
      if (!existsSync(target)) {
        errors.push(`${relative(root, source)}: missing target ${raw}`);
      } else if (fragment && extname(target) === '.md') {
        try {
          const anchor = decodeURIComponent(fragment);
          if (!anchors(withoutFences(readFileSync(target, 'utf8'))).has(anchor)) {
            errors.push(`${relative(root, source)}: missing anchor ${raw}`);
          }
        } catch {
          errors.push(`${relative(root, source)}: invalid anchor ${raw}`);
        }
      }
    }
  }
  return errors;
}

/** The non-empty lines of the `## Now` section; the plan's maintenance rule 1 keeps it at ten. */
export function nowLines(markdown) {
  const section = withoutFences(markdown)
    .split(/^## /m)
    .find((part) => /^Now\s*\n/.test(part));
  return section
    ? section
        .split('\n')
        .slice(1)
        .filter((line) => line.trim()).length
    : 0;
}

export const NOW_LIMIT = 10;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const paths = markdownFiles(root);
  const errors = linkErrors(paths);
  const now = nowLines(readFileSync(join(root, 'docs/PLAN.md'), 'utf8'));
  if (now > NOW_LIMIT) errors.push(`docs/PLAN.md: ## Now has ${now} lines, at most ${NOW_LIMIT}`);
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log(`Checked ${paths.length} Markdown files: OK`);
  }
}

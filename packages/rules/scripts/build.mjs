// Copies the binding rules (ai/) and the agent skill into the package and writes an index of the
// chapters. The chapters stay the source; nothing in dist is edited by hand.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(pkg, '..', '..');
const dist = join(pkg, 'dist');
const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'ai'), { recursive: true });
const chapters = [];
for (const file of readdirSync(join(repo, 'ai'))
  .filter((f) => f.endsWith('.md'))
  .sort()) {
  copyFileSync(join(repo, 'ai', file), join(dist, 'ai', file));
  const match = /^(\d{2})-/.exec(file);
  if (!match) continue;
  const heading = readFileSync(join(repo, 'ai', file), 'utf8').split('\n')[0];
  const title = heading.replace(/^#\s*\d+\s*·\s*/, '').trim();
  if (!title || title === heading) throw new Error(`${file}: first line is not "# NN · Title"`);
  chapters.push({ number: Number(match[1]), title, file: `ai/${file}` });
}
if (chapters.length === 0) throw new Error('no chapters found in ai/');
copyFileSync(join(pkg, 'SKILL.md'), join(dist, 'SKILL.md'));
writeFileSync(
  join(dist, 'index.json'),
  JSON.stringify(
    { name: 'LUN', version, start: 'ai/README.md', skill: 'SKILL.md', chapters },
    null,
    2,
  ) + '\n',
);

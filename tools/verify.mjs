// `npm run verify` is the local gate: format, lint, typecheck, build, token and rule checks,
// every test, links, licences, the packages and the consumer check, then Playwright on the gallery.
// `--quick` skips Playwright. `--list` prints the stages without running them.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stageList } from './verify-stages.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const quick = args.includes('--quick');
const list = args.includes('--list');
if (
  args.some((arg) => !['--quick', '--list'].includes(arg)) ||
  new Set(args).size !== args.length
) {
  console.error('Usage: npm run verify -- [--quick] [--list]');
  process.exit(1);
}
const npmCli = process.env.npm_execpath;
if (!npmCli) {
  console.error('Run this through `npm run verify` so npm_execpath is set.');
  process.exit(1);
}
const stages = stageList({ quick });
if (list) {
  console.log(JSON.stringify(stages.map(({ label, args }) => ({ label, args }))));
  process.exit(0);
}

const started = Date.now();
for (const stage of stages) {
  const at = Date.now();
  console.log(`\n> ${stage.label}`);
  // Security: npm is started through its JS entry point, so no shell parses the arguments.
  const result = spawnSync(process.execPath, [npmCli, ...stage.args], {
    cwd: root,
    stdio: 'inherit',
  });
  if (result.error || result.status !== 0) {
    console.error(`\nverify failed at: ${stage.label}`);
    process.exit(result.status || 1);
  }
  console.log(`  (${((Date.now() - at) / 1000).toFixed(1)} s)`);
}
const seconds = Math.round((Date.now() - started) / 1000);
console.log(`\nverify${quick ? ' --quick (Playwright skipped)' : ''} passed in ${seconds} s`);

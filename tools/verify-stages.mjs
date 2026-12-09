// The stage list of `npm run verify`, kept apart from the runner so a test can read it.
// Each stage names an npm script (or an npm command) and the group it belongs to.
export const NPM_STAGES = [
  { group: 'static', label: 'format', args: ['run', 'format:check'] },
  { group: 'static', label: 'lint', args: ['run', 'lint'] },
  // The gallery is checked against the packages as they are built, so the build comes first (a fresh clone has none).
  { group: 'build', label: 'build', args: ['run', 'build'] },
  { group: 'static', label: 'typecheck', args: ['run', 'typecheck'] },
  { group: 'rules', label: 'tokens:check', args: ['run', 'tokens:check'] },
  { group: 'rules', label: 'web:icons:check', args: ['run', 'web:icons:check'] },
  { group: 'rules', label: 'check:rules', args: ['run', 'check:rules'] },
  { group: 'rules', label: 'check:lun-css', args: ['run', 'check:lun-css'] },
  { group: 'test', label: 'workspace tests', args: ['test', '--workspaces'] },
  { group: 'test', label: 'tool tests', args: ['run', 'test:tools'] },
  { group: 'docs', label: 'link check', args: ['run', 'check:docs'] },
  { group: 'docs', label: 'identity', args: ['run', 'check:identity'] },
  { group: 'docs', label: 'atomic list', args: ['run', 'atomic:check'] },
  { group: 'docs', label: 'licence check', args: ['run', 'check:licenses'] },
  { group: 'package', label: 'pack:all', args: ['run', 'pack:all'] },
  { group: 'package', label: 'check:consumer', args: ['run', 'check:consumer'] },
  // The gallery run writes gallery/status.json; the inventory is checked after it.
  { group: 'e2e', label: 'playwright', args: ['run', 'test:e2e'], full: true },
  { group: 'docs', label: 'inventory', args: ['run', 'inventory:check'] },
  { group: 'docs', label: 'catalog', args: ['run', 'catalog:check'] },
];

/** The stages of a run: `quick` leaves out Playwright. */
export function stageList({ quick = false } = {}) {
  return NPM_STAGES.filter((stage) => !(quick && stage.full));
}

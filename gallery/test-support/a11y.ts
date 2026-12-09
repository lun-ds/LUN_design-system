import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Rules the adaptations settle differently from axe's defaults. Each one is switched off by name
 * with its reason beside it; there is no blanket exclude.
 */
const SETTLED_DIFFERENTLY: Record<string, string> = {};

/**
 * Runs axe (WCAG 2.2 A and AA) on what the page shows now and fails with a readable list.
 * `known` names findings that wait for a fix in another brief, each with its reason, for this one
 * view only: a new finding anywhere still fails. A view with a known finding is not `stable`.
 */
export async function expectAccessible(page: Page, known: Record<string, string> = {}) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .disableRules([...Object.keys(SETTLED_DIFFERENTLY), ...Object.keys(known)])
    .analyze();
  if (Object.keys(known).length > 0)
    test.info().annotations.push({ type: 'axe-known', description: Object.keys(known).join(',') });
  expect(
    violations.map(
      ({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(' ')).join(' | ')}`,
    ),
  ).toEqual([]);
}

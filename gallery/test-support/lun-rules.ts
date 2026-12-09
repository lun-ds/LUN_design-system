import { expect, type Page } from '@playwright/test';

/**
 * The rules of LUN that a browser can read off a view:
 * at most one element with the primary (Volcano) surface; no element with both a border and a shadow.
 */
export async function expectLunRules(page: Page) {
  const found = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.background = 'var(--action)';
    document.body.append(probe);
    const volcano = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const primary: string[] = [];
    const bordered: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('body *')) {
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const name = `${element.tagName.toLowerCase()}${element.className ? '.' + String(element.className).split(' ')[0] : ''}`;
      if (style.backgroundColor === volcano && element.getBoundingClientRect().width > 0)
        primary.push(name);
      const border = ['Top', 'Right', 'Bottom', 'Left'].some(
        (side) =>
          parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0 &&
          style.getPropertyValue(`border-${side.toLowerCase()}-style`) !== 'none',
      );
      if (border && style.boxShadow !== 'none') bordered.push(name);
    }
    return { primary, bordered };
  });
  expect(found.primary.length, `primary surfaces: ${found.primary.join(', ')}`).toBeLessThanOrEqual(
    1,
  );
  expect(found.bordered, 'elements with a border and a box-shadow').toEqual([]);
}

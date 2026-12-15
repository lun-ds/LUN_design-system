import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, readdirSync } from 'node:fs';

/** LUN-18.2: the fixtures of the markup contract and what the React binding renders look the same. */
const contract = new URL('../../packages/web/contract/', import.meta.url);
const names = readdirSync(contract)
  .filter((file) => file.endsWith('.html'))
  .map((file) => file.replace('.html', ''));
/** The tokens and the web stylesheet as one string: a page without JavaScript cannot add a style sheet afterwards. */
const styles = () =>
  ['colors', 'spacing', 'typography', 'density']
    .map((file) => readFileSync(new URL(`../../tokens/${file}.css`, import.meta.url), 'utf8'))
    .concat(readFileSync(new URL('../../packages/web/dist/web.css', import.meta.url), 'utf8'))
    .join('\n');
const widths = { xs: 360, m: 768, l: 1280 } as const;

/** The share of pixels that differ by more than a step of dithering between two PNGs; 1 when the sizes differ. */
async function differingShare(page: Page, first: Buffer, second: Buffer) {
  return page.evaluate(
    async ([a, b]) => {
      const read = async (data: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      };
      const [x, y] = await Promise.all([read(a), read(b)]);
      // Two copies stacked on a narrow page can start a fraction of a pixel apart and be cut a pixel differently: compare what both hold.
      if (Math.abs(x.width - y.width) > 1 || Math.abs(x.height - y.height) > 1) return 1;
      const width = Math.min(x.width, y.width);
      const height = Math.min(x.height, y.height);
      let differing = 0;
      for (let row = 0; row < height; row++)
        for (let col = 0; col < width; col++) {
          const i = (row * x.width + col) * 4;
          const j = (row * y.width + col) * 4;
          const step =
            Math.abs(x.data[i] - y.data[j]) +
            Math.abs(x.data[i + 1] - y.data[j + 1]) +
            Math.abs(x.data[i + 2] - y.data[j + 2]);
          if (step > 12) differing++;
        }
      return differing / (width * height);
    },
    [first.toString('base64'), second.toString('base64')],
  );
}

async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/web.html');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.web-case')).toHaveCount(names.length);
}

for (const [size, width] of Object.entries(widths)) {
  test.describe(`web contract at ${size}`, () => {
    test('has no automated accessibility violations', async ({ page }) => {
      await open(page, width);
      // The page shows each fixture twice and several paginations: landmarks repeat here and nowhere in a product.
      const result = await new AxeBuilder({ page }).disableRules(['landmark-unique']).analyze();
      expect(
        result.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`),
      ).toEqual([]);
    });

    test('the fixture and the React binding look the same', async ({ page }) => {
      await open(page, width);
      // Scrolling to a copy may put the pointer over a card and show its description: no copy is hovered here.
      await page.addStyleTag({ content: '.web-page { pointer-events: none; }' });
      // Type has fractional line heights, so two copies stacked on a narrow page would stand a fraction of a pixel apart and be drawn a
      // pixel differently: every block is made as high as its whole pixels, so that every copy starts on one.
      await page.evaluate(() => {
        document
          .querySelectorAll<HTMLElement>('.web-case > h2, .web-fixture, .web-react')
          .forEach((element) => {
            element.style.minHeight = `${Math.ceil(element.getBoundingClientRect().height)}px`;
          });
      });
      // A lazy picture loads when its copy scrolls into view, which may be after the photograph of it: every picture is loaded first.
      await page.evaluate(() =>
        Promise.all(
          Array.from(document.images, (image) => {
            image.loading = 'eager';
            return image.decode().catch(() => undefined);
          }),
        ),
      );
      for (const name of names) {
        const pair = page.locator(`[data-fixture="${name}"]`);
        // A card shows its description only under the pointer, so both are looked at in the same state.
        const one = await pair.locator('[data-copy="fixture"]').screenshot();
        const two = await pair.locator('[data-copy="react"]').screenshot();
        // Text at a fractional offset is anti-aliased a little differently in two copies of the same markup (a hundredth of a percent of
        // the pixels); a wrong class or measure moves far more (the markup itself is compared by the package's own parity test).
        expect(await differingShare(page, one, two), name).toBeLessThan(0.002);
      }
    });
  });
}

test.describe('without JavaScript (LUN-18.3)', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 360, height: 700 } });

  test('the header menu opens and closes by its buttons, and every link is a link', async ({
    page,
  }) => {
    const html = readFileSync(new URL('header.dark-action.html', contract), 'utf8');
    await page.setContent(
      `<!doctype html><html lang="en"><head><style>${styles()}</style></head><body>${html}<main><p>Page</p></main></body></html>`,
    );
    const nav = page.getByRole('navigation', { name: 'main' });
    await expect(nav).toBeHidden();
    await page.getByRole('button', { name: 'open menu' }).click();
    await expect(nav).toBeVisible();
    await expect(page.getByRole('link', { name: 'Studio' })).toBeVisible();
    await page.getByRole('button', { name: 'close menu' }).click();
    await expect(nav).toBeHidden();
  });

  test('a project card shows its description and the sign of its click without hover', async ({
    page,
  }) => {
    const html = readFileSync(new URL('project-card.default.html', contract), 'utf8');
    await page.setContent(
      `<!doctype html><html lang="en"><head><style>${styles()}</style></head><body>${html.replace('/atlas.jpg', 'data:,')}</body></html>`,
    );
    await expect(page.getByRole('link', { name: 'Atlas' })).toBeVisible();
    await expect(page.getByText('A house on a slope.')).toBeVisible();
    await expect(page.getByText('view project')).toBeVisible();
    // Nothing lies over the picture: LUN-18.9 has no scrim and no gradient on a card.
    const over = await page
      .locator('.lun-project-card')
      .evaluate((el) => getComputedStyle(el, '::after').content);
    expect(over).toBe('none');
  });
});

test.describe('forms without JavaScript (LUN-18.3)', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 360, height: 700 } });

  test('a search sends by its icon and by Enter, a checkbox toggles by its label, an invalid field reads its message', async ({
    page,
  }) => {
    const read = (name: string) => readFileSync(new URL(`${name}.html`, contract), 'utf8');
    const document = `<!doctype html><html lang="en"><head><style>${styles()}</style></head><body>${read('search.default')}${read('check.default')}${read('field.error')}</body></html>`;
    // A form needs an address to send to: the page is served from a fake origin, the results too.
    await page.route('http://site.test/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: route.request().url().includes('/search') ? '<p>results</p>' : document,
      }),
    );
    await page.goto('http://site.test/');
    const box = page.getByRole('checkbox', { name: 'Send me the newsletter' });
    await expect(box).not.toBeChecked();
    await page.getByText('Send me the newsletter').click();
    await expect(box).toBeChecked();
    const email = page.getByRole('textbox', { name: 'Email' });
    await expect(email).toHaveAccessibleDescription(
      'We reply within a day. An address needs an @ and a domain.',
    );
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    const search = page.getByRole('searchbox', { name: 'Search the work' });
    await search.fill('atlas');
    await Promise.all([
      page.waitForRequest((request) => request.url().includes('/search?q=atlas')),
      search.press('Enter'),
    ]);
  });
});

test.describe('the showreel (LUN-18.3)', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

    test('shows its first slide, a step link shows its slide, nothing moves and nothing is offered that does not work', async ({
      page,
    }) => {
      const html = readFileSync(new URL('reel.default.html', contract), 'utf8').replaceAll(
        /\/(atlas|orchard)\.jpg/g,
        'data:,',
      );
      // A fragment link needs an address: the page is served from a fake origin.
      await page.route('http://site.test/**', (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html lang="en"><head><style>${styles()}</style></head><body>${html}</body></html>`,
        }),
      );
      await page.goto('http://site.test/');
      const slides = [1, 2, 3].map((n) => page.locator(`#reel-${n}`));
      await expect(slides[0]).toBeVisible();
      await expect(slides[1]).toBeHidden();
      await expect(page.getByRole('button', { name: 'Pause the slideshow' })).toBeHidden();
      await page.getByRole('link', { name: 'Orchard', exact: true }).click();
      await expect(slides[2]).toBeVisible();
      await expect(slides[0]).toBeHidden();
    });
  });

  test('moves on by itself, begins again, pauses, takes a step, and starts paused under reduced motion', async ({
    page,
  }) => {
    await page.clock.install();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/web.html?page=site');
    const reel = page.getByRole('region', { name: 'Selected work' });
    const slide = (n: number) => reel.getByRole('group', { name: new RegExp(`${n} of 3$`) });
    const step = (n: number) =>
      reel.getByRole('link', { name: ['Atlas', 'Harbour', 'Orchard'][n - 1], exact: true });
    await expect(slide(1)).toHaveAttribute('data-active', '');
    await expect(step(1)).toHaveAttribute('aria-current', 'true');
    await page.clock.fastForward(4100);
    await expect(slide(2)).toHaveAttribute('data-active', '');
    await expect(step(2)).toHaveAttribute('aria-current', 'true');
    await expect(slide(1)).not.toHaveAttribute('data-active', '');
    await page.clock.fastForward(4100);
    await page.clock.fastForward(4100);
    await expect(slide(1)).toHaveAttribute('data-active', '');
    const pause = reel.getByRole('button', { name: 'Pause the slideshow' });
    await pause.click();
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await page.clock.fastForward(20_000);
    await expect(slide(1)).toHaveAttribute('data-active', '');
    await step(3).click();
    await expect(slide(3)).toHaveAttribute('data-active', '');
    await expect(step(3)).toHaveAttribute('aria-current', 'true');
    await pause.click();
    await page.clock.fastForward(4100);
    await expect(slide(1)).toHaveAttribute('data-active', '');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(
      page
        .getByRole('region', { name: 'Selected work' })
        .getByRole('button', { name: 'Pause the slideshow' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test("stands on the page's inset above, below and left (PA5) and 12 % from the right, and stops growing at a cap", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/web.html?page=site');
    const reel = page.locator('.lun-reel');
    await reel.scrollIntoViewIfNeeded();
    const view = await reel.locator('.lun-reel-view').boundingBox();
    const whole = await reel.boundingBox();
    // The picture's edge is the text edge of the hero above it.
    const heading = await page.locator('.lun-hero h1').boundingBox();
    expect(view!.x).toBe(heading!.x);
    expect(whole!.height).toBeCloseTo(900, 0);
    expect(1440 - (view!.x + view!.width)).toBeCloseTo(0.12 * 1440, 0);
    await page.setViewportSize({ width: 3200, height: 1800 });
    const large = await reel.boundingBox();
    expect(large!.width).toBe(1920);
    expect(large!.height).toBe(1200);
  });
});

test("a field's name stands in the empty box and moves above it with the caret or a value, without a script (LUN-18.6)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/web.html?page=components');
  const field = page.locator('.lun-field', { has: page.locator('#message') });
  const top = async (selector: string) => (await field.locator(selector).boundingBox())!.y;
  expect(await top('.lun-field-label')).toBeGreaterThan(await top('.lun-field-box'));
  await field.locator('#message').focus();
  await expect.poll(() => top('.lun-field-label')).toBeLessThan(await top('.lun-field-box'));
  await field.locator('#message').fill('Hello');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  expect(await top('.lun-field-label')).toBeLessThan(await top('.lun-field-box'));
  // A select without a choice holds its name in the box; with one the name stands above.
  const topic = page.locator('.lun-field', { has: page.locator('#topic') });
  const y = async (selector: string) => (await topic.locator(selector).boundingBox())!.y;
  expect(await y('.lun-field-label')).toBeGreaterThan(await y('.lun-field-box'));
  await topic.locator('#topic').selectOption('press');
  await expect.poll(() => y('.lun-field-label')).toBeLessThan(await y('.lun-field-box'));
});

test('the showreel without its cap fills the screen, and without a pause label has no button', async ({
  page,
}) => {
  await page.setViewportSize({ width: 3200, height: 1800 });
  await page.goto('/web.html');
  const reel = page.locator('[data-fixture="reel.open"] [data-copy="fixture"] .lun-reel');
  await expect(reel).toHaveAttribute('data-cap', 'none');
  expect(await reel.evaluate((el) => getComputedStyle(el).maxWidth)).toBe('none');
  await expect(reel.locator('.lun-reel-pause')).toHaveCount(0);
});

test.describe('tabs (LUN-18.3)', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

    test('the first panel shows, a tab link shows its panel and the tab that is chosen follows', async ({
      page,
    }) => {
      const html = readFileSync(new URL('tabs.default.html', contract), 'utf8');
      await page.route('http://site.test/**', (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html lang="en"><head><style>${styles()}</style></head><body>${html}</body></html>`,
        }),
      );
      await page.goto('http://site.test/');
      const tab = (name: string) => page.getByRole('link', { name, exact: true });
      await expect(page.locator('#tabs-1')).toBeVisible();
      await expect(page.locator('#tabs-2')).toBeHidden();
      await tab('Process').click();
      await expect(page.locator('#tabs-2')).toBeVisible();
      await expect(page.locator('#tabs-1')).toBeHidden();
      const ink = (name: string) => tab(name).evaluate((el) => getComputedStyle(el).fontWeight);
      expect(await ink('Process')).toBe('500');
      expect(await ink('Overview')).toBe('400');
    });
  });

  test('with the module the row is a tablist: one panel at a time, arrow keys select, one tab in the tab order', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/web.html?page=components');
    const list = page.getByRole('tablist', { name: 'Atlas' });
    const tabs = list.getByRole('tab');
    await expect(tabs).toHaveCount(3);
    await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await tabs.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveText(
      'Eight months of drawing, four of building.',
    );
    await expect(tabs.nth(0)).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('End');
    await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
  });
});

test('the steps of the showreel are the desktop Stepper: a marker with the number, the current one inverted, one line between', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/web.html?page=site');
  const reel = page.getByRole('region', { name: 'Selected work' });
  const marker = (n: number) => reel.locator('.lun-reel-number').nth(n);
  const read = (n: number) =>
    marker(n).evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        background: style.backgroundColor,
        ink: style.color,
        width: el.getBoundingClientRect().width,
      };
    });
  const [current, other] = [await read(0), await read(2)];
  expect(current.background).not.toBe(other.background);
  expect(current.width).toBe(28);
  const line = await reel
    .locator('.lun-reel-steps > li')
    .first()
    .evaluate((el) => getComputedStyle(el, '::before').height);
  expect(parseFloat(line)).toBeGreaterThan(0);
});

test.describe('the header while the page scrolls (LUN-18.8)', () => {
  const demo = async (page: Page, scroll: string) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(`/web.html?page=header-demo&scroll=${scroll}`);
    return page.locator('.lun-header');
  };
  const scrollTo = (page: Page, y: number) => page.evaluate((to) => window.scrollTo(0, to), y);

  test('static goes with the page and the module leaves it alone', async ({ page }) => {
    const header = await demo(page, 'static');
    await expect(header).not.toHaveAttribute('data-ready', '');
    await scrollTo(page, 600);
    expect((await header.boundingBox())!.y).toBeLessThan(0);
  });

  test('the default is hide: bare at the top, the page surface once the page has moved, and the bar stays at the top while it shows', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto('/web.html?page=header-demo');
    const header = page.locator('.lun-header');
    await expect(header).toHaveAttribute('data-scroll', 'hide');
    await expect(header).toHaveAttribute('data-ready', '');
    await expect(header).not.toHaveAttribute('data-scrolled', '');
    await scrollTo(page, 600);
    await expect(header).toHaveAttribute('data-scrolled', '');
    await scrollTo(page, 550);
    await expect(header).not.toHaveAttribute('data-hidden', '');
    expect((await header.boundingBox())!.y).toBe(0);
    expect(await header.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
    await scrollTo(page, 0);
    await expect(header).not.toHaveAttribute('data-scrolled', '');
  });

  test('condense gets lower while the page has moved', async ({ page }) => {
    const header = await demo(page, 'condense');
    const before = (await header.boundingBox())!.height;
    await scrollTo(page, 600);
    await expect(header).toHaveAttribute('data-scrolled', '');
    expect((await header.boundingBox())!.height).toBeLessThan(before);
  });

  test('hide leaves going down, returns at the first move up and at the top, and stays where the keyboard is', async ({
    page,
  }) => {
    const header = await demo(page, 'hide');
    await scrollTo(page, 600);
    await expect(header).toHaveAttribute('data-hidden', '');
    expect((await header.boundingBox())!.y).toBeLessThan(0);
    await scrollTo(page, 500);
    await expect(header).not.toHaveAttribute('data-hidden', '');
    expect((await header.boundingBox())!.y).toBe(0);
    await scrollTo(page, 900);
    await expect(header).toHaveAttribute('data-hidden', '');
    await header.getByRole('link', { name: 'LUN' }).focus();
    expect((await header.boundingBox())!.y).toBe(0);
    await header.getByRole('link', { name: 'LUN' }).blur();
    await scrollTo(page, 0);
    await expect(header).not.toHaveAttribute('data-hidden', '');
  });

  test('float takes the name away and leaves the menu button, which still opens the menu', async ({
    page,
  }) => {
    const header = await demo(page, 'float');
    await scrollTo(page, 600);
    await expect(header).toHaveAttribute('data-scrolled', '');
    await expect(header.getByRole('link', { name: 'LUN' })).toBeHidden();
    await header.getByRole('button', { name: 'open menu' }).click();
    await expect(header.getByRole('link', { name: 'Studio' })).toBeVisible();
  });
});

test.describe('the video (LUN-18.3)', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

    test("it is the browser's own player: native controls, no bar", async ({ page }) => {
      const html = readFileSync(new URL('video.default.html', contract), 'utf8');
      await page.setContent(
        `<!doctype html><html lang="en"><head><style>${styles()}</style></head><body>${html.replace('/sample.webm', 'data:,').replace('/atlas.jpg', 'data:,')}</body></html>`,
      );
      await expect(page.locator('video')).toHaveAttribute('controls', '');
      await expect(page.getByRole('group', { name: 'Video controls' })).toBeHidden();
    });
  });

  test("with the module: LUN's transport plays, seeks, mutes, shows captions and goes after three seconds", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/web.html?page=components');
    const figure = page.locator('.lun-video');
    const video = figure.locator('video');
    const bar = figure.getByRole('group', { name: 'Video controls' });
    await expect(bar).toBeVisible();
    await expect(video).not.toHaveAttribute('controls', '');
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.duration)).toBeGreaterThan(5);
    await expect(figure.locator('.lun-video-length')).toHaveText('0:06');

    const play = bar.getByRole('button', { name: 'Play' });
    await expect(play).toHaveAttribute('aria-pressed', 'false');
    await play.click();
    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0.2);
    await play.click();
    await expect(play).toHaveAttribute('aria-pressed', 'false');

    const range = bar.getByRole('slider', { name: 'Position' });
    // The keys are measured from the start: how far the short play above got depends on the machine.
    await video.evaluate((v: HTMLVideoElement) => {
      v.currentTime = 0;
    });
    await expect(figure.locator('.lun-video-time')).toHaveText('0:00');
    await range.focus();
    await page.keyboard.press('ArrowRight');
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => Math.round(v.currentTime)))
      .toBeGreaterThanOrEqual(5);
    await expect(figure.locator('.lun-video-time')).toHaveText('0:05');
    await page.keyboard.press('ArrowLeft');
    await expect(figure.locator('.lun-video-time')).toHaveText('0:00');

    const sound = bar.getByRole('button', { name: 'Sound' });
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);

    const captions = bar.getByRole('button', { name: 'Captions' });
    await captions.click();
    await expect(captions).toHaveAttribute('aria-pressed', 'true');
    await play.click();
    await expect(figure.locator('.lun-video-cue')).toContainText('A test picture');
    await captions.click();
    await expect(figure.locator('.lun-video-cue')).toBeHidden();

    // While it plays the bar goes after three seconds without the pointer, a key or the focus; the focus brings it back.
    await page.mouse.move(0, 0);
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await expect(bar).toHaveAttribute('data-shown', 'false', { timeout: 6000 });
    await bar.getByRole('button', { name: 'Full screen' }).focus();
    await expect(bar).toHaveAttribute('data-shown', 'true');
  });
});

test('the header is a menu button on every width, and its layer covers the page', async ({
  page,
}) => {
  const header = page.locator(
    '[data-fixture="header.dark-action"] [data-copy="react"] .lun-header',
  );
  for (const width of [widths.l, widths.xs]) {
    await open(page, width);
    await expect(header.getByRole('link', { name: 'Studio' })).toBeHidden();
    await header.getByRole('button', { name: 'open menu' }).click();
    await expect(header.getByRole('link', { name: 'Studio' })).toBeVisible();
    const layer = await header.getByRole('navigation', { name: 'main' }).boundingBox();
    expect(layer).toMatchObject({ x: 0, y: 0, width });
    await page.keyboard.press('Escape');
    await expect(header.getByRole('link', { name: 'Studio' })).toBeHidden();
  }
});

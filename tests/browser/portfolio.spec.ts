import { expect, test } from '@playwright/test';

const site = 'http://127.0.0.1:4322';

test('both homepages link to their own portfolio and case filters reset explicitly', async ({
  page,
}) => {
  for (const [prefix, language, count] of [
    ['', 'zh-CN', ['4 则互动案例', '2 则互动案例']],
    ['/en', 'en', ['4 interactive cases', '2 interactive cases']],
  ] as const) {
    await page.goto(site + prefix + '/');
    await page.locator(`a[href="${prefix}/portfolio/"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('h1')).toHaveCount(1);
    const cards = page.locator('#work article:visible');
    const status = page.locator('.case-count');
    await expect(cards).toHaveCount(4);
    await expect(status).toHaveText(count[0]);
    for (const group of ['business', 'technology']) {
      const filter = page.locator(`[data-filter="${group}"]`);
      await filter.click();
      await expect(filter).toHaveAttribute('aria-pressed', 'true');
      await expect(cards).toHaveCount(2);
      await expect(
        page.locator(`article[data-case-group="${group}"]:visible`),
      ).toHaveCount(2);
      await expect(status).toHaveText(count[1]);
    }
    await page.locator('[data-filter="all"]').click();
    await expect(cards).toHaveCount(4);
    await expect(status).toHaveText(count[0]);
  }
});

test('layouts use one, two, and four columns without horizontal overflow', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, columns] of [
    [390, 1],
    [768, 2],
    [1440, 4],
  ]) {
    await page.setViewportSize({ width, height: 950 });
    for (const prefix of ['', '/en']) {
      await page.goto(site + prefix + '/portfolio/');
      const grid = page.locator('#work .grid');
      await expect(grid).toBeVisible();
      expect(
        await grid.evaluate(
          (element) =>
            getComputedStyle(element).gridTemplateColumns.split(' ').length,
        ),
      ).toBe(columns);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
});

test('case dialogs, language deep link, and trial calculator still work', async ({
  page,
}) => {
  await page.goto(site + '/en/portfolio/');
  await expect(page.locator('#unit')).toHaveText('$120.00');
  await page.locator('#damaged').fill('0');
  await expect(page.locator('#unit')).toHaveText('$105.00');

  const card = page.locator('#work [data-slide="0"]');
  await card.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('#verdict')).toContainText('Australia');
  await dialog.locator('#budget').fill('200');
  await expect(dialog.locator('#verdict')).toContainText('Hold the sample');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(card).toBeFocused();
  await page
    .locator('#work article')
    .first()
    .click({ position: { x: 48, y: 48 } });
  await expect(dialog).toBeVisible();
  await dialog.locator('#close').click();

  for (const [index, title] of [
    [1, 'Who turns a sample into an order?'],
    [2, 'What should the first email ask?'],
    [3, 'Mail2Knowledge'],
  ] as const) {
    await page.locator(`#work [data-slide="${index}"]`).click();
    await expect(
      dialog.getByRole('heading', { level: 2, name: title }),
    ).toBeVisible();
    if (index < 3) await dialog.locator('#close').click();
  }
  await dialog.locator('.cutoffs [data-step="2"]').click();
  await dialog.locator('#translate').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(
    dialog.getByRole('heading', { name: 'Mail2Knowledge' }),
  ).toBeVisible();
  await expect(dialog.locator('.cutoffs [data-step="2"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('interview routes open the intended examples in both languages', async ({
  page,
}) => {
  const routeCases = [
    ['sales', '1', 'Who turns a sample into an order?'],
    ['gtm', '0', 'One sample. Who gets it first?'],
    ['bd', '2', 'What should the first email ask?'],
  ] as const;
  for (const prefix of ['', '/en']) {
    await page.goto(site + prefix + '/portfolio/');
    await expect(page.locator('[data-role-copy]:visible')).toHaveCount(1);
    for (const [role, slide, title] of routeCases) {
      const tab = page.locator(`[data-role-path="${role}"]`);
      await tab.focus();
      await page.keyboard.press('Enter');
      await expect(tab).toHaveAttribute('aria-pressed', 'true');
      const panel = page.locator(`[data-role-copy="${role}"]`);
      await expect(panel).toBeVisible();
      await expect(page.locator('[data-role-copy]:visible')).toHaveCount(1);
      const example = panel.locator(`[data-slide="${slide}"]`);
      await example.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toHaveAttribute('data-chapter', slide);
      if (prefix) {
        await expect(
          dialog.getByRole('heading', { level: 2, name: title }),
        ).toBeVisible();
      }
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
      await expect(example).toBeFocused();
    }
  }
});

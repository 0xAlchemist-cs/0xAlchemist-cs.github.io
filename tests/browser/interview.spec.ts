import { expect, test } from '@playwright/test';

const authoredSite = 'http://127.0.0.1:4321';

for (const prefix of ['', '/en']) {
  test(`interview reading trails round-trip from home (${prefix || 'zh'})`, async ({
    page,
  }) => {
    const portfolio = `${authoredSite}${prefix}/interview/`;
    await page.goto(`${authoredSite}${prefix}/`);
    await page.locator('.hero-bottom a[href$="/interview/"]').click();
    await expect(page).toHaveURL(portfolio);
    await expect(page.locator('#reading .reading-trail')).toHaveCount(4);
    await expect(
      page.locator('#reading a[href*="design-a-static-blog"]'),
    ).toHaveCount(0);
    const buyers = page.locator('.toggle button');
    await buyers.nth(1).click();
    await expect(buyers.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.message:visible blockquote')).toContainText(
      'cutting trial',
    );
    const article = page.locator(
      '#reading-engineering a[href*="orca-zcode-process-recognition"]',
    );
    await article.click();
    await expect(page).toHaveURL(
      `${authoredSite}${prefix}/blog/orca-zcode-process-recognition/`,
    );
    await page.locator('article a[href$="#reading-engineering"]').click();
    await expect(page).toHaveURL(portfolio + '#reading-engineering');
    await expect(page.locator('#reading-engineering')).toBeVisible();
    const alternate = prefix ? '' : '/en';
    await page.locator('.lang').click();
    await expect(page).toHaveURL(
      `${authoredSite}${alternate}/interview/#reading-engineering`,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  });
}

test('an isolated build does not surface hidden articles as reading links', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4322/interview/');
  await expect(page.locator('#reading .reading-trail')).toHaveCount(0);
  await expect(page.locator('#reading .read-all')).toHaveAttribute(
    'href',
    '/blog/',
  );
});

test('the anonymous atlas has a keyboard-controlled globe and a motion toggle', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(authoredSite + '/interview/');
  await expect(page).toHaveTitle(/经纬/);
  await expect(page.locator('body')).not.toContainText(/陈凯锐|Peter Chen/i);
  const globe = page.locator('#atlas-canvas');
  const motion = page.locator('#atlas-motion');
  await expect(page.locator('.atlas')).toHaveClass(/is-live/);
  await expect(globe).toBeVisible();
  await expect(motion).toBeVisible();
  const still = await globe.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  await globe.focus();
  await page.keyboard.press('ArrowRight');
  await expect
    .poll(() => globe.evaluate((el: HTMLCanvasElement) => el.toDataURL()))
    .not.toBe(still);
  const before = await motion.getAttribute('aria-label');
  await motion.click();
  await expect(motion).not.toHaveAttribute('aria-label', before!);
  await motion.click();
  await expect(motion).toHaveAttribute('aria-label', before!);
});

test('the showcase remains readable when the globe texture cannot load', async ({
  page,
}) => {
  await page.route('**/images/portfolio-land.png', (route) => route.abort());
  await page.goto(authoredSite + '/en/interview/');
  await expect(page.locator('.atlas')).toBeVisible();
  await expect(page.locator('#atlas-motion')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/陈凯锐|Peter Chen/i);
  await expect(page.locator('a[href="#reading"]').first()).toBeAttached();
});

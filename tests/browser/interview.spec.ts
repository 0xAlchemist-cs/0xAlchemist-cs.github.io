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

test('the editorial cover has one original globe and two working entry points', async ({
  page,
}) => {
  await page.goto(authoredSite + '/interview/');
  const plate = page.locator('.exhibit-stage img');
  await expect(plate).toBeVisible();
  await plate.evaluate((image: HTMLImageElement) => image.decode());
  await expect(page.locator('footer .wordmark')).toHaveText('MERIDIAN');
  await page.locator('.exhibit-caption a').first().click();
  await expect(page).toHaveURL(/#work$/);
  await page.locator('.exhibit-caption a').last().click();
  await expect(page).toHaveURL(/#reading$/);
  await expect(page.locator('#reading')).toBeVisible();
});

test('the cover still offers articles when the main artwork cannot load', async ({
  page,
}) => {
  await page.route('**/images/meridian-plate.webp', (route) => route.abort());
  await page.goto(authoredSite + '/en/interview/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'From the field',
  );
  await expect(page.locator('footer .wordmark')).toHaveText('MERIDIAN');
  await page.locator('.exhibit-caption a').last().click();
  await expect(page).toHaveURL(/#reading$/);
});

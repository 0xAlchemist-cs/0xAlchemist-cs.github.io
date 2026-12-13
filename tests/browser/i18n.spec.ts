import { expect, test } from '@playwright/test';

const production = 'http://127.0.0.1:4322';
const slug = 'integration-visible';

test('switches the same article and its associated pages between languages', async ({
  page,
}) => {
  await page.goto(`${production}/blog/${slug}/`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await page.getByRole('link', { name: 'Read in English' }).click();
  await expect(page).toHaveURL(`${production}/en/blog/${slug}/`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toHaveText(
    'Integration fixture: Find the alchemy note',
  );
  await expect(page.locator('link[hreflang="zh-CN"]')).toHaveAttribute(
    'href',
    `https://0xalchemist-cs.github.io/blog/${slug}/`,
  );
  await expect(
    page.getByRole('button', { name: 'Copy this code' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole('link', { name: 'Integration project', exact: false })
    .first()
    .click();
  await expect(page).toHaveURL(
    `${production}/en/projects/integration-project/`,
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Integration project',
  );
  await page.getByRole('link', { name: '切换到简体中文' }).click();
  await expect(page).toHaveURL(`${production}/projects/integration-project/`);
});

test('English search uses English results and translated topics stay paired', async ({
  page,
}) => {
  await page.goto(`${production}/en/search/`);
  await page
    .getByPlaceholder('Search posts and projects…')
    .fill('quantum alchemy');
  await expect(
    page.locator(`.pagefind-ui__result-link[href="/en/blog/${slug}/"]`),
  ).toBeVisible({ timeout: 15000 });
  await expect(
    page.locator(`.pagefind-ui__result-link[href="/blog/${slug}/"]`),
  ).toHaveCount(0);
  await page
    .locator(`.pagefind-ui__result-link[href="/en/blog/${slug}/"]`)
    .click();
  await page
    .locator('.article-heading')
    .getByRole('link', { name: '# CI/CD', exact: true })
    .click();
  await expect(page.locator('h1')).toHaveText('# CI/CD');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('link', { name: '切换到简体中文' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
});

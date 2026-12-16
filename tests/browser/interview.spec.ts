import { expect, test } from '@playwright/test';

const origin = 'http://127.0.0.1:4322';
for (const prefix of ['', '/en']) {
  test(
    'old showcase links open the original field notes ' + prefix,
    async ({ page }) => {
      const portfolio = origin + prefix + '/portfolio/';
      await page.goto(origin + prefix + '/interview/');
      await expect(page).toHaveURL(portfolio);
      await expect(
        page.getByRole('heading', {
          name: prefix ? 'Field notes' : '出海手记',
          exact: true,
        }),
      ).toBeVisible();
      await expect(page.locator('canvas').first()).toBeVisible();
      await expect(page.locator('main')).not.toContainText(/Peter Chen|陈凯锐/);
      await page.locator('.actions button[data-slide="0"]').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await expect(page.locator('#unit')).toHaveText(/120/);
      await page.locator('#damaged').focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('#unit')).toHaveText(/129/);

      await page.goto(origin + prefix + '/');
      await expect(
        page.locator('.hero-bottom a[href$="/portfolio/"]'),
      ).toBeVisible();
      await page.goto(
        'http://127.0.0.1:4321' +
          prefix +
          '/blog/orca-zcode-process-recognition/',
      );
      await expect(
        page.locator('aside.notice a[href$="/portfolio/"]'),
      ).toBeVisible();
    },
  );
}

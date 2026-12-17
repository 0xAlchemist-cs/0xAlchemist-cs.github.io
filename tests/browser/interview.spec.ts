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
      await page.locator('.actions a').click();
      const story = page.locator('#jakarta');
      await expect(story).toBeInViewport();
      await expect(story.locator('.result')).toContainText(
        prefix ? 'one full container' : '一整柜',
      );
      await story.locator('summary').click();
      await expect(story.locator('details p').last()).toContainText(
        prefix ? 'expected about a month' : '预计约一个月',
      );
      await story.locator('summary').click();
      const wholesale = page.locator('#buyer-access');
      await expect(wholesale).toContainText(
        prefix ? 'procurement manager' : '采购经理',
      );
      await expect(wholesale).toContainText(
        prefix
          ? 'I researched the account, selected samples'
          : '我负责客户背调、选品和会后复盘',
      );
      await expect(wholesale).toContainText(
        prefix ? 'patterns or surface finishes' : '花色或表面工艺',
      );
      await expect(wholesale).toContainText(
        prefix ? 'The buyer outlined what they needed first' : '采购先提要求',
      );
      await expect(wholesale).toContainText(
        prefix
          ? 'a second supplier to reduce purchasing risk'
          : '增加备选供应商，降低采购风险',
      );
      await expect(wholesale).not.toContainText(
        /整柜|到港|container|port arrival/i,
      );
      await page.locator('.actions button[data-slide="0"]').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await expect(page.locator('#unit')).toHaveText('368.64 m²');
      await page.locator('#damaged').focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('#usable')).toHaveText('353.28 m²');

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

  test(
    'Jakarta illustrations and decisions stay in sync ' + prefix,
    async ({ page }) => {
      await page.goto(origin + prefix + '/portfolio/#jakarta');
      const first = page.locator('#jakarta');
      const second = page.locator('#buyer-access');
      for (const visit of [first, second]) {
        await expect(visit).toBeInViewport();
        await visit
          .locator('img')
          .evaluate((img: HTMLImageElement) => img.decode());
        const tabs = visit.getByRole('radio');
        const visible = visit.locator('.note:visible');
        await expect(tabs.first()).toBeChecked();
        await expect(visible).toHaveCount(1);
        await visit.locator('.pin').nth(1).click();
        await expect(tabs.nth(1)).toBeChecked();
        await expect(visible).toHaveAttribute('id', /-note-1$/);
        await tabs.nth(1).focus();
        await page.keyboard.press('ArrowRight');
        await expect(visible).toHaveAttribute('id', /-note-2$/);
        await expect(visit.locator('summary')).toBeVisible();
        await visit.locator('summary').click();
        await expect(visit.locator('details p').first()).toBeVisible();
        await visit.locator('.folio a').click();
      }
      await expect(first).toBeInViewport();
      await expect(first.getByRole('radio').last()).toBeChecked();
      await second.getByRole('radio').first().click();
      await expect(first.getByRole('radio').last()).toBeChecked();
    },
  );

  test('sales desk ends with the first email ' + prefix, async ({ page }) => {
    await page.goto(origin + prefix + '/portfolio/');
    await page.locator('article [data-slide="2"]').click();
    const desk = page.locator('.desk');
    await expect(desk.locator('[data-step]')).toHaveCount(3);
    await expect(desk.locator('[data-panel]')).toHaveCount(3);
    await desk.locator('[data-lead="2"]').click();
    const advance = desk.locator('#advance');
    await advance.click();
    await desk.locator('[data-tone="1"]').click();
    await advance.click();
    await expect(desk.locator('.letter:visible')).toContainText(
      'Would a technical sheet',
    );
    await expect(advance).toContainText(
      prefix ? 'Back to leads' : '重新看线索',
    );
    await page.locator('#translate').click();
    await expect(desk.locator('.letter:visible')).toContainText(
      'Would a technical sheet',
    );
    await advance.click();
    await expect(desk.locator('[data-step="0"]')).toBeFocused();
    await expect(desk.locator('blockquote:visible')).toContainText('Phase two');
    await page.goto(origin + prefix + '/portfolio/#slide-2-3-400-30-212');
    await expect(desk.locator('.letter:visible')).toContainText(
      'Would a technical sheet',
    );
  });
}

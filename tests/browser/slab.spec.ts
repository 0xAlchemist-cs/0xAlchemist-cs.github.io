import { test, expect } from '@playwright/test';
for (const prefix of ['', '/en']) {
  test(
    'one 20 GP: packing, area and optional cash flow ' + prefix,
    async ({ page }) => {
      await page.goto(
        'http://127.0.0.1:4322' + prefix + '/portfolio/#slab-case',
      );
      await page.locator('#slab-case [data-slide="2"]').click();
      await expect(page.locator('dialog')).toHaveAttribute('data-chapter', '2');
      await page.keyboard.press('Escape');
      await page.locator('.case-lead a').click();
      await expect(page.locator('#quantity')).toHaveText('3 × 24 = 72');
      await expect(page.locator('.cargo svg:visible')).toHaveCount(3);
      await expect(page.locator('#balance')).toHaveText('58.40 m²');
      await page.locator('#terms summary').click();
      await expect(page.locator('#cash')).toHaveText('—');
      await page.locator('#price').fill('10');
      await page.locator('#extras').fill('400');
      await page.locator('#expense').fill('3000');
      await page.locator('#resale').fill('15');
      await expect(page.locator('#factory')).toHaveText('686.40');
      await expect(page.locator('#cash')).toHaveText('413.60');
      await page.locator('[data-pack="7"]').click();
      await expect(page.locator('.cargo svg:visible')).toHaveCount(7);
      await expect(page.locator('#quantity')).toHaveText('7 × 24 = 168');
      await expect(page.locator('#weight')).toHaveText('25.20 t');
      await expect(page.locator('#unit')).toHaveText('860.16 m²');
      await expect(page.locator('#usable')).toHaveText('849.92 m²');
      await expect(page.locator('#factory')).toHaveText('—');
      await expect(page.locator('#cash')).toHaveText('—');
      await page.locator('#extras').fill('0');
      await expect(page.locator('#cash')).toHaveText('-4101.60');
      await page.locator('#demand').press('End');
      await expect(page.locator('#balance')).toHaveText('150.08 m²');
      await expect(page.locator('#cash')).toHaveText('4147.20');
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    },
  );
}

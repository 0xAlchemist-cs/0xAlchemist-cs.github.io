import { expect, test } from '@playwright/test';

const origin = 'http://127.0.0.1:4322';
for (const prefix of ['', '/en']) {
  test(
    'old showcase links open the original field notes ' + prefix,
    async ({ page }) => {
      const portfolio = origin + prefix + '/portfolio/';
      await page.goto(origin + prefix + '/interview/');
      await expect(page).toHaveURL(portfolio);
      await expect(page.locator('#pitch-1 h1')).toBeInViewport();
      await page.locator('header [href="#work"]').click();
      await expect(
        page.getByRole('heading', {
          name: prefix ? 'Field notes' : '出海手记',
          exact: true,
        }),
      ).toBeVisible();
      await expect(page.locator('.sphere canvas')).toBeVisible();
      await expect(page.locator('main')).not.toContainText(/Peter Chen|陈凯锐/);
      await page.locator('header a[href="#jakarta"]').click();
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
      await page.locator('header .brief-link').click();
      await expect(page.locator('#pitch-2')).toBeInViewport();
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
    await page.locator('header [href="#work"]').click();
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
  test('inline bilingual sales brief ' + prefix, async ({ page }) => {
    // Covers playback, pause, eight chapters, globe controls and two deep links.
    test.setTimeout(60000);
    const portfolio = origin + prefix + '/portfolio/';
    await page.goto(portfolio);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      'https://0xalchemist-cs.github.io/images/portfolio-' +
        (prefix ? 'en' : 'zh') +
        '.png',
    );
    const deck = page.locator('#pitch');

    const sheets = deck.locator(':scope > [id^="pitch-"]');
    await expect(sheets).toHaveCount(8);
    await expect(sheets.last().locator('.left > :not(h2)')).toHaveCount(0);
    await expect(page.locator('#work article button').first()).toBeVisible();
    await expect(
      sheets.locator('a,button,input,select,details,[hidden]'),
    ).toHaveCount(0);
    await expect(page.locator('#profile')).toContainText(
      prefix ? 'Hokkien' : '闽南话',
    );
    await expect(sheets.first()).toContainText(
      prefix ? 'earn their trust' : '建立长期的信任',
    );
    await expect(sheets.nth(1)).toContainText(prefix ? 'Hokkien' : '闽南话');
    await expect(sheets.nth(2)).toContainText(
      prefix ? 'generations' : '七八代',
    );
    await expect(sheets.nth(3)).toContainText(
      prefix ? 'veins line up' : '纹路还能接上',
    );
    await expect(sheets.nth(4)).toContainText(
      prefix ? 'second supplier' : '多找一家供应商',
    );
    await expect(sheets.nth(5)).toContainText('AI');
    await expect(sheets.nth(5)).toContainText('Mail2Knowledge');
    await expect(sheets.last()).toContainText(
      prefix ? 'international sales' : '海外销售',
    );
    await expect(page.locator('#deal')).toContainText(
      prefix ? 'deposit' : '定金',
    );
    await expect(page.locator('#deal')).toContainText(
      prefix ? 'Illustrative amounts' : '假设金额',
    );

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const stage = deck.locator('.voyage');
    await expect(sheets.first().locator('.copy')).toHaveCSS('opacity', '1');
    await stage
      .locator('img')
      .evaluate((img: HTMLImageElement) => img.decode());
    // WebGL is optional, but a broken shader must not silently pass as the still.
    if (
      await page.evaluate(() =>
        Boolean(document.createElement('canvas').getContext('webgl')),
      )
    ) {
      await expect(stage.locator('canvas')).toBeVisible();
      const toggle = stage.locator('button');
      // With no scroll input the fixed quay must pass the ship, and the
      // tracking shot must let the bow advance in the frame too.
      const pose = () =>
        stage.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
          const gl = canvas.getContext('webgl')!;
          const program = gl.getParameter(gl.CURRENT_PROGRAM);
          const get = (name: string) =>
            gl.getUniform(program, gl.getUniformLocation(program, name)!);
          return {
            elevation: get('camera')[3],
            distance: get('harbor')[3],
            aim: get('lens')[0],
            scroll: window.scrollY,
          };
        });
      const start = await pose();
      expect(start.elevation).toBeLessThan(0.25);
      await expect
        .poll(async () => (await pose()).distance)
        .toBeLessThan(start.distance - 0.004);
      const underway = await pose();
      expect(underway.scroll).toBe(start.scroll);
      expect(underway.aim).not.toBe(start.aim);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      const stopped = await pose();
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      expect(await pose()).toEqual(stopped);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
      await expect
        .poll(async () => (await pose()).distance)
        .toBeLessThan(stopped.distance - 0.004);
    }
    await page.evaluate(() => window.scrollBy(0, innerHeight * 1.68));
    await expect(sheets.nth(2).locator('.copy')).toHaveCSS('opacity', '1');
    await expect(sheets.first().locator('.copy')).toHaveCSS('opacity', '0');
    await expect(sheets.nth(2).locator('h2')).toBeInViewport();
    await expect(sheets.nth(2).locator('.right')).toBeInViewport();
    await expect(stage).toBeInViewport({ ratio: 0.95 });
    await expect(page.locator('dialog')).not.toBeVisible();
    if (await stage.locator('canvas').isVisible()) {
      await sheets
        .last()
        .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
      const globe = stage.locator('.network.orbiting');
      await expect(globe).toBeVisible();
      const longitude = () =>
        stage.locator('canvas').evaluate((el: HTMLCanvasElement) => {
          const gl = el.getContext('webgl')!;
          const program = gl.getParameter(gl.CURRENT_PROGRAM);
          return gl.getUniform(
            program,
            gl.getUniformLocation(program, 'longitude')!,
          ) as number;
        });
      const angle = await longitude();
      await expect.poll(longitude).toBeLessThan(angle - 0.01);
      const toggle = stage.locator('button');
      await toggle.click();
      const fixed = await longitude();
      const box = (await globe.boundingBox())!;
      const path = globe.locator('path');
      const before = await path.getAttribute('d');
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      expect(await longitude()).toBe(fixed);
      await page.mouse.move(x + 0.2 * box.width, y, { steps: 6 });
      await page.mouse.up();
      await expect.poll(longitude).toBeLessThan(fixed - 0.3);
      await expect(path).not.toHaveAttribute('d', before!);
      const dragged = await longitude();
      await globe.press('ArrowRight');
      await expect.poll(longitude).toBeGreaterThan(dragged + 0.1);
      await toggle.click();
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(stage.locator('canvas')).not.toBeVisible();
    await expect(stage.locator('img')).toBeVisible();
    await page.goto(portfolio + '#pitch-4');
    await expect(sheets.nth(3)).toBeInViewport();
    await page.goto(portfolio + '#pitch-3');
    await expect(sheets.nth(2)).toBeInViewport();
    await expect(page.locator('dialog')).not.toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.locator('header [href="#work"]').click();
    await page.locator('.atlas-key').click();
    await expect(page.locator('dialog')).toHaveAttribute('data-chapter', '0');
    await page.keyboard.press('Escape');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#profile')).toBeVisible();
    await expect(page.locator('#pitch')).not.toBeVisible();
  });
}

test('the ship is moving before the realtime scene is ready', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  test.skip(
    !(await page.evaluate(() =>
      Boolean(
        document
          .createElement('video')
          .canPlayType('video/mp4; codecs="avc1.640028"'),
      ),
    )),
    'H.264 unavailable',
  );
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/crates.webp', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto(origin + '/portfolio/', { waitUntil: 'domcontentloaded' });
  const launch = page.locator('.voyage video');
  try {
    await expect
      .poll(() => launch.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0.1);
    await expect(launch).toBeVisible();
    await expect(page.locator('.voyage canvas')).toBeHidden();
  } finally {
    release();
  }
  if (
    await page.evaluate(() =>
      Boolean(document.createElement('canvas').getContext('webgl')),
    )
  ) {
    await expect(launch).toBeHidden();
    await expect(page.locator('.voyage canvas')).toBeVisible();
    expect(await launch.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  }
});

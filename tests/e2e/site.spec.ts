import { expect, test, type Page } from '@playwright/test';

const IGNORED = /GPU|gpu|GL Driver|GL_|swiftshader|ReadPixels|WebGL.*(performance|fallback)|Automatic fallback|\[vite\]|Download the/i;

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !IGNORED.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

test.describe('languages', () => {
  test('ES home, SEO links, switch to EN and back', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('#h1')).toHaveText(/Mateo\s*Serafini/);
    await expect(page.getByText('Desarrollador principal').first()).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="es"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);

    await page.locator('header .lang a[hreflang="en"]').click();
    await expect(page).toHaveURL(/\/en\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('link', { name: 'View projects' })).toBeVisible();

    await page.locator('header .lang a[hreflang="es"]').click();
    await expect(page).toHaveURL(/localhost:4321\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
});

test.describe('external links', () => {
  test('open in a new tab and name project plus notice', async ({ page }) => {
    await page.goto('/');
    const code = page.locator('a[href="https://github.com/Mateoserafini/cumpa"]');
    await expect(code).toHaveAttribute('target', '_blank');
    await expect(code).toHaveAttribute('rel', /noopener/);
    await expect(code).toHaveAccessibleName(/Ver código.*Cumpa.*se abre en una pestaña nueva/);

    const external = page.locator('main a[href^="http"]');
    const n = await external.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      await expect(external.nth(i)).toHaveAttribute('target', '_blank');
      await expect(external.nth(i)).toHaveAccessibleName(/pestaña nueva/);
    }
  });
});

test.describe('contact form', () => {
  const fill = async (page: Page) => {
    await page.fill('#c-name', 'Ada');
    await page.fill('#c-email', 'ada@example.com');
    await page.fill('#c-msg', 'Hola, me gustaría hablar.');
  };

  test('empty submit shows errors, focuses first field, sends nothing', async ({ page }) => {
    let requests = 0;
    await page.route('**/api/contact', (r) => { requests++; return r.abort(); });
    await page.goto('/');
    await page.locator('form[data-contact] button[type=submit]').click();
    for (const id of ['#c-name', '#c-email', '#c-msg']) {
      await expect(page.locator(id)).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator(`${id}-err`)).toBeVisible();
    }
    await expect(page.locator('#c-name')).toBeFocused();
    await expect(page.locator('#form-status')).toContainText('Hay campos para corregir');
    expect(requests).toBe(0);
  });

  test('200 shows success and resets the form', async ({ page }) => {
    await page.route('**/api/contact', (r) =>
      r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
    await page.goto('/');
    await fill(page);
    await page.locator('form[data-contact] button[type=submit]').click();
    await expect(page.locator('#form-status')).toContainText('Mensaje enviado');
    await expect(page.locator('#c-name')).toHaveValue('');
    await expect(page.locator('#c-email')).toHaveValue('');
    await expect(page.locator('#c-msg')).toHaveValue('');
  });

  test('429 shows the rate-limit message', async ({ page }) => {
    await page.route('**/api/contact', (r) =>
      r.fulfill({ status: 429, contentType: 'application/json', body: '{"ok":false}' }));
    await page.goto('/');
    await fill(page);
    await page.locator('form[data-contact] button[type=submit]').click();
    await expect(page.locator('#form-status')).toContainText('varios mensajes seguidos');
    await expect(page.locator('#c-name')).toHaveValue('Ada');
  });

  test('400 with server fields marks the email field invalid', async ({ page }) => {
    await page.route('**/api/contact', (r) =>
      r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false,"error":"invalid","fields":["email"]}' }));
    await page.goto('/');
    await fill(page);
    await page.locator('form[data-contact] button[type=submit]').click();
    await expect(page.locator('#c-email')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#c-email-err')).toBeVisible();
    await expect(page.locator('#c-email-err')).not.toBeEmpty();
    await expect(page.locator('#c-name')).toHaveAttribute('aria-invalid', 'false');
    await expect(page.locator('#form-status')).toContainText('Hay campos para corregir');
  });

  test('a hanging request is aborted after 15 s and re-enables the button', async ({ page }) => {
    await page.clock.install();
    await page.route('**/api/contact', () => new Promise(() => {}));
    await page.goto('/');
    await fill(page);
    const button = page.locator('form[data-contact] button[type=submit]');
    await button.click();
    await expect(button).toBeDisabled();
    await page.clock.fastForward(16_000);
    await expect(page.locator('#form-status')).toContainText('matuserafini@gmail.com');
    await expect(button).toBeEnabled();
  });

  test('503 suggests the fallback email', async ({ page }) => {
    await page.route('**/api/contact', (r) =>
      r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }));
    await page.goto('/');
    await fill(page);
    await page.locator('form[data-contact] button[type=submit]').click();
    await expect(page.locator('#form-status')).toContainText('matuserafini@gmail.com');
  });
});

test.describe('scene', () => {
  test('canvas becomes visible and HUD jump moves focus', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#world-canvas')).toBeVisible({ timeout: 10_000 });
    const btn = page.locator('[data-chapter-btn="background"]');
    await btn.click();
    await expect(page.locator('#trayectoria')).toBeFocused();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('trayectoria')!.getBoundingClientRect().top)))
      .toBeLessThan(400);
  });

  test('without WebGL the SVG fallback stays and content is readable', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
        if (/webgl/i.test(type)) return null;
        // @ts-expect-error forwarding arbitrary args
        return orig.call(this, type, ...rest);
      } as typeof orig;
    });
    await page.goto('/');
    await page.waitForTimeout(2500);
    await expect(page.locator('#world-fallback')).toBeVisible();
    await expect(page.locator('#world-canvas')).toBeHidden();
    await expect(page.locator('#h1')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver proyectos' })).toBeVisible();
  });

  test('reduced motion loads without errors and still renders', async ({ page }) => {
    const errors = collectErrors(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('#world-canvas')).toBeVisible({ timeout: 10_000 });
    expect(errors).toEqual([]);
  });
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('no horizontal overflow, brand name hidden, nav visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expect(page.locator('.brand-name')).toBeHidden();
    for (const key of ['proyectos', 'sobre', 'contacto']) {
      await expect(page.locator(`nav a[data-nav="${key}"]`)).toBeVisible();
    }
  });
});

test.describe('console', () => {
  for (const path of ['/', '/en/']) {
    test(`no console errors on ${path}`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(path);
      await expect(page.locator('#world-canvas')).toBeVisible({ timeout: 10_000 });
      expect(errors).toEqual([]);
    });
  }
});

test.describe('loader', () => {
  test('covers the page and fades out once the scene renders', async ({ page }) => {
    await page.goto('/');
    const loader = page.locator('#loader');
    await expect(loader).toHaveCount(1);
    await expect(page.locator('#world-canvas')).toBeVisible({ timeout: 10_000 });
    await expect(loader).toHaveClass(/is-done/);
    await expect(loader).toBeHidden();
    await expect(loader).toHaveAttribute('aria-hidden', 'true');
  });

  test('fades out when WebGL is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test override
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (/webgl/i.test(type)) return null;
        return orig.call(this, type, ...args);
      };
    });
    await page.goto('/');
    await expect(page.locator('#loader')).toBeHidden({ timeout: 10_000 });
    await expect(page.locator('#world-fallback')).toBeVisible();
  });
});

test.describe('CV download', () => {
  test('ES hero link points to the Spanish CV', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('.ctas').getByRole('link', { name: 'Descargar CV' });
    await expect(link).toHaveAttribute('href', '/api/cv/es');
    await expect(link).toHaveAttribute('download', '');
    await expect(page.locator('.clinks a[href="/api/cv/es"]')).toHaveCount(1);
  });

  test('EN hero link points to the English CV', async ({ page }) => {
    await page.goto('/en/');
    const link = page.locator('.ctas').getByRole('link', { name: 'Download CV' });
    await expect(link).toHaveAttribute('href', '/api/cv/en');
    await expect(link).toHaveAttribute('download', '');
    await expect(page.locator('.clinks a[href="/api/cv/en"]')).toHaveCount(1);
  });

  test('EN link downloads the English PDF', async ({ page, request }) => {
    const probe = await request.get('/api/cv/en');
    test.skip(probe.status() === 503, 'BLOB_READ_WRITE_TOKEN is not available to the dev server');
    await page.goto('/en/');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.ctas').getByRole('link', { name: 'Download CV' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('CV_Mateo_Serafini_FullStack_EN.pdf');
  });
});

test.describe('projects', () => {
  for (const path of ['/', '/en/']) {
    test(`shows exactly the three current projects with screenshots on ${path}`, async ({ page }) => {
      await page.goto(path);
      const cards = page.locator('#proyectos article');
      await expect(cards.locator('h3')).toHaveText(['Modular Hub', 'Gestora de Alumnos', 'Cumpa']);
      await expect(cards.locator('.shot img')).toHaveCount(3);
    });
  }
});

test.describe('profile facts match the CV', () => {
  const role = 'Full-Stack Developer | Product Engineer';
  const cases = [
    {
      path: '/',
      degree: 'Tecnicatura Universitaria en Programación',
      oldDegree: 'Técnico Superior',
      tests: '1.373 tests unitarios/integración y 40 tests E2E en Playwright',
    },
    {
      path: '/en/',
      degree: 'University Technician in Programming',
      oldDegree: 'Higher Technician',
      tests: '1,373 unit/integration tests and 40 Playwright E2E tests',
    },
  ];
  for (const c of cases) {
    test(`role, degree, skills and test counts on ${c.path}`, async ({ page }) => {
      await page.goto(c.path);
      await expect(page.locator('.hero-role')).toHaveText(role);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', new RegExp(role.replace('|', '\\|')));
      await expect(page.locator('#sobre')).toContainText(c.degree);
      await expect(page.locator('#trayectoria')).toContainText(c.degree);
      await expect(page.locator('main')).not.toContainText(c.oldDegree);
      await expect(page.locator('#sobre .stack')).toContainText('Upstash QStash (Web Push)');
      await expect(page.locator('main')).not.toContainText('Gemini');
      await expect(page.locator('#gestora-alumnos')).toContainText(c.tests);
    });
  }
});

test.describe('scene follows the section being read', () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1024, height: 700 }]) {
    test(`camera stays on projects through every card at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await expect(page.locator('#world-canvas')).toBeVisible({ timeout: 10_000 });
      const pressed = page.locator('[data-chapter-btn][aria-pressed="true"]');
      const center = (selector: string) =>
        page.locator(selector).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

      for (const id of ['modular-hub', 'cumpa', 'gestora-alumnos']) {
        await center(`#${id} h3`);
        await expect(pressed).toHaveAttribute('data-chapter-btn', 'projects');
        await center(`#${id} .links`);
        await expect(pressed).toHaveAttribute('data-chapter-btn', 'projects');
      }
      await center('#sobre .stack');
      await expect(pressed).toHaveAttribute('data-chapter-btn', 'about');
      await center('#trayectoria .tl');
      await expect(pressed).toHaveAttribute('data-chapter-btn', 'background');
      await center('#contacto form');
      await expect(pressed).toHaveAttribute('data-chapter-btn', 'contact');
    });
  }
});

const SECTIONS = ['hero', 'projects', 'about', 'background', 'contact'] as const;
const PHONE = { width: 390, height: 844 };
const TAP_HINT = 'Tocá a Mateo, al gato o al mate';

const spacerOf = (key: string) => `[data-chapter="${key}"] .mobile-stage-spacer`;

const centerOn = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

const windowCanvas = (key: string) => `${spacerOf(key)} canvas`;

/** Share of painted (non transparent) pixels in each window canvas, in page order. */
const paintedShares = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLCanvasElement>('.mobile-stage-spacer canvas')].map((c) => {
      const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
      let painted = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i]) painted++;
      return painted / (data.length / 4);
    }),
  );

const PAINTED = 0.1;

const expectEveryWindowPainted = async (page: Page) => {
  const shares = await paintedShares(page);
  expect(shares).toHaveLength(SECTIONS.length);
  for (const share of shares) expect(share).toBeGreaterThan(PAINTED);
};

const pixels = (page: Page, key: string) =>
  page.locator(windowCanvas(key)).evaluate((c: HTMLCanvasElement) => c.toDataURL());

/** Counts the scene's draw calls; read them with `draws(page)`. */
const countDraws = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { draws: number };
    w.draws = 0;
    const orig = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      w.draws++;
      return orig.apply(this, args);
    };
  });

const draws = (page: Page) => page.evaluate(() => (window as unknown as { draws: number }).draws);

/** Where one section's window canvas sits relative to its window and to the page text. */
const sceneWindow = (page: Page, key: string) =>
  page.evaluate((selector) => {
    const el = document.querySelector<HTMLCanvasElement>(`${selector} canvas`)!;
    const canvas = el.getBoundingClientRect();
    const spacer = document.querySelector(selector)!.getBoundingClientRect();
    const text = document.querySelectorAll('.panel :is(h1, h2, h3, p, dt, dd, a, label)');
    return {
      covers:
        spacer.height >= 200 &&
        canvas.top <= spacer.top + 1 &&
        canvas.bottom >= spacer.bottom - 1 &&
        canvas.height <= spacer.height + 64 &&
        canvas.left <= 1 &&
        canvas.right >= innerWidth - 1,
      overText: [...text]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.height > 0 && Math.min(r.bottom, canvas.bottom) - Math.max(r.top, canvas.top) > 10;
        })
        .map((el) => el.textContent!.trim().slice(0, 40)),
      shown: getComputedStyle(el).visibility === 'visible' && getComputedStyle(el).opacity === '1',
    };
  }, spacerOf(key));

const IN_WINDOW = { covers: true, overText: [], shown: true };

const disableWebGL = (page: Page) =>
  page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error test override
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (/webgl/i.test(type)) return null;
      return orig.call(this, type, ...args);
    };
  });

const ready = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('#loader')).toBeHidden({ timeout: 10_000 });
};

test.describe('mobile scene', () => {
  test.use({ viewport: PHONE });

  test('every section has its own scene window, away from the text', async ({ page }) => {
    const errors = collectErrors(page);
    await ready(page);
    for (const key of SECTIONS) {
      await centerOn(page, spacerOf(key));
      await expect(page.locator(windowCanvas(key))).toBeVisible();
      await expect.poll(() => sceneWindow(page, key), { message: key }).toEqual(IN_WINDOW);
      await expect(page.locator('[data-chapter-btn][aria-pressed="true"]')).toHaveAttribute('data-chapter-btn', key);
    }
    expect(errors).toEqual([]);
  });

  test('the nav stays on projects until its last card is read', async ({ page }) => {
    await ready(page);
    for (const selector of ['#modular-hub .links', '#cumpa h3', '#cumpa .links']) {
      await centerOn(page, selector);
      await expect(page.locator('nav a[data-nav="proyectos"]')).toHaveAttribute('aria-current', 'true');
    }
  });

  test('every window is painted as soon as the loader is gone, without scrolling', async ({ page }) => {
    await ready(page);
    await expectEveryWindowPainted(page);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('#world-canvas')).toBeHidden();
  });

  test('under reduced motion every window is painted up front and nothing loops', async ({ page }) => {
    await countDraws(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ready(page);
    await expectEveryWindowPainted(page);
    const painted = await draws(page);
    expect(painted).toBeGreaterThan(0);
    await centerOn(page, spacerOf('about'));
    await page.waitForTimeout(600);
    expect(await draws(page)).toBe(painted);
  });

  test('every window on screen is painted at every step of a scroll', async ({ page }) => {
    await ready(page);
    const bottom = await page.evaluate(() => document.body.scrollHeight - innerHeight);
    const blank: string[] = [];
    const seen = new Set<string>();
    for (let y = 0; y < bottom + 100; y += 100) {
      const step = await page.evaluate(async (top) => {
        const sample = () =>
          [...document.querySelectorAll('.mobile-stage-spacer')]
            .map((spacer) => ({
              key: spacer.closest('[data-chapter]')!.getAttribute('data-chapter')!,
              rect: spacer.getBoundingClientRect(),
              canvas: spacer.querySelector('canvas'),
            }))
            .filter(({ rect }) => rect.bottom > 0 && rect.top < innerHeight)
            .map(({ key, canvas }) => {
              const data = canvas?.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
              let painted = 0;
              for (let i = 3; data && i < data.length; i += 4) if (data[i]) painted++;
              return { key, share: data ? painted / (data.length / 4) : 0 };
            });
        scrollTo({ top, behavior: 'instant' });
        const atOnce = sample();
        await new Promise(requestAnimationFrame);
        return [...atOnce, ...sample()];
      }, y);
      for (const { key, share } of step) {
        seen.add(key);
        if (share <= PAINTED) blank.push(`${key} at ${y}: ${share}`);
      }
    }
    expect([...seen]).toEqual([...SECTIONS]);
    expect(blank).toEqual([]);
  });

  test('two windows on screen both keep moving', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1400 });
    await ready(page);
    await page.locator(spacerOf('background')).evaluate((el) =>
      scrollTo({ top: scrollY + el.getBoundingClientRect().top - 100, behavior: 'instant' }));
    for (const key of ['background', 'contact']) await expect(page.locator(spacerOf(key))).toBeInViewport();
    for (let round = 0; round < 2; round++) {
      for (const key of ['background', 'contact']) {
        const before = await pixels(page, key);
        await expect.poll(async () => (await pixels(page, key)) !== before, { message: key }).toBe(true);
      }
    }
  });

  test('renders only while a scene window is on screen', async ({ page }) => {
    await countDraws(page);
    await ready(page);
    const atTop = await draws(page);
    await expect.poll(() => draws(page)).toBeGreaterThan(atTop);

    await centerOn(page, '#gestora-alumnos h3');
    await page.waitForTimeout(600);
    const away = await draws(page);
    await page.waitForTimeout(600);
    expect(await draws(page)).toBe(away);

    await centerOn(page, spacerOf('about'));
    await expect.poll(() => draws(page)).toBeGreaterThan(away);
  });

  test('a layout change that only moves the windows repaints nothing', async ({ page }) => {
    await countDraws(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ready(page);
    const painted = await draws(page);
    expect(painted).toBeGreaterThan(0);
    await page.locator('#inicio .panel').evaluate((el) => el.append(Object.assign(document.createElement('div'), { style: 'height:600px' })));
    await page.waitForTimeout(600);
    expect(await draws(page)).toBe(painted);
    await expectEveryWindowPainted(page);
  });

  test('switching reduced motion live repaints every window with the other pose', async ({ page }) => {
    await ready(page);
    const waving = await pixels(page, 'contact');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(async () => (await pixels(page, 'contact')) !== waving).toBe(true);
    await expectEveryWindowPainted(page);
    const still = await pixels(page, 'contact');
    await page.waitForTimeout(500);
    expect(await pixels(page, 'contact')).toBe(still);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(async () => (await pixels(page, 'contact')) !== still).toBe(true);
  });

  test('a lost WebGL context keeps the painted windows and restoring it repaints them', async ({ page }) => {
    await countDraws(page);
    await ready(page);
    const context = (action: 'loseContext' | 'restoreContext') =>
      page.locator('#world-canvas').evaluate((canvas: HTMLCanvasElement, action) => {
        const w = window as unknown as { loser?: WEBGL_lose_context };
        w.loser ??= canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
        w.loser[action]();
      }, action);

    await context('loseContext');
    await page.waitForTimeout(500);
    await expectEveryWindowPainted(page);
    await expect(page.locator('#world-fallback')).toBeHidden();
    await expect(page.getByText(TAP_HINT)).toBeHidden();

    const lost = await draws(page);
    await context('restoreContext');
    await expect.poll(() => draws(page)).toBeGreaterThan(lost);
    await expectEveryWindowPainted(page);
    await expect(page.getByText(TAP_HINT)).toBeVisible();
  });

  test('keeps the pose per section under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ready(page);
    for (const key of SECTIONS) {
      await centerOn(page, spacerOf(key));
      await expect.poll(() => sceneWindow(page, key), { message: key }).toEqual(IN_WINDOW);
    }
  });

  test('without WebGL the fallback sits in the hero window and no other window is left empty', async ({ page }) => {
    await disableWebGL(page);
    await ready(page);
    const fallback = (await page.locator('#world-fallback').boundingBox())!;
    const hero = (await page.locator(spacerOf('hero')).boundingBox())!;
    expect(fallback.y).toBeGreaterThanOrEqual(hero.y - 1);
    expect(fallback.y + fallback.height).toBeLessThanOrEqual(hero.y + hero.height + 1);
    for (const key of SECTIONS.slice(1)) await expect(page.locator(spacerOf(key))).toBeHidden();
    await expect(page.getByText(TAP_HINT)).toBeHidden();
  });

  test('no tap hint under reduced motion, also when it changes live', async ({ page }) => {
    await ready(page);
    await expect(page.getByText(TAP_HINT)).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.getByText(TAP_HINT)).toBeHidden();
    await page.reload();
    await expect(page.locator('#loader')).toBeHidden({ timeout: 10_000 });
    await expect(page.getByText(TAP_HINT)).toBeHidden();
  });
});

test.describe('mobile touch', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

  test('a swipe over the scene scrolls without triggering it, a tap on Mateo does', async ({ page }) => {
    await ready(page);
    const hint = page.getByText(TAP_HINT);
    await expect(hint).toBeVisible();
    const box = (await page.locator(windowCanvas('hero')).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dy = 0) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - dy }] });
    await touch('touchStart');
    for (let dy = 20; dy <= 200; dy += 20) await touch('touchMove', dy);
    await touch('touchEnd');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
    await expect(hint).toBeVisible();

    await page.touchscreen.tap(x, y);
    await expect(hint).toBeHidden();
  });

  test('a tap works in a window further down the page', async ({ page }) => {
    await ready(page);
    await centerOn(page, spacerOf('contact'));
    await page.waitForTimeout(600);
    const box = (await page.locator(windowCanvas('contact')).boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(300);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.getByText(TAP_HINT)).toBeHidden();
  });
});

test.describe('scene layout across sizes', () => {
  for (const viewport of [PHONE, { width: 768, height: 1024 }]) {
    test(`no horizontal overflow at the end of the page at ${viewport.width}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await ready(page);
      await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    });
  }

  test('resizing desktop, phone, desktop keeps the canvas in the right layout', async ({ page }) => {
    const full = () => page.locator('#world-canvas').boundingBox();
    await ready(page);
    await expect.poll(full).toEqual({ x: 0, y: 0, width: 1440, height: 900 });

    await page.setViewportSize(PHONE);
    await centerOn(page, spacerOf('about'));
    await expect.poll(() => sceneWindow(page, 'about')).toEqual(IN_WINDOW);
    await expect(page.locator('#world-canvas')).toBeHidden();
    await expectEveryWindowPainted(page);

    await page.setViewportSize({ width: 430, height: 932 });
    await expect.poll(() => sceneWindow(page, 'about')).toEqual(IN_WINDOW);
    await expectEveryWindowPainted(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('#world-canvas')).toBeVisible();
    await expect.poll(full).toEqual({ x: 0, y: 0, width: 1440, height: 900 });
    await expect.poll(() => page.locator('#world-stage').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');

    await page.setViewportSize(PHONE);
    await expect.poll(() => sceneWindow(page, 'about')).toEqual(IN_WINDOW);
    await expectEveryWindowPainted(page);
  });
});

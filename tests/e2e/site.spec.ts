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
      await expect(cards.locator('h3')).toHaveText(['Modular Hub', 'Cumpa', 'Gestora de Alumnos']);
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

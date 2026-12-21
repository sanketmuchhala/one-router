import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../../', import.meta.url);
const browser = await chromium.launch();
after(() => browser.close());

// Serve fixtures at the repository's Pages subpath without a network server.
async function pageAt(width) {
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://example.test/one-router/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/one-router/', '') || 'index.html';
    const file = new URL(path, root);
    const type = path.endsWith('.css') ? 'text/css' : path.endsWith('.js') ? 'text/javascript' : path.endsWith('.svg') ? 'image/svg+xml' : path.endsWith('.woff2') ? 'font/woff2' : 'text/html';
    await route.fulfill({ body: await readFile(file), contentType: type });
  });
  await page.goto('https://example.test/one-router/');
  await page.evaluate(() => document.fonts.ready);
  return { page, errors };
}

test('preview supports workload ranking, filtering, inspection, keyboard navigation and reset', async () => {
  const { page, errors } = await pageAt(1440);
  try {
    assert.equal(await page.locator('.model-row').count(), 8);
    await page.locator('[data-mode="code"]').click();
    assert.equal(await page.locator('.model-row').count(), 6);
    assert.match(await page.locator('#route-name').textContent(), /coder/);
    await page.locator('#model-search').fill('no-such-model');
    assert.equal(await page.locator('.model-row').count(), 0);
    assert.equal(await page.locator('#empty-results').isVisible(), true);
    await page.locator('#model-search').press('Escape');
    assert.equal(await page.locator('.model-row').count(), 6);
    await page.getByRole('button', { name: 'Cerebras, sample provider offline', exact: true }).click();
    assert.match(await page.locator('#route-reason').textContent(), /offline/);
    await page.locator('#reset-demo').click();
    await page.locator('#demo').focus();
    await page.keyboard.press('ArrowDown');
    const selected = await page.locator('.model-row[aria-pressed="true"]').getAttribute('aria-label');
    assert.equal(selected, `Inspect ${await page.locator('#route-name').textContent()}`);
    for (const client of ['curl', 'python', 'javascript', 'anthropic']) {
      await page.locator(`[data-client="${client}"]`).click();
      assert.ok((await page.locator('#client-code').textContent()).length > 100);
    }
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.locator('[data-copy="install-command"]').click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'npm i -g @sanketmuchhala1/onerouter');
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});

for (const width of [375, 768, 1440]) {
  test(`layout fits ${width}px viewport and local assets load under /one-router/`, async () => {
    const { page, errors } = await pageAt(width);
    try {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.equal(await page.locator('.route-art').evaluate(el => getComputedStyle(el).borderTopStyle), 'solid');
      assert.equal(await page.locator('.brand img').first().evaluate(img => img.complete && img.naturalWidth > 0), true);
      assert.deepEqual(errors, []);
      if (process.env.CI) {
        await mkdir(fileURLToPath(new URL('../artifacts/', import.meta.url)), { recursive: true });
        await page.screenshot({ path: fileURLToPath(new URL(`../artifacts/website-${width}.png`, import.meta.url)), fullPage: true });
      }
    } finally { await page.close(); }
  });
}

import { expect, test } from '@playwright/test';

/** Hosts a web font would come from if the app did not carry its own. */
const FONT_HOSTS = /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net/;

test('Archivo comes from the app itself, and nothing is asked of a font host', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  await page.goto('/start');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const loaded = await page.evaluate(() =>
    [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family),
  );
  expect(loaded).toContain('Archivo');
  const fonts = requests.filter((url) => url.endsWith('.woff2'));
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true);
  expect(requests.filter((url) => FONT_HOSTS.test(url))).toEqual([]);
});

test('no Archivo face claims a Greek letter, so Greek is set in the device’s font', async ({
  page,
}) => {
  await page.goto('/start');
  await page.evaluate(() => document.fonts.ready);

  // `check` is true when no face covering the text still has to load, so first ask the faces.
  const covering = await page.evaluate(() =>
    [...document.fonts]
      .filter((face) => face.family === 'Archivo')
      .filter((face) => /U\+0?3[7-9A-F][0-9A-F]/i.test(face.unicodeRange))
      .map((face) => face.unicodeRange),
  );
  expect(covering).toEqual([]);
});

test('the fonts are saved for use without a connection', async ({ page }) => {
  await page.goto('/start');
  const worker = await (await page.request.get('/sw.js')).text();

  expect(worker).toMatch(/archivo-latin-wght-normal[\w-]*\.woff2/);
  expect(worker).toMatch(/archivo-latin-ext-wght-normal[\w-]*\.woff2/);
});

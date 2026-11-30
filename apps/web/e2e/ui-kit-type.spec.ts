import { expect, test } from '@playwright/test';

test('Greek kickers are capitals without accents, because the text is marked as Greek', async ({
  page,
}) => {
  await page.goto('/dev/ui');
  const demo = page.locator('[data-demo="Type"]');

  // `innerText` is the text as painted, with `text-transform` applied.
  await expect(demo.getByTestId('kicker-el')).toHaveText('ΠΡΟΠΟΝΗΣΗ ΣΗΜΕΡΑ', {
    useInnerText: true,
  });
  await expect(demo.getByTestId('kicker-en')).toHaveText('TODAY’S SESSION', {
    useInnerText: true,
  });
});

test('long Greek and English titles fit a phone without being cut off', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/dev/ui');
  const demo = page.locator('[data-demo="Type"]');

  for (const id of ['title-en', 'title-el']) {
    const overflow = await demo.getByTestId(id).evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow, id).toBeLessThanOrEqual(1);
  }
});

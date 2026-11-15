import { expect, test } from '@playwright/test';

const demo = '[data-testid="theme-light"] [data-demo="Carousel"]';

test.use({ viewport: { width: 375, height: 667 } });

test('the next slide peeks at the edge, the buttons move one slide and the dot follows', async ({
  page,
}) => {
  await page.goto('/dev/ui');
  const region = page.locator(`${demo} [role="region"]`);
  await expect(region).toBeVisible();
  const slides = region.locator('[aria-roledescription="slide"]');
  const box = await region.boundingBox();
  const second = await slides.nth(1).boundingBox();
  // The second slide starts inside the carousel: part of it shows.
  expect(second && box && second.x < box.x + box.width).toBe(true);

  await region.getByRole('button', { name: 'Next' }).click();
  await expect(region.locator('button[aria-current="true"]')).toHaveAttribute(
    'aria-label',
    '2 of 4',
  );
  await expect(region.getByRole('button', { name: 'Previous' })).toBeEnabled();
});

test('every control is at least 44 px and the arrow keys move the slide', async ({ page }) => {
  await page.goto('/dev/ui');
  const region = page.locator(`${demo} [role="region"]`);
  for (const control of await region.getByRole('button').all()) {
    const size = await control.boundingBox();
    expect(size?.width ?? 0).toBeGreaterThanOrEqual(43.5);
    expect(size?.height ?? 0).toBeGreaterThanOrEqual(43.5);
  }
  await region.locator('[tabindex="0"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(region.locator('button[aria-current="true"]')).toHaveAttribute(
    'aria-label',
    '2 of 4',
  );
});

test('slides that are out of view, with screen-reader-only text, do not widen the page', async ({
  page,
}) => {
  await page.goto('/dev/ui');
  await expect(page.locator(`${demo} [role="region"]`)).toBeVisible();
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

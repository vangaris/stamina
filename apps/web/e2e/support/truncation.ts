import { expect, type Page } from '@playwright/test';

/** One element whose text does not fit where it is drawn. */
interface Clipped {
  element: string;
  text: string;
}

/**
 * Fails when text is cut off or pushed outside the phone screen: the page scrolls sideways, or an
 * element that hides its overflow (clip, ellipsis, line clamp) holds more than it shows. Greek runs
 * about 20 percent longer than English, so this is where a layout that only just fits breaks.
 * Scrollers that are meant to scroll (`data-scroller`, the carousel track) and text for screen
 * readers only (`sr-only`) are left out.
 */
export async function expectNoTruncation(page: Page) {
  // The phone's own width: on a phone `window.innerWidth` grows with a page that overflows, so
  // comparing the page with it would never fail.
  const screenWidth = page.viewportSize()!.width;
  const clipped = await page.evaluate((width): Clipped[] => {
    const found: Clipped[] = [];
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.getAttribute('data-testid') ? `[${el.getAttribute('data-testid')}]` : ''}`;
    const root = document.documentElement;
    if (root.scrollWidth > width + 1) {
      found.push({ element: 'page', text: `scrolls sideways (${root.scrollWidth}px)` });
    }
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('[data-scroller], [aria-roledescription="carousel"]')) continue;
      // Text for screen readers is hidden on purpose (clipped to one pixel), never cut off.
      if (el.matches('.sr-only')) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const hidesX =
        ['hidden', 'clip'].includes(style.overflowX) || style.textOverflow === 'ellipsis';
      const clampsY = style.webkitLineClamp !== 'none' && style.webkitLineClamp !== '';
      const cutX = hidesX && el.scrollWidth > el.clientWidth + 1;
      const cutY = clampsY && el.scrollHeight > el.clientHeight + 1;
      if ((cutX || cutY) && (el.textContent ?? '').trim()) {
        found.push({ element: describe(el), text: (el.textContent ?? '').trim().slice(0, 60) });
      }
    }
    return found;
  }, screenWidth);
  expect(clipped, 'text that is cut off').toEqual([]);
}

import type {} from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';

// Loaded by the unit-test builder through `runnerConfig` (angular.json, ui:test). The builder keeps
// `test.browser.commands` and sets the browser itself (`browsers`, `--browsers`).
//
// Browser commands run in Node with Playwright's page. They stand in for the Chrome DevTools
// Protocol (Chromium only) in Firefox and WebKit (Playwright); Chromium keeps its CDP path. Types:
// testing/browser-commands.d.ts.

/** Real (trusted) mouse input at top-level page coordinates (see testing/pointer.ts). */
const arnMouse: BrowserCommand<[type: 'move' | 'down' | 'up', x: number, y: number]> = async (
  { page },
  type,
  x,
  y,
) => {
  await page.mouse.move(x, y);

  if (type === 'down') {
    await page.mouse.down();
  } else if (type === 'up') {
    await page.mouse.up();
  }
};

/**
 * A real (trusted) click with the middle or the right button at top-level page coordinates, in
 * every engine (the new tab of a middle click is only seen here, by the browser context). Counts
 * and closes the pages opened within a short window whose path is `probePath`: the link's own,
 * unique per call, so a page another test page opened in the same context is neither counted nor
 * closed. The opener is not used: Chromium gives null for a tab a middle click opened. A new page
 * may start at about:blank, so its URL is awaited a moment before it is compared.
 */
const arnClick: BrowserCommand<
  [button: 'middle' | 'right', x: number, y: number, probePath: string],
  { opened: number }
> = async ({ page }, button, x, y, probePath) => {
  const context = page.context();
  const checks: Promise<void>[] = [];
  let opened = 0;

  const isProbe = (url: string): boolean => {
    try {
      return new URL(url).pathname === probePath;
    } catch {
      return false;
    }
  };

  const onPage = (created: typeof page): void => {
    checks.push(
      (async () => {
        if (!isProbe(created.url())) {
          await created
            .waitForURL((url) => isProbe(url.href), { timeout: 1000, waitUntil: 'commit' })
            .catch(() => undefined);
        }

        if (isProbe(created.url())) {
          opened++;
          await created.close().catch(() => undefined);
        }
      })(),
    );
  };

  context.on('page', onPage);

  try {
    await page.mouse.click(x, y, { button });
    await page.waitForTimeout(500);
    await Promise.all(checks);
  } finally {
    context.off('page', onPage);
  }

  return { opened };
};

/** Emulates `prefers-reduced-motion: reduce` on the page and its frames; false clears it. */
const arnReducedMotion: BrowserCommand<[reduce: boolean]> = async ({ page }, reduce) => {
  await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : null });
};

/**
 * Playwright's ARIA snapshot of the element (a selector from `page.elementLocator(el).selector`).
 * Playwright computes it itself; it is not the browser's accessibility tree.
 */
const arnAriaSnapshot: BrowserCommand<[selector: string], string> = ({ iframe }, selector) =>
  iframe.locator(selector).ariaSnapshot();

export default defineConfig({
  test: {
    browser: {
      commands: { arnMouse, arnClick, arnReducedMotion, arnAriaSnapshot },
    },
  },
});

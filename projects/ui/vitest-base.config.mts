import type {} from '@vitest/browser-playwright';
import type { BrowserContext, Page } from 'playwright';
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

/** The start of every probe path (testing/pointer.ts `probePath`). */
const PROBE_PREFIX = '/__arn-middle-click-probe-';

/** How long a new page may take to reach its address after the `page` event (about:blank first). */
const PAGE_URL_TIMEOUT = 5000;

/** What reached a probe path, by path: a tab (closed at once) or a frame's navigation. */
const probeHits = new Map<string, { opened: number; navigated: boolean }>();
const watchedContexts = new WeakSet<BrowserContext>();
const watchedPages = new WeakSet<Page>();

function probeOf(url: string): string | undefined {
  try {
    const { pathname } = new URL(url);

    return pathname.startsWith(PROBE_PREFIX) ? pathname : undefined;
  } catch {
    return undefined;
  }
}

function hitOf(path: string): { opened: number; navigated: boolean } {
  let hit = probeHits.get(path);

  if (!hit) {
    hit = { opened: 0, navigated: false };
    probeHits.set(path, hit);
  }

  return hit;
}

/**
 * Watches the page's browser context once for the run: every page that reaches a probe path is
 * counted under that path and closed, whenever it comes, so a tab that opens after its click has
 * been answered is closed too (measured 2026-12-23: Firefox opened such tabs up to 2.2 s after the
 * click, and a fixed 500 ms window left them open). The opener is not used: Chromium gives null for
 * a tab a middle click opened. Frames of the page that navigate to a probe path are recorded too
 * (WebKit (Playwright) follows the link in its target frame instead of opening a tab).
 */
function watchProbes(page: Page): void {
  const context = page.context();

  if (!watchedContexts.has(context)) {
    watchedContexts.add(context);
    context.on('page', (created) => {
      void (async () => {
        if (probeOf(created.url()) === undefined) {
          await created
            .waitForURL((url) => probeOf(url.href) !== undefined, {
              timeout: PAGE_URL_TIMEOUT,
              waitUntil: 'commit',
            })
            .catch(() => undefined);
        }

        const path = probeOf(created.url());

        if (path !== undefined) {
          hitOf(path).opened++;
          await created.close().catch(() => undefined);
        }
      })();
    });
  }

  if (!watchedPages.has(page)) {
    watchedPages.add(page);
    page.on('framenavigated', (frame) => {
      const path = probeOf(frame.url());

      if (path !== undefined) {
        hitOf(path).navigated = true;
      }
    });
  }
}

/**
 * A real (trusted) click with the middle or the right button at top-level page coordinates, in
 * every engine (the new tab of a middle click is only seen here, by the browser context). What it
 * waits for (testing/pointer.ts `clickWith`), at most `limit` ms:
 * - `followed`: until a page or a frame reaches `probePath`, the link's own path (unique per
 *   call, so a page another test page opened in the same context is not counted);
 * - `blocked`: the whole `limit`, longer than a tab was measured to take to open; answers early
 *   if the link was followed after all;
 * - `none`: nothing, only the click.
 * Pages at a probe path are closed whenever they open (`watchProbes`).
 */
const arnClick: BrowserCommand<
  [
    button: 'middle' | 'right',
    x: number,
    y: number,
    probePath: string,
    wait: 'followed' | 'blocked' | 'none',
    limit: number,
  ],
  { opened: number; navigated: boolean; ms: number }
> = async ({ page }, button, x, y, probePath, wait, limit) => {
  watchProbes(page);

  const start = Date.now();
  const followed = (): boolean => {
    const hit = probeHits.get(probePath);

    return hit !== undefined && (hit.opened > 0 || hit.navigated);
  };

  await page.mouse.click(x, y, { button });

  if (wait !== 'none') {
    while (!followed() && Date.now() - start < limit) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  const hit = probeHits.get(probePath) ?? { opened: 0, navigated: false };

  probeHits.delete(probePath);

  return { opened: hit.opened, navigated: hit.navigated, ms: Date.now() - start };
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

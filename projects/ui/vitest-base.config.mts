import type {} from '@vitest/browser-playwright';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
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

/** How long a new page may take to show which probe it opened for (about:blank first). */
const PAGE_MATCH_TIMEOUT = 5000;

/** A request the probe server got for a probe path, and when. */
interface ProbeRequest {
  path: string;
  at: number;
}

/** A page the browser context opened, and when; `path` once it is known to be a probe's tab. */
interface OpenedPage {
  url: string;
  at: number;
  path: string | undefined;
}

/** The last requests and opened pages, for the diagnosis of a click (kept short). */
const probeRequests: ProbeRequest[] = [];
const openedPages: OpenedPage[] = [];
const KEEP = 200;

function keep<T>(list: T[], item: T): void {
  list.push(item);

  if (list.length > KEEP) {
    list.shift();
  }
}

function probeOf(url: string): string | undefined {
  try {
    const { pathname } = new URL(url);

    return pathname.startsWith(PROBE_PREFIX) ? pathname : undefined;
  } catch {
    return undefined;
  }
}

let probeOrigin: Promise<string> | undefined;

/**
 * The origin of the probe server, started once for the run: a node:http server on 127.0.0.1 at a
 * random port, apart from the Vite server of the tests. It answers every probe path at once with
 * 200 and a short page and records the request; anything else (a favicon) gets 404 and is not
 * recorded. A link is followed when this server gets its unique path, the same proof in every
 * engine. Why not the Vite server: Playwright's `page` event comes only once the server answered,
 * and Chromium turns an empty 404 into chrome-error://chromewebdata/ (CI, Linux, PR #34). Neither
 * the server nor its sockets keep the process alive (unref).
 */
function startProbeServer(): Promise<string> {
  probeOrigin ??= new Promise((resolve, reject) => {
    const server = createServer((request, response) => {
      const path = (request.url ?? '').split('?')[0] ?? '';
      const probe = path.startsWith(PROBE_PREFIX);

      if (probe) {
        keep(probeRequests, { path, at: Date.now() });
      }

      response.writeHead(probe ? 200 : 404, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        connection: 'close',
      });
      response.end('<!doctype html><title>arn probe</title>');
    });

    server.on('connection', (socket) => socket.unref());
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.unref();
      resolve(`http://127.0.0.1:${String((server.address() as AddressInfo).port)}`);
    });
  });

  return probeOrigin;
}

/** The probe server's origin (`startProbeServer`); testing/pointer.ts puts it before the path. */
const arnProbeOrigin: BrowserCommand<[], string> = () => startProbeServer();

/** Probe paths a page's navigation requested: tells a probe's tab apart from any other page. */
const navigatedTo = new WeakMap<Page, string>();
const watchedContexts = new WeakSet<BrowserContext>();
const watchedPages = new WeakSet<Page>();
const framesAt = new Set<string>();

/**
 * Watches the page's browser context once for the run. Every new page is recorded (address and
 * time) and, once it is known to be a probe's tab, counted under that path and closed, whenever
 * it comes, also after its click was answered. A tab is a probe's when its address is a probe
 * path or its navigation requested one: so a tab whose address turned into chrome-error is
 * closed too, and the test page of another worker is never touched. The opener is not used:
 * Chromium gives null for a tab a middle click opened. Frames of the page that navigate to a probe
 * path are recorded too (WebKit (Playwright) follows the link in its target frame, not a tab).
 */
function watchProbes(page: Page): void {
  const context = page.context();

  if (!watchedContexts.has(context)) {
    watchedContexts.add(context);
    context.on('request', (request) => {
      const path = probeOf(request.url());

      if (path !== undefined && request.isNavigationRequest()) {
        try {
          navigatedTo.set(request.frame().page(), path);
        } catch {
          // A request without a frame (a service worker): not a tab
        }
      }
    });
    context.on('page', (created) => {
      const opened: OpenedPage = { url: created.url(), at: Date.now(), path: undefined };

      keep(openedPages, opened);
      void (async () => {
        const until = Date.now() + PAGE_MATCH_TIMEOUT;

        while (!created.isClosed()) {
          opened.url = created.url();
          opened.path = probeOf(opened.url) ?? navigatedTo.get(created);

          if (opened.path !== undefined || Date.now() >= until) {
            break;
          }

          await new Promise((resolve) => setTimeout(resolve, 10));
        }

        if (opened.path !== undefined) {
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
        framesAt.add(path);
      }
    });
  }
}

/** What arnClick saw for its path since the click, in words, for a failed expectation. */
function diagnose(path: string, start: number): string {
  const since = (at: number): string => `+${String(at - start)}ms`;
  const requests = probeRequests
    .filter((request) => request.at >= start)
    .map(
      (request) => `${request.path === path ? '(this) ' : ''}${request.path} ${since(request.at)}`,
    );
  const pages = openedPages
    .filter((opened) => opened.at >= start)
    .map((opened) => `${opened.url} ${since(opened.at)}${opened.path === path ? ' (this)' : ''}`);

  return (
    `probe server requests since the click: ${requests.join(', ') || 'none'}; ` +
    `new pages in the context since the click: ${pages.join(', ') || 'none'}`
  );
}

/**
 * A real (trusted) click with the middle or the right button at top-level page coordinates, in
 * every engine (the new tab of a middle click is only seen here, by the browser context). Followed
 * means the probe server got `probePath`, the link's own path (unique per call). What it waits
 * for (testing/pointer.ts `clickWith`), at most `limit` ms:
 * - `followed`: until the probe server got the path, then until its tab (Chromium, Firefox) or its
 *   target frame (WebKit (Playwright)) is seen, for the tab count;
 * - `blocked`: the whole `limit`, longer than a request was measured to take; answers early if
 *   the link was followed after all;
 * - `none`: nothing, only the click.
 * Pages of a probe are closed whenever they open (`watchProbes`).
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
  { requested: boolean; opened: number; navigated: boolean; ms: number; diagnosis: string }
> = async ({ page }, button, x, y, probePath, wait, limit) => {
  watchProbes(page);
  await startProbeServer();

  const start = Date.now();
  const requested = (): boolean => probeRequests.some((request) => request.path === probePath);
  const opened = (): number =>
    openedPages.filter((created) => created.path === probePath && created.at >= start).length;
  const navigated = (): boolean => framesAt.has(probePath);
  const sleep = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 10));

  await page.mouse.click(x, y, { button });

  if (wait !== 'none') {
    while (!requested() && Date.now() - start < limit) {
      await sleep();
    }
  }

  if (wait === 'followed' && requested()) {
    while (opened() === 0 && !navigated() && Date.now() - start < limit) {
      await sleep();
    }
  }

  const result = {
    requested: requested(),
    opened: opened(),
    navigated: navigated(),
    ms: Date.now() - start,
    diagnosis: diagnose(probePath, start),
  };

  framesAt.delete(probePath);

  return result;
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
      commands: { arnMouse, arnClick, arnProbeOrigin, arnReducedMotion, arnAriaSnapshot },
    },
  },
});

import type { CDPSession } from '@vitest/browser-playwright';
import { cdp, commands } from 'vitest/browser';
import { isChromium } from './browser';

// Used in tests only; not exported from any entry point. Real (trusted) mouse input, for states a
// synthetic event cannot reach (:active, a disabled button): through the Chrome DevTools Protocol
// in Chromium, through Playwright's page.mouse (the arnMouse browser command) in Firefox and
// WebKit (Playwright).

/**
 * A point of the element in the coordinates of the top-level page (the test runs in a frame):
 * `across` of its width from the left edge, its vertical middle. The center by default.
 */
function pagePoint(element: Element, across = 0.5): { x: number; y: number } {
  const rect = element.getBoundingClientRect();
  let x = rect.left + rect.width * across;
  let y = rect.top + rect.height / 2;
  let view: Window | null = element.ownerDocument.defaultView;

  while (view?.frameElement) {
    const frame = view.frameElement.getBoundingClientRect();
    const scale = frame.width / view.innerWidth;

    x = frame.left + view.frameElement.clientLeft + x * scale;
    y = frame.top + view.frameElement.clientTop + y * scale;
    view = view.parent;
  }

  return { x, y };
}

// The Playwright provider's session (Chromium): `send` speaks the DevTools Protocol
const session = (): CDPSession => cdp();

type MouseType = 'mouseMoved' | 'mousePressed' | 'mouseReleased';

const COMMAND_TYPE = { mouseMoved: 'move', mousePressed: 'down', mouseReleased: 'up' } as const;

/**
 * Where these helpers last put the mouse and whether they left its primary button down, so
 * `parkPointer` releases only a button that is down, where it is: no stray mouseup before every
 * test. A press through userEvent is released by userEvent itself.
 */
const last = { x: 0, y: 0 };
let pressed = false;

/**
 * `held`: a move with the primary button down (a drag). Playwright's page.mouse keeps the button
 * state itself; the DevTools Protocol takes it with every event.
 */
async function mouseAt(type: MouseType, x: number, y: number, held = false): Promise<void> {
  last.x = x;
  last.y = y;

  if (type !== 'mouseMoved') {
    pressed = type === 'mousePressed';
  }

  if (!isChromium) {
    await commands.arnMouse(COMMAND_TYPE[type], x, y);

    return;
  }

  await session().send('Input.dispatchMouseEvent', {
    type,
    x,
    y,
    button: type === 'mouseMoved' && !held ? 'none' : 'left',
    buttons: type === 'mousePressed' || held ? 1 : 0,
    clickCount: type === 'mouseMoved' ? 0 : 1,
  });
}

async function mouse(type: MouseType, element: Element): Promise<void> {
  const { x, y } = pagePoint(element);

  await mouseAt(type, x, y);
}

/** Moves the mouse onto the element and presses the primary button; resolves the release. */
export async function pressAndHold(element: Element): Promise<() => Promise<void>> {
  await mouse('mouseMoved', element);
  await mouse('mousePressed', element);

  return async () => {
    await mouse('mouseReleased', element);
  };
}

/** Moves the mouse onto the element (real :hover). */
export async function moveOnto(element: Element): Promise<void> {
  await mouse('mouseMoved', element);
}

/**
 * Drags across the element with the primary button: presses near its start edge, moves to near
 * its end edge with the button down and releases there (a text selection, in a left-to-right
 * line). The press and the release are on the element, so a click follows. The button is
 * released even if the move fails, so it is never left down for the next test.
 */
export async function dragAcross(element: Element): Promise<void> {
  const start = pagePoint(element, 0.02);
  const end = pagePoint(element, 0.98);

  await mouseAt('mouseMoved', start.x, start.y);
  await mouseAt('mousePressed', start.x, start.y);

  try {
    await mouseAt('mouseMoved', end.x, end.y, true);
  } finally {
    await mouseAt('mouseReleased', end.x, end.y);
  }
}

/** The id of the element `parkPointer` leaves the mouse on. */
export const PARK_ID = 'arn-pointer-park';

/**
 * The park spot: a 1px fixed element in the bottom-right corner of the viewport, above everything
 * but the top layer, so no test content under that pixel can get :hover however long, wide or
 * scrolled the page is (the top layer, a CDK overlay for one, and a later element of the same
 * z-index can still cover it). Not outside the viewport: the test frame fills the page's viewport
 * (800x600), and in Firefox a mouse that leaves the viewport of one page broke real :hover in the
 * page of another worker running at the same time (measured, two workers).
 */
function parkSpot(doc: Document): HTMLElement {
  let spot = doc.getElementById(PARK_ID);

  if (!spot) {
    spot = doc.createElement('div');
    spot.id = PARK_ID;
    spot.setAttribute('aria-hidden', 'true');
    spot.style.cssText =
      'position: fixed; inset: auto 0 0 auto; inline-size: 1px; block-size: 1px; margin: 0; ' +
      'padding: 0; border: 0; z-index: 2147483647; pointer-events: auto; background: transparent;';
  }

  // Added once and never moved: re-appending it before every test made Chromium's Tab start after
  // it (tabFocusesLinks turned false in badge.spec)
  if (!spot.isConnected) {
    doc.body.appendChild(spot);
  }

  return spot;
}

/**
 * Releases the primary button if these helpers left it down and moves the mouse onto the park
 * spot (`parkSpot`), so no test content stays :hover or :active. The test files share a page and
 * its mouse (the unit-test builder runs Vitest with `isolate: false`), so a test or a file before
 * can leave the mouse on the spot where the next one renders; the test setup parks it before
 * every test.
 */
export async function parkPointer(doc: Document): Promise<void> {
  const spot = parkSpot(doc);

  // Released where it was pressed, before the move: the element it was pressed on gets the mouseup
  // (Firefox kept :active after a release elsewhere, outside the viewport)
  if (pressed) {
    await mouseAt('mouseReleased', last.x, last.y);
  }

  await mouse('mouseMoved', spot);
}

/** A random part per test page, so two workers sharing a browser context never make the same path. */
const PROBE_RUN = Math.random().toString(36).slice(2, 8);
let probeCount = 0;

/**
 * A same-origin path no server page answers, unique per call: a link's `href` for `clickWith`, so
 * the tab its middle click opens is told apart from any other (and never loads the test page).
 */
export function probePath(): string {
  probeCount++;

  return `/__arn-middle-click-probe-${PROBE_RUN}-${String(probeCount)}`;
}

/**
 * A real (trusted) click with the middle or the right button on the element's center, in every
 * engine (the arnClick browser command). Resolves how many pages opened at `path` (the link's
 * `href`, from `probePath`); those pages are closed. The click is atomic: no button is left down.
 */
export async function clickWith(
  element: Element,
  button: 'middle' | 'right',
  path: string,
): Promise<{ opened: number }> {
  const { x, y } = pagePoint(element);

  return commands.arnClick(button, x, y, path);
}

/** Whether the frame's document reached `path` within `timeout` ms (polled). */
async function framePathReached(
  frame: HTMLIFrameElement,
  path: string,
  timeout: number,
): Promise<boolean> {
  const until = Date.now() + timeout;

  for (;;) {
    let reached = false;

    try {
      reached = frame.contentWindow?.location.pathname === path;
    } catch {
      // Not readable yet (mid-navigation): try again
    }

    if (reached || Date.now() >= until) {
      return reached;
    }

    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

/** What a real middle click on a link did (`middleClickLink`). */
export interface MiddleClickResult {
  /** Tabs opened at the link's address (Chromium and Firefox open one). */
  opened: number;
  /** The link's target frame went to its address (WebKit (Playwright) follows the target). */
  navigated: boolean;
  /** The browser carried out the link's default action, in either way. */
  followed: boolean;
  /** The trusted auxclick (button 1) of the link, if one came. */
  auxclick: MouseEvent | undefined;
}

/**
 * Gives a link a fresh `probePath` href and a target, a hidden named frame made for this click,
 * then middle-clicks it for real. Measured (Playwright): Chromium and Firefox open a tab whatever
 * the target; WebKit opens no tab and follows the link in its target, which by default is the test
 * frame itself (the run would lose its page), hence the frame. Only an auxclick comes, no click.
 *
 * The auxclick's defaultPrevented is read only after the click has resolved: the window capture
 * listener that stores it runs before the link's own listeners. The frame is removed afterwards.
 */
export async function middleClickLink(link: HTMLElement): Promise<MiddleClickResult> {
  const doc = link.ownerDocument;
  const view = doc.defaultView;
  const path = probePath();
  const frame = doc.createElement('iframe');
  let auxclick: MouseEvent | undefined;
  const store = (event: Event): void => {
    if (event instanceof MouseEvent && event.button === 1) {
      auxclick = event;
    }
  };

  frame.name = `arn-middle-click-frame${path.replaceAll('/', '-')}`;
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText =
    'position: fixed; inset: 0 auto auto 0; inline-size: 1px; block-size: 1px; border: 0; ' +
    'opacity: 0; pointer-events: none;';
  doc.body.appendChild(frame);
  link.setAttribute('href', path);
  link.setAttribute('target', frame.name);
  view?.addEventListener('auxclick', store, { capture: true });

  try {
    const { opened } = await clickWith(link, 'middle', path);
    const navigated = await framePathReached(frame, path, 500);

    return { opened, navigated, followed: opened > 0 || navigated, auxclick };
  } finally {
    view?.removeEventListener('auxclick', store, { capture: true });
    link.removeAttribute('target');
    frame.remove();
  }
}

/** Moves the mouse below the element, off it, so its :hover ends. */
export async function moveOff(element: Element): Promise<void> {
  const { x, y } = pagePoint(element);
  const { height } = element.getBoundingClientRect();

  await mouseAt('mouseMoved', x, y + height * 4);
}

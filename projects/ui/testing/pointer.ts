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

/** Moves the mouse below the element, off it, so its :hover ends. */
export async function moveOff(element: Element): Promise<void> {
  const { x, y } = pagePoint(element);
  const { height } = element.getBoundingClientRect();

  await mouseAt('mouseMoved', x, y + height * 4);
}

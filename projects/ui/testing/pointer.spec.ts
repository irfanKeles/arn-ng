import { moveOnto, PARK_ID, parkPointer, pressAndHold } from './pointer';

// The test files share a page and its real mouse (Vitest runs with `isolate: false`): a mouse left
// on an element by one test or file turned the next one's resting colors into hover colors (PR #21
// CI, Firefox and WebKit). The setup parks the mouse before every test (test-setup.ts).

/** Two frames: time for the engine to update :hover after a move or a layout change. */
async function frames(): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => {
        resolve();
      }),
    );
  }
}

/** The elements under the mouse other than html, body and the park spot. */
function hovered(): string[] {
  return [...document.querySelectorAll(':hover')]
    .filter((element) => !element.matches(`html, body, #${PARK_ID}`))
    .map((element) => element.tagName.toLowerCase());
}

/** A block that fills the viewport's width and runs far below it. */
function longBlock(): HTMLElement {
  const block = document.createElement('div');

  block.style.cssText = 'display: block; inline-size: 100%; block-size: 5000px;';
  document.body.appendChild(block);

  return block;
}

/** An element over the whole viewport, whatever the scroll (a high z-index, below the spot's). */
function cover(): HTMLElement {
  const element = document.createElement('div');

  element.style.cssText = 'position: fixed; inset: 0; z-index: 100000;';
  document.body.appendChild(element);

  return element;
}

describe('parkPointer', () => {
  const added: HTMLElement[] = [];

  function add(element: HTMLElement): HTMLElement {
    added.push(element);

    return element;
  }

  // No parking here: the setup's own parking before the next test is what the last test checks
  afterEach(() => {
    added.splice(0).forEach((element) => {
      element.remove();
    });
    scrollTo(0, 0);
  });

  it('parks on a 1px spot in the bottom-right corner of the viewport, above the content', async () => {
    add(cover());
    await parkPointer(document);

    const spot = document.getElementById(PARK_ID);
    const rect = spot?.getBoundingClientRect();

    expect([
      rect?.width,
      rect?.height,
      rect?.right,
      rect?.bottom,
      document.elementFromPoint(innerWidth - 1, innerHeight - 1) === spot,
      spot?.matches(':hover'),
      spot?.getAttribute('aria-hidden'),
    ]).toEqual([1, 1, innerWidth, innerHeight, true, true, 'true']);
  });

  it('ends the hover of an element that fills the viewport, also on a long scrolled page', async () => {
    const block = add(longBlock());
    const overlay = add(cover());

    scrollTo(0, 2000);
    await moveOnto(overlay);
    await frames();

    expect(overlay.matches(':hover')).toBe(true);

    await parkPointer(document);
    await frames();

    expect([block.matches(':hover'), overlay.matches(':hover'), hovered()]).toEqual([
      false,
      false,
      [],
    ]);
  });

  it('an element added under the old spot after parking does not get :hover', async () => {
    const first = add(cover());

    await moveOnto(first);
    await frames();
    await parkPointer(document);
    first.remove();

    const next = add(cover());
    const block = add(longBlock());

    await frames();

    expect([next.matches(':hover'), block.matches(':hover'), hovered()]).toEqual([
      false,
      false,
      [],
    ]);
  });

  it('releases a button left down: the next move has no button and nothing is :active', async () => {
    const target = add(cover());
    let buttons = -1;

    target.addEventListener('mousemove', (event) => (buttons = event.buttons));
    await pressAndHold(target); // the release is never called
    await parkPointer(document);
    await moveOnto(target);
    await frames();

    expect([
      buttons,
      target.matches(':active'),
      document.querySelectorAll(':active').length,
    ]).toEqual([0, false, 0]);
  });

  describe('in the test setup, before every test', () => {
    it('(a test that leaves the mouse on an element)', async () => {
      const left = add(cover());

      await moveOnto(left);
      await frames();

      expect(left.matches(':hover')).toBe(true);
    });

    it('the next test starts with nothing under the mouse', async () => {
      const block = add(longBlock());
      const overlay = add(cover());

      await frames();

      expect([block.matches(':hover'), overlay.matches(':hover'), hovered()]).toEqual([
        false,
        false,
        [],
      ]);
    });
  });
});

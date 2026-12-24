import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
  at,
  FormContent,
  frames,
  NestedContent,
  overlayContainer,
  overlayPanes,
  overlayProbes,
  OverlayTrigger,
  pressEscape,
  query,
  resetOverlayProbes,
  settle,
} from '../../../testing/overlay';
import { ArnConfigDirective } from '../config/config.directive';
import type { ArnDirection } from '../config/config.types';
import type { ArnOverlayRef } from './overlay-ref';
import type { ArnOverlayClosed, ArnOverlayPreset } from './overlay.types';

@Component({
  imports: [ArnConfigDirective, OverlayTrigger],
  templateUrl: './overlay.scroll.spec.host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly direction = signal<ArnDirection | undefined>(undefined);
  readonly shown = signal(true);
  readonly trigger = viewChild.required(OverlayTrigger);
}

const SCROLLER = 'overflow: auto; position: absolute; inset: 100px auto auto 100px;';
const BOX = `${SCROLLER} inline-size: 300px; block-size: 200px;`;
/** Room around the origin, so that the container scrolls both ways. */
const ROOM =
  'inline-size: 1200px; block-size: 1200px; padding: 80px 100px; box-sizing: border-box;';
const ONE = `<div class="outer" style="${BOX}"><div class="cell" style="${ROOM}"></div></div>`;

/** A table with a sticky header and first column; the origin goes into the body cell. */
const TABLE = `<div class="outer" style="${BOX}"><table style="border-spacing: 0; inline-size: 1200px">
  <thead><tr>${'<th class="head" style="position: sticky; top: 0; z-index: 2; block-size: 40px; min-inline-size: 90px; padding: 0; background: #ddd"></th>'.repeat(8)}</tr></thead>
  <tbody>${`<tr><th class="column" style="position: sticky; left: 0; z-index: 1; min-inline-size: 90px; padding: 0; background: #ddd"></th>${'<td style="block-size: 40px; padding: 0"></td>'.repeat(7)}</tr>`.repeat(30)}</tbody>
</table></div>`;

describe('ArnOverlayService: scrolling', () => {
  let fixture: ComponentFixture<Host>;
  let trigger: OverlayTrigger;
  let button: HTMLButtonElement;
  let stage: HTMLElement;

  const pane = (index = -1): HTMLElement => at(overlayPanes(), index);
  const find = (selector: string): HTMLElement => query(stage, selector);

  /** Puts the origin into `cell` (by default the `.cell` of the markup). */
  function build(markup: string, cell?: () => Element): void {
    stage.innerHTML = markup;
    (cell?.() ?? find('.cell')).appendChild(fixture.nativeElement as HTMLElement);
  }

  function buildTable(): void {
    build(TABLE, () => at(Array.from(stage.querySelectorAll('tbody tr:nth-child(3) td')), 0));
    button.style.cssText = 'display: block; block-size: 32px; inline-size: 60px; padding: 0';
  }

  async function open(...args: Parameters<OverlayTrigger['open']>): Promise<ArnOverlayRef<string>> {
    button.focus({ preventScroll: true });
    const ref = trigger.open(...args);
    await settle(fixture);
    await frames();
    return ref;
  }

  async function scroll(element: Element, top: number, left = 0): Promise<void> {
    element.scrollTo({ top, left, behavior: 'instant' });
    await frames();
  }

  /** The panel sits right below the origin, its start edge on the origin's. */
  function expectAttached(edge: 'left' | 'right' = 'left'): void {
    const origin = button.getBoundingClientRect();
    const panel = pane().getBoundingClientRect();

    expect(Math.abs(panel.top - origin.bottom - 4)).toBeLessThan(1);
    expect(Math.abs(panel[edge] - origin[edge])).toBeLessThan(1);
  }

  async function expectHidden(ref: ArnOverlayRef<string>): Promise<void> {
    expect(ref.state()).toBe('closed');
    expect(await ref.closed).toStrictEqual({
      reason: 'origin-hidden',
    } satisfies ArnOverlayClosed<string>);
  }

  beforeEach(() => {
    resetOverlayProbes();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    trigger = fixture.componentInstance.trigger();
    button = trigger.button().nativeElement;
    stage = document.createElement('div');
    document.body.appendChild(stage);
  });

  afterEach(() => {
    fixture.destroy();
    stage.remove();
    window.scrollTo(0, 0);
    expect(overlayContainer().childElementCount).toBe(0);
  });

  describe('follows the origin', () => {
    it('in a container that scrolls down and sideways', async () => {
      build(ONE);
      const ref = await open('dropdown');
      const before = pane().getBoundingClientRect();

      await scroll(find('.outer'), 40, 50);

      expectAttached();
      expect(Math.round(before.top - pane().getBoundingClientRect().top)).toBe(40);
      expect(Math.round(before.left - pane().getBoundingClientRect().left)).toBe(50);
      expect(ref.state()).toBe('open');
    });

    it('when either of two nested containers scrolls', async () => {
      build(`<div class="outer" style="${SCROLLER} inline-size: 400px; block-size: 300px">
        <div style="block-size: 900px; padding-block-start: 60px">
          <div class="inner" style="overflow: auto; inline-size: 300px; block-size: 200px">
            <div class="cell" style="${ROOM}"></div>
          </div>
        </div>
      </div>`);
      await open('dropdown');

      await scroll(find('.inner'), 30);
      expectAttached();
      await scroll(find('.outer'), 50);
      expectAttached();
    });

    it('when the page scrolls', async () => {
      build(`<div class="cell" style="padding-block: 300px 3000px"></div>`);
      await open('dropdown');

      await scroll(document.documentElement, 120);

      expect(window.scrollY).toBe(120);
      expectAttached();
    });

    it('in RTL', async () => {
      fixture.componentInstance.direction.set('rtl');
      build(
        `<div class="outer" dir="rtl" style="${BOX}"><div class="cell" style="${ROOM}"></div></div>`,
      );
      await open('dropdown');
      await scroll(find('.outer'), 30, -40);

      expect(find('.outer').scrollLeft).toBe(-40);
      expectAttached('right');
    });

    it('in the scrolling body of a modal', async () => {
      build('<div class="cell"></div>');
      await open('modal', {}, NestedContent);
      const inner = at(overlayProbes.triggers, -1);
      const body = pane().firstElementChild as HTMLElement;

      body.style.cssText = 'display: block; overflow: auto; block-size: 200px; inline-size: 300px';
      (body.firstElementChild as HTMLElement).style.cssText =
        'display: block; padding-block: 80px 900px';
      button = inner.button().nativeElement;
      inner.open('dropdown');
      await settle(fixture);
      await scroll(body, 40);

      expect(body.scrollTop).toBe(40);
      expectAttached();
    });

    it('in a shadow root, and in a container around the slot it is assigned to', async () => {
      stage.innerHTML = '<div class="host"></div><div class="slotted"></div>';
      const inShadow = find('.host').attachShadow({ mode: 'open' });

      inShadow.innerHTML = ONE;
      inShadow.querySelector('.cell')?.appendChild(fixture.nativeElement as HTMLElement);
      const first = await open('dropdown');
      const scroller = query(inShadow, '.outer');

      await scroll(scroller, 40);
      expectAttached();
      await scroll(scroller, 400);
      await expectHidden(first);

      const slotted = find('.slotted');
      const aroundSlot = slotted.attachShadow({ mode: 'open' });

      aroundSlot.innerHTML = ONE.replace('></div></div>', '><slot></slot></div></div>');
      slotted.appendChild(fixture.nativeElement as HTMLElement);
      const second = await open('dropdown');

      await scroll(query(aroundSlot, '.outer'), 40);
      expectAttached();
      await scroll(query(aroundSlot, '.outer'), 400);
      await expectHidden(second);
    });
  });

  describe('closes when the origin is out of sight', () => {
    for (const preset of ['dropdown', 'tooltip'] satisfies ArnOverlayPreset[]) {
      it(`${preset}: scrolled out of a container, down and sideways`, async () => {
        build(ONE);
        const down = await open(preset);

        await scroll(find('.outer'), 400);
        await expectHidden(down);

        await scroll(find('.outer'), 0);
        const sideways = await open(preset);

        await scroll(find('.outer'), 0, 600);
        await expectHidden(sideways);
      });

      it(`${preset}: scrolled out of the page`, async () => {
        build(`<div class="cell" style="padding-block: 200px 3000px"></div>`);
        const ref = await open(preset);

        await scroll(document.documentElement, 1000);
        await expectHidden(ref);
      });
    }

    it('stays open while a part of the origin is visible, closes when it only touches the edge', async () => {
      build(ONE);
      const ref = await open('dropdown');
      const outer = find('.outer');
      const bottom = button.getBoundingClientRect().bottom - outer.getBoundingClientRect().top;

      button.style.blockSize = '30px';
      await scroll(outer, Math.floor(bottom) - 6);
      expect(ref.state()).toBe('open');

      const rest = button.getBoundingClientRect().bottom - outer.getBoundingClientRect().top;

      await scroll(outer, outer.scrollTop + Math.ceil(rest));
      await expectHidden(ref);
    });

    it('in RTL, scrolled out sideways', async () => {
      fixture.componentInstance.direction.set('rtl');
      build(
        `<div class="outer" dir="rtl" style="${BOX}"><div class="cell" style="${ROOM}"></div></div>`,
      );
      const ref = await open('dropdown');

      await scroll(find('.outer'), 0, -600);
      await expectHidden(ref);
    });

    it('opened while the origin is out of sight: it does not close at once', async () => {
      build(ONE);
      await scroll(find('.outer'), 400);
      const ref = await open('dropdown');

      expect(ref.state()).toBe('open');
      await scroll(find('.outer'), 0);
      expect(ref.state()).toBe('open');
      await scroll(find('.outer'), 400);
      await expectHidden(ref);
    });

    it('returns focus without scrolling the container back', async () => {
      build(ONE);
      const ref = await open('dropdown', { autoFocus: true });

      expect(pane().contains(document.activeElement)).toBe(true);
      await scroll(find('.outer'), 400);

      await expectHidden(ref);
      expect(document.activeElement).toBe(button);
      expect(find('.outer').scrollTop).toBe(400);
    });

    it('leaves focus alone when it is elsewhere', async () => {
      build(`${ONE}<button class="other" style="position: fixed; inset: 0 auto auto 0">x</button>`);
      const ref = await open('dropdown');

      find('.other').focus();
      await scroll(find('.outer'), 400);

      await expectHidden(ref);
      expect(document.activeElement).toBe(find('.other'));
    });

    it('does not wait for the exit animation', async () => {
      const style = document.createElement('style');

      style.textContent =
        '@keyframes arn-out { to { opacity: 0 } } .slow[data-state=closed] { animation: arn-out 5s }';
      document.head.appendChild(style);
      build(ONE);
      const ref = await open('dropdown', { panelClass: 'slow' });

      await scroll(find('.outer'), 400);
      style.remove();
      await expectHidden(ref);
    });
  });

  describe('sticky header and column', () => {
    beforeEach(buildTable);

    it('closes when the origin is completely under the sticky header, not while a part shows', async () => {
      const ref = await open('dropdown');
      const outer = find('.outer');
      const top = (): number =>
        button.getBoundingClientRect().top - find('.head').getBoundingClientRect().top;

      await scroll(outer, top() - 20);
      expect(ref.state()).toBe('open');
      expectAttached();
      await scroll(outer, outer.scrollTop + top() - 4);

      // Still inside the container, only covered
      expect(top()).toBeGreaterThan(0);
      await expectHidden(ref);
    });

    it('closes when the origin is completely under the sticky column', async () => {
      const ref = await open('dropdown');
      const left = (): number =>
        button.getBoundingClientRect().left - find('.column').getBoundingClientRect().left;

      await scroll(find('.outer'), 0, left() - find('.column').offsetWidth + 20);
      expect(ref.state()).toBe('open');
      await scroll(find('.outer'), 0, find('.outer').scrollLeft + left() - 10);

      expect(left()).toBeGreaterThan(0);
      await expectHidden(ref);
    });

    it('an origin in the sticky header or column does not move and its panel stays', async () => {
      find('.head:nth-child(2)').appendChild(fixture.nativeElement as HTMLElement);
      const head = await open('dropdown');

      await scroll(find('.outer'), 300);
      expect(head.state()).toBe('open');
      expectAttached();
      head.close();

      find('.outer').scrollTop = 0;
      find('tbody tr:nth-child(3) .column').appendChild(fixture.nativeElement as HTMLElement);
      const column = await open('dropdown');

      await scroll(find('.outer'), 0, 500);
      expect(column.state()).toBe('open');
      expectAttached();
    });

    it('a sticky element inside a panel over the origin does not count', async () => {
      const ref = await open('dropdown');
      const cover = document.createElement('div');

      cover.style.cssText =
        'position: sticky; inset-block-start: 0; block-size: 300px; inline-size: 300px';
      pane().style.marginBlockStart = '-100px';
      pane().replaceChildren(cover);
      await scroll(find('.outer'), 10);

      expect(ref.state()).toBe('open');
    });

    it('an origin that takes no pointer events is not taken for covered', async () => {
      const ref = await open('dropdown');

      button.style.pointerEvents = 'none';
      await scroll(find('.outer'), 10);

      expect(ref.state()).toBe('open');
    });
  });

  describe('what keeps a panel open while its origin is out of sight', () => {
    const input = (): HTMLInputElement => query(pane(), 'input') as HTMLInputElement;
    const elsewhere =
      '<button class="other" style="position: fixed; inset: 0 auto auto 0">x</button>';
    const page = `<div class="cell" style="padding-block: 200px 3000px"></div>${elsewhere}`;
    const place = (index = -1): number[] => {
      const { left, top } = pane(index).getBoundingClientRect();

      return [Math.round(left), Math.round(top)];
    };
    const leave = async (): Promise<void> => {
      find('.other').focus();
      await frames();
    };

    for (const [kind, markup] of [
      ['a container', ONE + elsewhere],
      ['the page', page],
    ] as const) {
      const scroller = (): Element =>
        kind === 'the page' ? document.documentElement : find('.outer');

      it(`popover nothing was changed in: scrolling ${kind} closes it, also with focus inside`, async () => {
        build(markup);
        const ref = await open('popover', {}, FormContent);

        expect(document.activeElement).toBe(input());
        await scroll(scroller(), 1000);

        await expectHidden(ref);
        expect(document.activeElement).toBe(button);
        expect(scroller().scrollTop).toBe(1000);
      });

      it(`popover something was typed in: scrolling ${kind} leaves it where it was, with the text, and follows again`, async () => {
        build(markup);
        const ref = await open('popover', {}, FormContent);

        await userEvent.type(input(), 'typed');
        await scroll(scroller(), 10);
        const last = place();

        await scroll(scroller(), 1000);
        expect(ref.state()).toBe('open');
        expect(input().value).toBe('typed');
        expect(place()).toEqual(last);

        // The other ways a panel is placed again
        ref.updatePosition();
        window.dispatchEvent(new Event('resize'));
        await frames();
        await scroll(scroller(), 900);
        expect(place()).toEqual(last);

        await scroll(scroller(), 20);
        expectAttachedBelow();
      });

      it(`popover something was typed in, ${kind} scrolled: focus leaving closes it`, async () => {
        build(markup);
        const ref = await open('popover', {}, FormContent);

        await userEvent.type(input(), 'typed');
        await scroll(scroller(), 1000);
        // Moving inside is not leaving
        query(pane(), 'button').focus();
        await frames();
        expect(ref.state()).toBe('open');

        await leave();
        await expectHidden(ref);
        expect(document.activeElement).toBe(find('.other'));
      });
    }

    it('a value set from code is not a change by the user', async () => {
      build(ONE);
      const ref = await open('popover', {}, FormContent);

      input().value = 'from code';
      await scroll(find('.outer'), 1000);
      await expectHidden(ref);
    });

    it('typing outside the panel is not a change in it', async () => {
      build(`${ONE}<input class="other" style="position: fixed; inset: 0 auto auto 0">`);
      const ref = await open('popover', {}, FormContent);

      find('.other').focus();
      await userEvent.keyboard('x');
      await scroll(find('.outer'), 1000);
      await expectHidden(ref);
    });

    it('a change in a shadow root in the panel counts', async () => {
      build(ONE);
      const ref = await open('popover', {}, FormContent);
      const root = query(pane(), '.list').attachShadow({ mode: 'open' });

      root.innerHTML = '<input type="checkbox">';
      query(root, 'input').click();
      await scroll(find('.outer'), 1000);

      expect(ref.state()).toBe('open');
    });

    it('a change event without an input event counts', async () => {
      build(ONE);
      const ref = await open('popover', {}, FormContent);

      input().dispatchEvent(new Event('change', { bubbles: true }));
      await scroll(find('.outer'), 1000);

      expect(ref.state()).toBe('open');
    });

    it('a change in an overlay opened from the panel counts', async () => {
      build(ONE + elsewhere);
      const ref = await open('popover', {}, NestedContent);
      const inner = at(overlayProbes.triggers, -1).open(
        'dropdown',
        { autoFocus: true },
        FormContent,
      );

      await settle(fixture);
      await userEvent.type(input(), 'x');
      const last = place(0);

      await scroll(find('.outer'), 1000);
      expect(ref.state()).toBe('open');
      expect(inner.state()).toBe('open');
      expect(place(0)).toEqual(last);

      inner.close();
      await frames();
      expect(ref.state()).toBe('open');
      await leave();
      await expectHidden(ref);
    });

    it('a changed popover under a sticky header does not leave the table', async () => {
      buildTable();
      const ref = await open('popover', {}, FormContent);

      await userEvent.type(input(), 'x');
      const last = place();
      const covered =
        button.getBoundingClientRect().top - find('.head').getBoundingClientRect().top - 4;

      await scroll(find('.outer'), covered);
      expect(ref.state()).toBe('open');
      expect(place()).toEqual(last);
      await scroll(find('.outer'), 0);
      expectAttachedBelow();
    });

    it('an origin larger than its container is in sight although its middle and edges are not', async () => {
      build(ONE);
      button.style.cssText = 'display: block; block-size: 700px; inline-size: 60px';
      const ref = await open('popover', { side: 'end' }, FormContent);

      await userEvent.type(input(), 'x');
      const top = at(place(), 1);

      await scroll(find('.outer'), 550);

      expect(ref.state()).toBe('open');
      // Followed up to the edge of the viewport, not left behind
      expect(at(place(), 1)).toBeLessThan(top);
      expect(at(place(), 1)).toBeLessThan(20);
    });

    it('an origin that a modal <dialog> above made inert is in sight: the panel follows it', async () => {
      build(ONE);
      const ref = await open('dropdown');
      const dialog = document.createElement('dialog');

      stage.appendChild(dialog);
      dialog.showModal();
      await scroll(find('.outer'), 40);
      expectAttached();
      expect(ref.state()).toBe('open');
      ref.close();
    });

    it('focus leaving while the origin is back in sight closes nothing', async () => {
      build(ONE + elsewhere);
      const ref = await open('popover', {}, FormContent);

      await userEvent.type(input(), 'x');
      await scroll(find('.outer'), 1000);
      await scroll(find('.outer'), 0);
      await leave();

      expect(ref.state()).toBe('open');
      expectAttachedBelow();
    });

    it('dropdown with focus in a text field: the page leaves it where it was, until focus leaves', async () => {
      build(page);
      const ref = await open('dropdown', { autoFocus: true }, FormContent);

      expect(document.activeElement).toBe(input());
      const last = place();

      await scroll(document.documentElement, 1000);
      expect(ref.state()).toBe('open');
      expect(place()).toEqual(last);

      await leave();
      await expectHidden(ref);
    });

    it('dropdown with focus in a text field: a container closes it, also after typing', async () => {
      build(ONE);
      const ref = await open('dropdown', { autoFocus: true }, FormContent);

      await userEvent.type(input(), 'x');
      await scroll(find('.outer'), 1000);
      await expectHidden(ref);
    });

    it('dropdown with focus on another element of the panel: the page closes it', async () => {
      build(page);
      const ref = await open('dropdown', { autoFocus: true }, FormContent);

      query(pane(), 'button').focus();
      await scroll(document.documentElement, 1000);
      await expectHidden(ref);
    });

    for (const scrolled of [false, true]) {
      const when = scrolled ? 'after it was scrolled away' : 'while in sight';

      for (const [what, hide] of [
        [
          'display: none on the origin',
          () => {
            button.style.display = 'none';
          },
        ],
        [
          'an origin removed from the DOM',
          () => {
            (fixture.nativeElement as HTMLElement).remove();
          },
        ],
      ] as const) {
        it(`${what} closes even a changed popover, ${when}`, async () => {
          build(ONE);
          const ref = await open('popover', {}, FormContent);

          await userEvent.type(input(), 'x');
          await scroll(find('.outer'), scrolled ? 1000 : 0);
          expect(ref.state()).toBe('open');
          hide();
          await frames();
          await expectHidden(ref);
        });
      }
    }

    function expectAttachedBelow(): void {
      expect(
        Math.abs(pane().getBoundingClientRect().top - button.getBoundingClientRect().bottom - 4),
      ).toBeLessThan(1);
    }
  });

  describe('what it listens to', () => {
    /** Counts the scroll listeners on the document (added with an AbortSignal). */
    function countListeners(): { active: () => number; restore: () => void } {
      const add = document.addEventListener.bind(document);
      let active = 0;

      document.addEventListener = (
        type: string,
        listener: EventListener,
        options?: AddEventListenerOptions,
      ) => {
        if (type === 'scroll') {
          active++;
          options?.signal?.addEventListener('abort', () => {
            active--;
          });
        }

        add(type, listener, options);
      };

      return {
        active: () => active,
        restore: () => {
          Reflect.deleteProperty(document, 'addEventListener');
        },
      };
    }

    it('scrolling inside the panel neither moves nor closes it', async () => {
      build(ONE);
      const ref = await open('dropdown', {}, FormContent);
      const list = query(pane(), '.list');
      const updates = overlayUpdates();

      await scroll(list, 100);

      expect(list.scrollTop).toBe(100);
      expect(updates()).toBe(0);
      expect(ref.state()).toBe('open');
      await scroll(find('.outer'), 10);
      expect(updates()).toBeGreaterThan(0);
    });

    it('listens only while open, whichever way it closes', async () => {
      build(ONE);
      const listeners = countListeners();

      try {
        const ways: ((ref: ArnOverlayRef<string>) => unknown)[] = [
          (ref) => {
            ref.close();
          },
          pressEscape,
          () => {
            document.body.click();
          },
          () => scroll(find('.outer'), 400),
          () => {
            fixture.componentInstance.shown.set(false);
            fixture.detectChanges();
          },
        ];

        for (const close of ways) {
          find('.outer').scrollTop = 0;
          await frames();
          expect(listeners.active()).toBe(0);
          const ref = await open('dropdown');

          expect(listeners.active()).toBe(1);
          await close(ref);
          expect(ref.state()).toBe('closed');
          expect(listeners.active()).toBe(0);
        }
      } finally {
        listeners.restore();
      }
    });

    /** How often the panel was placed: CDK writes its position on the host each time. */
    function overlayUpdates(): () => number {
      let count = 0;
      const observer = new MutationObserver((records) => {
        count += records.length;
      });

      observer.observe(query(overlayContainer(), '.arn-overlay-host'), {
        attributeFilter: ['style'],
      });

      return () => count;
    }
  });
});

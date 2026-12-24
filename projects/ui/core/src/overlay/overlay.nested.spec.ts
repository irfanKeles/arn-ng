import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
  at,
  FormContent,
  frames,
  NestedContent,
  openTopLayerDialog,
  overlayContainer,
  OverlayContent,
  overlayProbes,
  OverlayTrigger,
  query,
  resetOverlayProbes,
  settle,
} from '../../../testing/overlay';
import type { ArnOverlayRef } from './overlay-ref';
import type { ArnOverlayConfig } from './overlay.types';

@Component({
  imports: [OverlayTrigger],
  template: '<arn-overlay-trigger />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly trigger = viewChild.required(OverlayTrigger);
}

describe('ArnOverlayService: nested overlays', () => {
  let fixture: ComponentFixture<Host>;
  let cleanups: (() => void)[];

  const hosts = (): HTMLElement[] =>
    Array.from(document.querySelectorAll<HTMLElement>('.arn-overlay-host'));
  const locked = (): boolean =>
    document.documentElement.classList.contains('cdk-global-scrollblock');
  const states = (refs: ArnOverlayRef<string>[]): string[] => refs.map((ref) => ref.state());
  const buttonOf = (trigger: OverlayTrigger): HTMLButtonElement => trigger.button().nativeElement;

  async function press(keys: string): Promise<void> {
    await userEvent.keyboard(keys);
    await frames();
  }

  async function click(element: Element, position?: { x: number; y: number }): Promise<void> {
    await userEvent.click(element, { timeout: 5000, position });
    await frames();
  }

  /** The backdrop of the modal opened last. */
  const topBackdrop = (): HTMLElement =>
    at(Array.from(document.querySelectorAll<HTMLElement>('.arn-overlay-backdrop')), -1);
  const corner = { x: 4, y: 4 };

  /** Opens from the innermost trigger, with focus on its button as a click leaves it. */
  async function openInner(
    preset: 'modal' | 'popover' | 'dropdown' | 'tooltip',
    options: Partial<ArnOverlayConfig> = {},
    content: Parameters<OverlayTrigger['open']>[2] = NestedContent,
  ): Promise<{ ref: ArnOverlayRef<string>; opener: HTMLButtonElement }> {
    const trigger = at(overlayProbes.triggers, -1);
    const opener = buttonOf(trigger);

    opener.focus();
    const ref = trigger.open(preset, options, content);

    await settle(fixture);
    await frames();

    return { ref, opener };
  }

  beforeEach(() => {
    resetOverlayProbes();
    cleanups = [];
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const tall = document.createElement('div');

    tall.style.blockSize = '3000px';
    document.body.appendChild(tall);
    cleanups.push(() => {
      tall.remove();
    });
  });

  afterEach(() => {
    cleanups.forEach((cleanup) => {
      cleanup();
    });
    fixture.destroy();
    expect(hosts()).toEqual([]);
    expect(overlayContainer().childElementCount).toBe(0);
    expect(locked()).toBe(false);
  });

  const places: [string, () => () => boolean][] = [
    ['on the page', () => () => true],
    [
      'in a top layer dialog (Material)',
      () => {
        const dialog = openTopLayerDialog();

        cleanups.push(() => {
          dialog.dispose();
        });

        return () => dialog.hasAttached();
      },
    ],
    [
      'in a native <dialog>',
      () => {
        const dialog = document.createElement('dialog');

        dialog.style.cssText = 'inline-size: 400px; block-size: 300px';
        document.body.appendChild(dialog);
        dialog.appendChild(fixture.nativeElement as HTMLElement);
        dialog.showModal();
        cleanups.push(() => {
          dialog.remove();
        });

        return () => dialog.open;
      },
    ],
  ];

  for (const [name, enter] of places) {
    describe(name, () => {
      /** Whether the dialog around everything is still open. */
      let around: () => boolean;

      beforeEach(async () => {
        around = enter();
        await settle(fixture);
      });

      /** modal → modal → confirmation, each opened from a button of the last one. */
      async function openThree(confirm: Partial<ArnOverlayConfig> = {}): Promise<{
        refs: ArnOverlayRef<string>[];
        openers: HTMLButtonElement[];
      }> {
        const outer = await openInner('modal');
        const inner = await openInner('modal');
        const last = await openInner('modal', confirm, OverlayContent);
        const all = [outer, inner, last];

        return { refs: all.map(({ ref }) => ref), openers: all.map(({ opener }) => opener) };
      }

      for (const [way, act, reason] of [
        ['Escape', () => press('{Escape}'), 'escape'],
        ['a click on the backdrop', () => click(topBackdrop(), corner), 'outside'],
      ] as const) {
        it(`${way} closes only the topmost, focus goes to the button that opened it`, async () => {
          const { refs, openers } = await openThree();

          for (let index = 2; index >= 0; index--) {
            expect(locked()).toBe(true);
            await act();
            expect(states(refs)).toEqual(refs.map((_, i) => (i < index ? 'open' : 'closed')));
            expect((await at(refs, index).closed).reason).toBe(reason);
            expect(document.activeElement).toBe(at(openers, index));
          }

          expect(locked()).toBe(false);
          expect(around()).toBe(true);
        });
      }

      it('a held Escape is one press', async () => {
        const { refs } = await openThree();

        await press('{Escape>4/}');
        expect(states(refs)).toEqual(['open', 'open', 'closed']);
        expect(around()).toBe(true);
      });

      it('"No" closes only the confirmation', async () => {
        const { refs, openers } = await openThree();
        const no = query(at(hosts(), -1), '.last');

        no.addEventListener('click', (event) => {
          event.preventDefault();
          refs[2]?.close('no');
        });
        await click(no);

        expect(states(refs)).toEqual(['open', 'open', 'closed']);
        expect(await refs[2]?.closed).toStrictEqual({ reason: 'close', result: 'no' });
        expect(document.activeElement).toBe(openers[2]);
        expect(locked()).toBe(true);
      });

      for (const [order, indexes] of [
        ['from the top', [2, 1, 0]],
        ['from the bottom', [0, 1, 2]],
      ] as const) {
        it(`"Yes" closes all of them, ${order}: focus is back on the first button`, async () => {
          const { refs, openers } = await openThree();
          const yes = query(at(hosts(), -1), '.first');

          yes.addEventListener('click', () => {
            indexes.forEach((index) => {
              refs[index]?.close();
            });
          });
          await click(yes);

          expect(states(refs)).toEqual(['closed', 'closed', 'closed']);
          expect(document.activeElement).toBe(openers[0]);
          expect(locked()).toBe(false);
          expect(around()).toBe(true);
        });
      }

      it('a confirmation that Escape and the backdrop do not close shields what is below', async () => {
        const { refs } = await openThree({ closeOnEscape: false, closeOnOutsideClick: false });

        await press('{Escape}');
        await click(topBackdrop(), corner);
        await press('{Escape}');

        expect(states(refs)).toEqual(['open', 'open', 'open']);
        expect(around()).toBe(true);
      });

      it('Escape with an open select in a modal closes the select first', async () => {
        const modal = await openInner('modal');
        const select = await openInner('dropdown', {}, FormContent);

        await press('{Escape}');
        expect(states([modal.ref, select.ref])).toEqual(['open', 'closed']);
        expect(document.activeElement).toBe(select.opener);
        await press('{Escape}');
        expect(modal.ref.state()).toBe('closed');
        expect(document.activeElement).toBe(modal.opener);
        expect(around()).toBe(true);
      });

      it('popover → modal → select: clicks above do not close what is below, Escape goes one by one', async () => {
        const popover = await openInner('popover');
        const modal = await openInner('modal');
        const select = await openInner('dropdown', {}, FormContent);
        const refs = [popover.ref, modal.ref, select.ref];

        await click(query(at(hosts(), -1), 'button'));
        expect(states(refs)).toEqual(['open', 'open', 'open']);
        // In the modal, outside the select and its button
        const modalPane = query(at(hosts(), 1), '.arn-overlay-pane');

        modalPane.style.padding = '20px';
        await click(modalPane, corner);
        expect(states(refs)).toEqual(['open', 'open', 'closed']);
        await press('{Escape}');
        expect(states(refs)).toEqual(['open', 'closed', 'closed']);
        expect(document.activeElement).toBe(modal.opener);
        await press('{Escape}');
        expect(states(refs)).toEqual(['closed', 'closed', 'closed']);
        expect(document.activeElement).toBe(popover.opener);
        expect(around()).toBe(true);
      });

      it('popover → modal: the backdrop closes the modal, not the popover', async () => {
        const popover = await openInner('popover');
        const modal = await openInner('modal');

        await click(topBackdrop(), corner);
        expect(states([popover.ref, modal.ref])).toEqual(['open', 'closed']);
        expect(document.activeElement).toBe(modal.opener);
      });

      it('popover → modal opened by a component outside the popover: still from it', async () => {
        const popover = await openInner('popover');

        buttonOf(at(overlayProbes.triggers, -1)).focus();
        const modal = at(overlayProbes.triggers, -2).open('modal', { origin: undefined });

        await settle(fixture);
        await click(query(at(hosts(), -1), '.first'));
        expect(states([popover.ref, modal])).toEqual(['open', 'open']);
        modal.close();
      });

      it('popover → modal: a drag from the modal onto its backdrop closes nothing', async () => {
        const popover = await openInner('popover');
        const modal = await openInner('modal', {}, FormContent);
        const field = query(at(hosts(), -1), 'input');

        // What a press in the field released on the backdrop sends: the click goes to the
        // closest element that holds both
        field.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        at(hosts(), -1).parentElement?.dispatchEvent(
          new MouseEvent('click', { bubbles: true, composed: true }),
        );
        await frames();

        expect(states([popover.ref, modal.ref])).toEqual(['open', 'open']);
      });

      it('popover → tooltip: a click in the tooltip does not close the popover', async () => {
        const popover = await openInner('popover');
        const tooltip = await openInner('tooltip', {}, OverlayContent);

        await click(query(at(hosts(), -1), '.first'));
        expect(states([popover.ref, tooltip.ref])).toEqual(['open', 'open']);
      });

      it('a press in the popover does not cover a later click outside made by keyboard', async () => {
        const popover = await openInner('popover', {}, FormContent);

        await click(query(at(hosts(), -1), 'button'));
        expect(popover.ref.state()).toBe('open');
        // Enter on a button outside: a click without a press
        document.body.click();
        await frames();
        expect(popover.ref.state()).toBe('closed');
      });

      it('a click really outside closes the popover and a dropdown opened from it', async () => {
        const popover = await openInner('popover');
        const dropdown = await openInner('dropdown');

        document.body.click();
        await frames();
        expect(states([popover.ref, dropdown.ref])).toEqual(['closed', 'closed']);
      });

      it('closing a modal with focus in a select that does not return focus: it is not lost', async () => {
        const modal = await openInner('modal');

        await openInner('dropdown', { restoreFocus: false }, FormContent);
        query(at(hosts(), -1), 'input').focus();
        modal.ref.close();
        await frames();

        expect(document.activeElement).toBe(modal.opener);
      });

      it('closing the modal below one that stays open leaves focus in the upper one, which gives it to what the lower one was opened from', async () => {
        const lower = await openInner('modal');
        // Opened by the page: it outlives the lower one
        const upper = at(overlayProbes.triggers, 0).open('modal', { origin: undefined });

        await settle(fixture);
        await frames();
        const inUpper = query(at(hosts(), -1), '.first');

        expect(document.activeElement).toBe(inUpper);
        lower.ref.close();
        await frames();
        expect(document.activeElement).toBe(inUpper);
        upper.close();
        await frames();
        expect(document.activeElement).toBe(lower.opener);
      });

      it('scrolling stays locked until the last modal closes, in any order', async () => {
        const { refs } = await openThree();
        // Opened by the page: it outlives the modal below it
        const own = at(overlayProbes.triggers, 0).open('modal');

        await settle(fixture);
        refs[0]?.close();
        await frames();

        expect(states(refs)).toEqual(['closed', 'closed', 'closed']);
        expect(own.state()).toBe('open');
        expect(locked()).toBe(true);
        own.close();
        expect(locked()).toBe(false);
      });
    });
  }

  it('an animated confirmation does not let its Escape through while it leaves', async () => {
    const style = document.createElement('style');

    style.textContent =
      '@keyframes arn-out { to { opacity: 0 } } .slow[data-state=closed] { animation: arn-out 150ms }';
    document.head.appendChild(style);
    cleanups.push(() => {
      style.remove();
    });
    const lower = await openInner('modal');
    const upper = await openInner('modal', { panelClass: 'slow' });

    await userEvent.keyboard('{Escape}');
    expect(states([lower.ref, upper.ref])).toEqual(['open', 'closing']);
    await upper.ref.closed;
    expect(lower.ref.state()).toBe('open');
    expect(document.activeElement).toBe(upper.opener);
  });
});

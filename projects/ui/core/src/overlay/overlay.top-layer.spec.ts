import type { OverlayRef } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
  at,
  frames,
  NestedContent,
  openTopLayerDialog,
  overlayContainer,
  overlayProbes,
  OverlayTrigger,
  query,
  resetOverlayProbes,
  settle,
} from '../../../testing/overlay';
import type { ArnOverlayPreset } from './overlay.types';

@Component({
  imports: [OverlayTrigger],
  template: '<arn-overlay-trigger />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly trigger = viewChild.required(OverlayTrigger);
}

describe('ArnOverlayService: top layer', () => {
  let fixture: ComponentFixture<Host>;
  let trigger: OverlayTrigger;
  let foreign: OverlayRef | undefined;
  let extra: HTMLElement[];

  // The whole document: inside a <dialog> the host is not in the overlay container
  const hosts = (): HTMLElement[] =>
    Array.from(document.querySelectorAll<HTMLElement>('.arn-overlay-host'));
  const inTopLayer = (element: Element): boolean => element.matches(':popover-open');
  const button = (index = -1): HTMLButtonElement =>
    at(overlayProbes.triggers, index).button().nativeElement;
  const first = (index = -1): HTMLElement => query(at(hosts(), index), '.first');

  /** Whether the element is what the user sees and hits at its own center. */
  function onTop(element: Element): boolean {
    const { left, top, width, height } = element.getBoundingClientRect();

    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  }

  async function click(element: Element): Promise<void> {
    await userEvent.click(element, { timeout: 5000 });
    await frames();
  }

  /** Opens the stand-in for a Material dialog and returns the trigger in it. */
  async function openForeign(): Promise<OverlayTrigger> {
    foreign = openTopLayerDialog();
    await settle(fixture);

    return at(overlayProbes.triggers, -1);
  }

  /** Moves the page's trigger into `markup`'s element and returns that element. */
  function wrap(markup: string): HTMLElement {
    const holder = document.createElement('div');

    holder.innerHTML = markup;
    const element = holder.firstElementChild as HTMLElement;

    document.body.appendChild(element);
    extra.push(element);
    element.appendChild(fixture.nativeElement as HTMLElement);

    return element;
  }

  function showNative(): HTMLDialogElement {
    const dialog = wrap(
      '<dialog style="inline-size: 400px; block-size: 300px"></dialog>',
    ) as HTMLDialogElement;

    dialog.showModal();

    return dialog;
  }

  beforeEach(() => {
    resetOverlayProbes();
    extra = [];
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    trigger = fixture.componentInstance.trigger();
  });

  afterEach(() => {
    foreign?.dispose();
    foreign = undefined;
    fixture.destroy();
    extra.forEach((element) => {
      element.remove();
    });
    expect(hosts()).toEqual([]);
    expect(overlayContainer().childElementCount).toBe(0);
  });

  describe('opened from a CDK overlay that is there', () => {
    for (const preset of ['dropdown', 'popover', 'tooltip', 'modal'] satisfies ArnOverlayPreset[]) {
      it(`${preset}: the panel is on top and takes real clicks`, async () => {
        const inner = await openForeign();
        const ref = inner.open(preset);
        let clicks = 0;

        await settle(fixture);
        first().addEventListener('click', () => clicks++);

        expect(inTopLayer(at(hosts(), 0))).toBe(true);
        expect(at(hosts(), 0).parentElement).toBe(overlayContainer());
        expect(onTop(first())).toBe(true);
        await click(first());

        expect(clicks).toBe(1);
        expect(ref.state()).toBe('open');
      });
    }

    it('a connected panel sits at its origin', async () => {
      const inner = await openForeign();

      inner.open('dropdown');
      await settle(fixture);
      const origin = button().getBoundingClientRect();
      const pane = at(hosts(), 0).firstElementChild as HTMLElement;

      expect(Math.round(pane.getBoundingClientRect().top - origin.bottom)).toBe(4);
      expect(Math.round(pane.getBoundingClientRect().left - origin.left)).toBe(0);
    });

    for (const place of ['prepend', 'append'] as const) {
      const order = place === 'prepend' ? 'after' : 'before';

      it(`the backdrop is under its panel and closes it, theme.css ${order} the CDK styles`, async () => {
        const inner = await openForeign();
        const cdk = Array.from(document.querySelectorAll('style')).filter((style) =>
          style.textContent.includes('.cdk-overlay-popover'),
        );

        expect(cdk.length).toBe(1);
        document.head[place](...cdk);
        const ref = inner.open('modal');

        await settle(fixture);
        const backdrop = query(at(hosts(), 0), '.arn-overlay-backdrop');

        expect(getComputedStyle(backdrop).zIndex).toBe('auto');
        expect(onTop(first())).toBe(true);
        expect(document.elementFromPoint(5, 5)).toBe(backdrop);
        await userEvent.click(backdrop, { position: { x: 5, y: 5 }, timeout: 5000 });
        await frames();

        expect((await ref.closed).reason).toBe('outside');
        expect(foreign?.hasAttached()).toBe(true);
      });
    }

    it('a dropdown in a popover in it: each one is above the last', async () => {
      const outer = (await openForeign()).open('popover', {}, NestedContent);

      await settle(fixture);
      const inner = at(overlayProbes.triggers, -1).open('dropdown');

      await settle(fixture);
      expect(hosts().every(inTopLayer)).toBe(true);
      expect(onTop(first())).toBe(true);
      await click(first());
      expect(inner.state()).toBe('open');
      expect(outer.state()).toBe('open');
    });

    it('a dropdown in an arn modal in it is not lifted by z-index, which means nothing there', async () => {
      (await openForeign()).open('modal', {}, NestedContent);
      await settle(fixture);
      at(overlayProbes.triggers, -1).open('dropdown');
      await settle(fixture);

      expect(hosts().map((host) => host.style.zIndex)).toEqual(['', '']);
      expect(onTop(first())).toBe(true);
    });

    it('Escape closes one at a time, from the top', async () => {
      const outer = (await openForeign()).open('popover', {}, NestedContent);

      await settle(fixture);
      const inner = at(overlayProbes.triggers, -1).open('dropdown');

      await settle(fixture);
      await userEvent.keyboard('{Escape}');
      expect([inner.state(), outer.state(), foreign?.hasAttached()]).toEqual([
        'closed',
        'open',
        true,
      ]);
      await userEvent.keyboard('{Escape}');
      expect([outer.state(), foreign?.hasAttached()]).toEqual(['closed', true]);
      await userEvent.keyboard('{Escape}');
      expect(foreign?.hasAttached()).toBe(false);
    });

    it('a click elsewhere in the dialog closes the panel, not the dialog', async () => {
      const ref = (await openForeign()).open('dropdown');

      await settle(fixture);
      await userEvent.click(query(document, '.foreign-dialog'), {
        position: { x: 380, y: 280 },
        timeout: 5000,
      });
      await frames();

      expect((await ref.closed).reason).toBe('outside');
      expect(foreign?.hasAttached()).toBe(true);
    });

    it('a modal traps focus and returns it to the dialog', async () => {
      const inner = await openForeign();

      button().focus();
      const ref = inner.open('modal');

      await settle(fixture);
      expect(document.activeElement).toBe(first());
      const anchors = at(hosts(), 0).querySelectorAll<HTMLElement>('.cdk-focus-trap-anchor');

      at(Array.from(anchors), -1).focus();
      expect(document.activeElement).toBe(first());
      ref.close();
      expect(document.activeElement).toBe(button());
    });
  });

  describe('a modal without an origin', () => {
    it('goes by the opening component', async () => {
      const inner = await openForeign();

      (document.activeElement as HTMLElement | null)?.blur();
      inner.open('modal', { origin: undefined });
      await settle(fixture);

      expect(onTop(first())).toBe(true);
    });

    it('goes by the opening component when that sits on a comment (ng-container)', async () => {
      const inner = await openForeign();
      const comment = document.createComment('container');

      button().after(comment);
      button().blur();
      const ref = inner.open('modal', {
        origin: undefined,
        injector: Injector.create({
          parent: inner.injector,
          providers: [{ provide: ElementRef, useValue: new ElementRef(comment) }],
        }),
      });
      await settle(fixture);

      expect(onTop(first())).toBe(true);
      // That injector does not go away with the fixture
      ref.close();
    });

    it('goes by the focused element when the component is on the page', async () => {
      await openForeign();
      button().focus();
      trigger.open('modal', { origin: undefined });
      await settle(fixture);

      expect(inTopLayer(at(hosts(), 0))).toBe(true);
      expect(onTop(first())).toBe(true);
    });
  });

  describe('opened from the page', () => {
    it('stays in the container with its z-index, also while such a dialog is open', async () => {
      await openForeign();
      button().focus();
      trigger.open('dropdown');
      await settle(fixture);
      const host = at(hosts(), 0);

      expect(host.hasAttribute('popover')).toBe(false);
      expect(getComputedStyle(host).zIndex).toBe('1000');
    });

    it('a modal opened with focus on the page stays there too', async () => {
      button().focus();
      trigger.open('modal', { origin: undefined });
      await settle(fixture);

      expect(at(hosts(), 0).hasAttribute('popover')).toBe(false);
    });

    it('a full-screen page does not count: the container is in it', () => {
      const root = document.documentElement;
      const matches = root.matches.bind(root);

      // A test frame may not go full screen; only what the selectors answer matters here
      root.matches = ((selector: string) =>
        selector.includes(':fullscreen') || matches(selector)) as typeof root.matches;

      try {
        trigger.open('dropdown');
        expect(at(hosts(), 0).hasAttribute('popover')).toBe(false);
      } finally {
        Reflect.deleteProperty(root, 'matches');
      }
    });
  });

  describe('native <dialog>.showModal()', () => {
    it('a panel opened from it is in it, on top and takes real clicks', async () => {
      const dialog = showNative();
      const ref = trigger.open('dropdown');
      let clicks = 0;

      await settle(fixture);
      first().addEventListener('click', () => clicks++);
      const pane = at(hosts(), 0).firstElementChild as HTMLElement;

      expect(at(hosts(), 0).parentElement).toBe(dialog);
      expect(
        Math.round(pane.getBoundingClientRect().top - button().getBoundingClientRect().bottom),
      ).toBe(4);
      await click(first());
      expect(clicks).toBe(1);
      expect(ref.state()).toBe('open');
    });

    it('a panel opened from a panel in it is in it too', async () => {
      const dialog = showNative();

      trigger.open('popover', {}, NestedContent);
      await settle(fixture);
      const inner = at(overlayProbes.triggers, -1).open('dropdown');

      await settle(fixture);
      expect(at(hosts(), 1).parentElement).toBe(dialog);
      await click(first());
      expect(inner.state()).toBe('open');
    });

    it('a modal opened from it covers it, takes clicks and closes on its backdrop', async () => {
      const dialog = showNative();
      const ref = trigger.open('modal');

      await settle(fixture);
      expect(document.activeElement).toBe(first());
      await click(first());
      expect(ref.state()).toBe('open');
      const backdrop = query(dialog, '.arn-overlay-backdrop');

      await userEvent.click(backdrop, { position: { x: 5, y: 5 }, timeout: 5000 });
      await frames();
      expect(ref.state()).toBe('closed');
      expect(dialog.open).toBe(true);
    });

    it('the Escape key closes the panel, then the dialog', async () => {
      const dialog = showNative();

      button().focus();
      const ref = trigger.open('dropdown');

      await settle(fixture);
      await userEvent.keyboard('{Escape}');
      expect(ref.state()).toBe('closed');
      expect(dialog.open).toBe(true);
      await userEvent.keyboard('{Escape}');
      await frames();
      expect(dialog.open).toBe(false);
    });

    it('closing the dialog closes a connected panel left in it', async () => {
      const dialog = showNative();
      const ref = trigger.open('dropdown');

      await settle(fixture);
      await frames();
      dialog.close();
      await frames();

      expect((await ref.closed).reason).toBe('origin-hidden');
    });

    it('a dialog in a shadow root is not given the panel, whose styles would not reach it', () => {
      const outer = wrap('<div></div>');
      const root = outer.attachShadow({ mode: 'open' });

      root.innerHTML = '<dialog></dialog>';
      const dialog = root.firstElementChild as HTMLDialogElement;

      dialog.appendChild(fixture.nativeElement as HTMLElement);
      dialog.showModal();
      trigger.open('dropdown');

      expect(at(hosts(), 0).parentElement).toBe(overlayContainer());
      expect(inTopLayer(at(hosts(), 0))).toBe(true);
    });
  });

  it('a click in a panel opened from an auto popover does not close that popover', async () => {
    const popover = wrap('<div popover="auto" style="inline-size: 300px"></div>');

    popover.showPopover();
    trigger.open('dropdown');
    await settle(fixture);
    await click(first());

    expect(inTopLayer(popover)).toBe(true);
    expect(onTop(first())).toBe(true);
  });
});

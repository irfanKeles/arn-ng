import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  inject,
  input,
  booleanAttribute,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { server } from 'vitest/browser';
import {
  BLOCKED_WINDOW,
  clickWith,
  FOLLOW_TIMEOUT,
  middleClickLink,
  type MiddleClickResult,
  probePath,
} from '../../../testing/pointer';
import { disabledLink } from './disabled-link';

/** A bare directive that only uses the helper: no styles, no aria-disabled. */
@Directive({ selector: 'a[arnProbeLink]' })
class ProbeLink {
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    disabledLink(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, this.disabled);
  }
}

/**
 * Adds its own click listener on the link BEFORE the helper runs, as a directive created earlier
 * (or a RouterLink-like listener) would. Only a capture listener of the helper still runs first.
 */
@Directive({ selector: 'a[arnEarlyProbeLink]' })
class EarlyProbeLink {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly early = vi.fn();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    host.addEventListener('click', this.early);
    disabledLink(host, this.disabled);
  }
}

@Component({
  selector: 'arn-disabled-link-early-host',
  imports: [EarlyProbeLink, ProbeLink],
  template: `
    <a class="early" arnEarlyProbeLink href="#x" [disabled]="disabled()">Early</a>
    <a class="bare" arnProbeLink href="#y" [disabled]="disabled()">No tabindex</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class EarlyHost {
  readonly disabled = signal(false);
}

// The ancestor listener is added on the fixture root in render()
@Component({
  selector: 'arn-disabled-link-host',
  imports: [ProbeLink],
  template: `@if (shown()) {
    <a arnProbeLink href="#x" tabindex="2" [disabled]="disabled()" (click)="count()">Link</a>
  }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly disabled = signal(false);
  readonly shown = signal(true);
  clicks = 0;

  count(): void {
    this.clicks++;
  }
}

/** A link and an ancestor that count their auxclick listeners; middleClickLink sets the href. */
@Component({
  selector: 'arn-disabled-link-middle-host',
  imports: [ProbeLink],
  template: `<div (auxclick)="onAncestor()">
    <a arnProbeLink href="#middle" [disabled]="disabled()" (auxclick)="onOwn()">Middle</a>
  </div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class MiddleHost {
  readonly disabled = signal(false);
  own = 0;
  ancestor = 0;

  onOwn(): void {
    this.own++;
  }

  onAncestor(): void {
    this.ancestor++;
  }
}

function click(element: HTMLElement): MouseEvent {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });

  element.dispatchEvent(event);

  return event;
}

describe('disabledLink (internal)', () => {
  async function render(): Promise<{
    host: Host;
    link: () => HTMLElement;
    stable: () => Promise<void>;
  }> {
    const fixture = TestBed.createComponent(Host);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;

    // An ancestor listener, like a (click) of the consumer on a parent
    root.addEventListener('click', () => {
      fixture.componentInstance.count();
    });

    const link = (): HTMLElement => {
      const found = root.querySelector<HTMLElement>('a');

      if (!found) {
        throw new Error('Expected the link');
      }

      return found;
    };

    return { host: fixture.componentInstance, link, stable: () => fixture.whenStable() };
  }

  it('leaves an enabled link alone', async () => {
    const { host, link } = await render();
    const event = click(link());

    expect(event.defaultPrevented).toBe(false);
    expect(host.clicks).toBe(2);
    expect(link().getAttribute('tabindex')).toBe('2');
  });

  it('cancels the click and stops the listeners of the element and its ancestors', async () => {
    const { host, link, stable } = await render();

    host.disabled.set(true);
    await stable();

    const event = click(link());

    expect(event.defaultPrevented).toBe(true);
    expect(host.clicks).toBe(0);
  });

  it("takes the link out of the tab order and restores the consumer's tabindex", async () => {
    const { host, link, stable } = await render();

    host.disabled.set(true);
    await stable();

    expect(link().getAttribute('tabindex')).toBe('-1');

    host.disabled.set(false);
    await stable();

    expect(link().getAttribute('tabindex')).toBe('2');
  });

  it('writes no aria-disabled: that stays with the component', async () => {
    const { host, link, stable } = await render();

    host.disabled.set(true);
    await stable();

    expect(link().hasAttribute('aria-disabled')).toBe(false);
  });

  it('removes its click listener when the link is destroyed', async () => {
    const { host, link, stable } = await render();
    const element = link();
    const removed = vi.spyOn(element, 'removeEventListener');

    host.shown.set(false);
    await stable();

    expect(removed).toHaveBeenCalledWith('click', expect.any(Function), { capture: true });
    expect(removed).toHaveBeenCalledWith('auxclick', expect.any(Function), { capture: true });
  });

  // Real (trusted) input through Playwright, not dispatchEvent: only a real middle click makes the
  // browser carry out the link's default action. Measured: Chromium and Firefox open a tab (counted
  // by the browser context), WebKit (Playwright) follows the link in its target frame; all three
  // send an auxclick (button 1) and no click (testing/pointer.ts middleClickLink).
  describe('middle and right click (real input)', () => {
    async function renderMiddle(): Promise<{
      host: MiddleHost;
      link: () => HTMLElement;
      stable: () => Promise<void>;
      middleClick: (expected: 'followed' | 'blocked' | 'auxclick') => Promise<MiddleClickResult>;
    }> {
      const fixture = TestBed.createComponent(MiddleHost);

      await fixture.whenStable();

      const link = (): HTMLElement => {
        const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('a');

        if (!found) {
          throw new Error('Expected the link');
        }

        return found;
      };

      return {
        host: fixture.componentInstance,
        link,
        stable: () => fixture.whenStable(),
        middleClick: (expected) => middleClickLink(link(), expected),
      };
    }

    it('an enabled link: the auxclick is trusted, not cancelled and reaches its listeners', async () => {
      const { host, middleClick } = await renderMiddle();
      const { auxclick } = await middleClick('followed');

      expect(auxclick?.isTrusted).toBe(true);
      expect(auxclick?.defaultPrevented).toBe(false);
      expect(host.own).toBe(1);
      expect(host.ancestor).toBe(1);
    });

    it(
      'a disabled link: the auxclick is cancelled and its listeners and ancestors are stopped',
      { timeout: FOLLOW_TIMEOUT + 5000 },
      async () => {
        const { host, stable, middleClick } = await renderMiddle();

        host.disabled.set(true);
        await stable();

        // Only the event: waits until the auxclick came (none fails below), not the whole window
        const { auxclick } = await middleClick('auxclick');

        expect(auxclick?.isTrusted).toBe(true);
        expect(auxclick?.defaultPrevented).toBe(true);
        expect(host.own).toBe(0);
        expect(host.ancestor).toBe(0);
      },
    );

    // All three engines follow a middle click on an enabled link (measured): not followed there
    // fails the test, it is not skipped
    it(
      'a middle click is followed while enabled and not while disabled, as disabled changes',
      { timeout: 2 * FOLLOW_TIMEOUT + BLOCKED_WINDOW + 5000 },
      async () => {
        const { host, stable, middleClick } = await renderMiddle();
        const results: MiddleClickResult[] = [await middleClick('followed')];

        // Enabled → disabled → enabled: both changes, one blocked window
        for (const disabled of [true, false]) {
          host.disabled.set(disabled);
          await stable();
          results.push(await middleClick(disabled ? 'blocked' : 'followed'));
        }

        expect(
          results.map((result) => result.followed),
          results.map((result) => result.diagnosis).join('\n'),
        ).toEqual([true, false, true]);
      },
    );

    it(
      'a middle click opens one tab while enabled and none while disabled (tab engines)',
      { timeout: FOLLOW_TIMEOUT + BLOCKED_WINDOW + 5000 },
      async ({ skip }) => {
        // An engine trait, not a measurement of this run: WebKit (Playwright) opens no tab, it
        // follows the link in its target (the test above covers it)
        skip(
          server.browser === 'webkit',
          'WebKit (Playwright) opens no tab on a middle click; it follows the target',
        );

        const { host, stable, middleClick } = await renderMiddle();
        const control = await middleClick('followed');

        host.disabled.set(true);
        await stable();

        const disabled = await middleClick('blocked');

        expect(control.opened, control.diagnosis).toBe(1);
        expect(disabled.opened, disabled.diagnosis).toBe(0);
        expect(disabled.navigated, disabled.diagnosis).toBe(false);
      },
    );

    it('a disabled link leaves the right button alone: contextmenu and its auxclick go through', async () => {
      const { host, link, stable } = await renderMiddle();

      host.disabled.set(true);
      await stable();

      // Bubbling on window, so it runs after the link's listeners: it records whether they
      // cancelled the menu, then closes the menu itself (a headed run would keep it open)
      let menuCancelled: boolean | undefined;
      const closeMenu = (event: Event): void => {
        menuCancelled = event.defaultPrevented;
        event.preventDefault();
      };

      // Stored on window in the capture phase, before the link's listeners: read after the click
      const seen: MouseEvent[] = [];
      const store = (event: Event): void => {
        seen.push(event as MouseEvent);
      };

      window.addEventListener('contextmenu', closeMenu);
      window.addEventListener('auxclick', store, { capture: true });

      try {
        await clickWith(link(), 'right', probePath(), 'none');
      } finally {
        window.removeEventListener('contextmenu', closeMenu);
        window.removeEventListener('auxclick', store, { capture: true });
      }

      expect(menuCancelled).toBe(false);
      // An engine may fire no auxclick for the right button; one that does must not be cancelled
      expect(
        seen.filter((event) => event.button === 2).map((event) => event.defaultPrevented),
      ).not.toContain(true);
    });
  });

  describe('order and missing tabindex', () => {
    async function renderEarly(): Promise<{
      host: EarlyHost;
      early: EarlyProbeLink;
      link: (selector: string) => HTMLElement;
      stable: () => Promise<void>;
    }> {
      const fixture = TestBed.createComponent(EarlyHost);

      await fixture.whenStable();

      const root = fixture.nativeElement as HTMLElement;
      const link = (selector: string): HTMLElement => {
        const found = root.querySelector<HTMLElement>(selector);

        if (!found) {
          throw new Error(`Expected ${selector}`);
        }

        return found;
      };
      const early = fixture.debugElement.query((node) => node.nativeElement === link('a.early'));

      return {
        host: fixture.componentInstance,
        early: early.injector.get(EarlyProbeLink),
        link,
        stable: () => fixture.whenStable(),
      };
    }

    it('stops a click listener added to the link before the helper (capture phase)', async () => {
      const { host, early, link, stable } = await renderEarly();

      click(link('a.early'));
      expect(early.early).toHaveBeenCalledTimes(1);

      host.disabled.set(true);
      await stable();

      const event = click(link('a.early'));

      expect(event.defaultPrevented).toBe(true);
      expect(early.early).toHaveBeenCalledTimes(1);
    });

    it('removes the -1 it added when the link had no tabindex', async () => {
      const { host, link, stable } = await renderEarly();

      expect(link('a.bare').hasAttribute('tabindex')).toBe(false);

      host.disabled.set(true);
      await stable();

      expect(link('a.bare').getAttribute('tabindex')).toBe('-1');

      host.disabled.set(false);
      await stable();

      expect(link('a.bare').hasAttribute('tabindex')).toBe(false);
    });
  });
});

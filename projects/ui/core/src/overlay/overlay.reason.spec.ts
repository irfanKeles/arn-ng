import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EnvironmentInjector,
  inject,
  signal,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  changeHash,
  currentUrl,
  goBack,
  OverlayContent,
  overlayBackdrops,
  overlayContainer,
  overlayProbes,
  OverlayTrigger,
  pressEscape,
  resetOverlayProbes,
  restoreUrl,
  settle,
} from '../../../testing/overlay';
import type { ArnOverlayRef } from './overlay-ref';
import { ARN_REDUCED_MOTION } from './overlay.motion';
import { ArnOverlayService } from './overlay.service';

/** A view container that can be destroyed while the opener stays. */
@Component({
  selector: 'arn-vcr-probe',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ViewContainerProbe {
  readonly viewContainerRef = inject(ViewContainerRef);
}

@Component({
  imports: [OverlayTrigger, ViewContainerProbe],
  template: '@if (shown()) {<arn-overlay-trigger />} @if (container()) {<arn-vcr-probe />}',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly shown = signal(true);
  readonly container = signal(true);
  readonly trigger = viewChild.required(OverlayTrigger);
  readonly probe = viewChild.required(ViewContainerProbe);
}

const styles = `
  @keyframes arn-test-out { to { opacity: 0; } }
  .arn-test-animated[data-state='closed'] { animation: arn-test-out 120ms linear forwards; }
`;

/** How many times `closed` settled; a Promise settles once, the count checks no path re-resolves. */
function countSettled(ref: ArnOverlayRef): { readonly count: number } {
  const counter = { count: 0 };

  void ref.closed.then(() => {
    counter.count += 1;
  });

  return counter;
}

describe('ArnOverlayService: close reason', () => {
  let fixture: ComponentFixture<Host>;
  let trigger: OverlayTrigger;
  let style: HTMLStyleElement;
  let href: string;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: ARN_REDUCED_MOTION, useValue: () => false }],
    });
    resetOverlayProbes();
    href = currentUrl();
    style = document.createElement('style');
    style.textContent = styles;
    document.head.appendChild(style);
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    trigger = fixture.componentInstance.trigger();
  });

  afterEach(() => {
    fixture.destroy();
    style.remove();
    restoreUrl(href);
    expect(overlayContainer().childElementCount).toBe(0);
  });

  describe('close()', () => {
    it('with a result: reason "close" and the result', async () => {
      const ref = trigger.open('popover');

      ref.close('saved');

      expect(await ref.closed).toStrictEqual({ reason: 'close', result: 'saved' });
    });

    it('without a result: reason "close" and no result key', async () => {
      const ref = trigger.open('popover');

      ref.close();

      expect(await ref.closed).toStrictEqual({ reason: 'close' });
    });

    it('from the content through the injected ref', async () => {
      const ref = trigger.open('popover');

      await settle(fixture);
      overlayProbes.contents.at(-1)?.ref.close('from content');

      expect(await ref.closed).toStrictEqual({ reason: 'close', result: 'from content' });
    });
  });

  it('Escape: reason "escape"', async () => {
    const ref = trigger.open('popover');

    pressEscape();

    expect(await ref.closed).toStrictEqual({ reason: 'escape' });
  });

  it('a click outside the panel: reason "outside"', async () => {
    const ref = trigger.open('popover');

    document.body.click();

    expect(await ref.closed).toStrictEqual({ reason: 'outside' });
  });

  it('a click on the modal backdrop: reason "outside"', async () => {
    const ref = trigger.open('modal');

    overlayBackdrops()[0]?.click();

    expect(await ref.closed).toStrictEqual({ reason: 'outside' });
  });

  describe('navigation', () => {
    it('history back (popstate): reason "navigation", removed at once', async () => {
      const ref = trigger.open('popover', { panelClass: 'arn-test-animated' });

      await goBack();

      expect(ref.state()).toBe('closed');
      expect(await ref.closed).toStrictEqual({ reason: 'navigation' });
    });

    it('a fragment change (location.hash): reason "navigation"', async () => {
      const ref = trigger.open('popover');

      await changeHash();

      expect(ref.state()).toBe('closed');
      expect(await ref.closed).toStrictEqual({ reason: 'navigation' });
    });
  });

  describe('opener destroyed', () => {
    it('the opener is destroyed: reason "opener-destroyed", removed at once', async () => {
      const ref = trigger.open('modal', { panelClass: 'arn-test-animated' });

      fixture.componentInstance.shown.set(false);
      fixture.detectChanges();

      expect(ref.state()).toBe('closed');
      expect(overlayContainer().childElementCount).toBe(0);
      expect(await ref.closed).toStrictEqual({ reason: 'opener-destroyed' });
    });

    it('template content in the opener’s own view container: the opener’s DestroyRef closes it first, synchronously, once', async () => {
      const ref = trigger.openTemplate('popover');
      const settled = countSettled(ref);

      await settle(fixture);
      fixture.componentInstance.shown.set(false);
      fixture.detectChanges();

      // CDK's own detach for a destroyed view runs a microtask later; this is the DestroyRef path
      expect(ref.state()).toBe('closed');
      expect(await ref.closed).toStrictEqual({ reason: 'opener-destroyed' });
      await settle(fixture);

      expect(settled.count).toBe(1);
      expect(overlayContainer().childElementCount).toBe(0);
    });

    it('template content in another view container, destroyed while the opener stays: reason "opener-destroyed"', async () => {
      const ref = trigger.openTemplate('popover', {
        viewContainerRef: fixture.componentInstance.probe().viewContainerRef,
      });

      await settle(fixture);
      fixture.componentInstance.container.set(false);
      await settle(fixture);

      expect(ref.state()).toBe('closed');
      expect(await ref.closed).toStrictEqual({ reason: 'opener-destroyed' });
      expect(fixture.componentInstance.trigger()).toBe(trigger);
    });
  });

  describe('the first path wins, closed settles once', () => {
    it('close() during an exit animation, then the opener is destroyed: reason "close"', async () => {
      const ref = trigger.open('popover', { panelClass: 'arn-test-animated' });
      const settled = countSettled(ref);

      ref.close('late');

      expect(ref.state()).toBe('closing');
      fixture.componentInstance.shown.set(false);
      fixture.detectChanges();

      expect(ref.state()).toBe('closed');
      expect(overlayContainer().childElementCount).toBe(0);
      expect(await ref.closed).toStrictEqual({ reason: 'close', result: 'late' });
      expect(settled.count).toBe(1);
    });

    it('Escape during an exit animation, then history back: reason "escape"', async () => {
      const ref = trigger.open('popover', { panelClass: 'arn-test-animated' });

      pressEscape();

      expect(ref.state()).toBe('closing');
      await goBack();

      expect(ref.state()).toBe('closed');
      expect(await ref.closed).toStrictEqual({ reason: 'escape' });
    });

    it('a second close() keeps the first result', async () => {
      const ref = trigger.open('popover');

      ref.close('first');
      ref.close('second');

      expect(await ref.closed).toStrictEqual({ reason: 'close', result: 'first' });
    });
  });

  describe('the Location subscription', () => {
    function watchLocation(): () => boolean | undefined {
      const subscribe = vi.spyOn(TestBed.inject(Location), 'subscribe');

      return () =>
        (subscribe.mock.results.at(-1)?.value as { closed?: boolean } | undefined)?.closed;
    }

    it('is released whichever path closes the overlay', async () => {
      const closedSubscription = watchLocation();
      const viaClose = trigger.open('popover');

      expect(closedSubscription()).toBe(false);
      viaClose.close();

      expect(closedSubscription()).toBe(true);

      const viaEscape = trigger.open('popover');

      pressEscape();
      await viaEscape.closed;

      expect(closedSubscription()).toBe(true);

      const viaOpener = trigger.open('popover');

      fixture.componentInstance.shown.set(false);
      fixture.detectChanges();
      await viaOpener.closed;

      expect(closedSubscription()).toBe(true);
      await goBack();
    });
  });
});

describe('ArnOverlayService: close reason when the application is destroyed', () => {
  it('an overlay opened with the root injector closes with "opener-destroyed" and releases Location', async () => {
    TestBed.configureTestingModule({});

    const subscribe = vi.spyOn(TestBed.inject(Location), 'subscribe');
    const ref = TestBed.inject(ArnOverlayService).open<string>(OverlayContent, {
      preset: 'modal',
      injector: TestBed.inject(EnvironmentInjector),
    });
    const container = overlayContainer();

    TestBed.resetTestingModule();

    expect(ref.state()).toBe('closed');
    expect(await ref.closed).toStrictEqual({ reason: 'opener-destroyed' });
    expect((subscribe.mock.results.at(-1)?.value as { closed?: boolean }).closed).toBe(true);
    expect(container.querySelector('.arn-overlay-host')).toBeNull();
  });
});

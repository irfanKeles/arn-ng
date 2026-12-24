import { Directionality } from '@angular/cdk/bidi';
import { Overlay, OverlayContainer, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  Injector,
  type TemplateRef,
  type Type,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { injectArnConfig } from '../core/src/config/inject-arn-config';
import { ArnOverlayRef } from '../core/src/overlay/overlay-ref';
import { ArnOverlayService } from '../core/src/overlay/overlay.service';
import type { ArnOverlayConfig, ArnOverlayPreset } from '../core/src/overlay/overlay.types';

// Used in tests only; not exported from any entry point.

/** Every probe created since the last `resetOverlayProbes()`, in creation order. */
export const overlayProbes: { contents: OverlayContent[]; triggers: OverlayTrigger[] } = {
  contents: [],
  triggers: [],
};

export function resetOverlayProbes(): void {
  overlayProbes.contents = [];
  overlayProbes.triggers = [];
}

/** Content of an overlay: two tabbable elements, and what a component would read inside. */
@Component({
  selector: 'arn-overlay-content',
  template: '<button type="button" class="first">First</button><a href="#" class="last">Last</a>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverlayContent {
  readonly ref = inject<ArnOverlayRef<string>>(ArnOverlayRef);
  readonly config = injectArnConfig();
  readonly directionality = inject(Directionality);

  constructor() {
    overlayProbes.contents.push(this);
  }
}

/** Mimics a component that opens overlays: a button as origin and its own injector. */
@Component({
  selector: 'arn-overlay-trigger',
  imports: [OverlayContent],
  templateUrl: './overlay-trigger.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverlayTrigger {
  private readonly overlay = inject(ArnOverlayService);
  readonly injector = inject(Injector);
  readonly viewContainerRef = inject(ViewContainerRef);
  readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  readonly panel = viewChild.required<TemplateRef<unknown>>('panel');

  constructor() {
    overlayProbes.triggers.push(this);
  }

  /** Opens a component (default `OverlayContent`) connected to the button. */
  open(
    preset: ArnOverlayPreset,
    options: Partial<ArnOverlayConfig> = {},
    content: Type<unknown> = OverlayContent,
  ): ArnOverlayRef<string> {
    return this.overlay.open<string>(content, {
      preset,
      injector: this.injector,
      origin: this.button(),
      ...options,
    });
  }

  /** Opens the trigger's own template. */
  openTemplate(
    preset: ArnOverlayPreset,
    options: Partial<ArnOverlayConfig> = {},
  ): ArnOverlayRef<string> {
    return this.overlay.open<string>(this.panel(), {
      preset,
      injector: this.injector,
      origin: this.button(),
      viewContainerRef: this.viewContainerRef,
      ...options,
    });
  }
}

/** Content with a trigger inside, for overlays opened from an overlay. */
@Component({
  selector: 'arn-overlay-nested-content',
  imports: [OverlayTrigger],
  template: '<arn-overlay-trigger />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NestedContent {}

/**
 * Stands in for a dialog of a library built on CDK (Material): a CDK overlay in the browser's top
 * layer with a backdrop and a trigger inside. Escape and a backdrop click close it.
 */
export function openTopLayerDialog(content: Type<unknown> = NestedContent): OverlayRef {
  const overlay = TestBed.inject(Overlay);
  const ref = overlay.create({
    usePopover: true,
    hasBackdrop: true,
    panelClass: 'foreign-dialog',
    width: '400px',
    height: '300px',
    positionStrategy: overlay.position().global().centerHorizontally().centerVertically(),
  });

  ref.keydownEvents().subscribe((event) => {
    if (event.key === 'Escape') {
      ref.dispose();
    }
  });
  ref.backdropClick().subscribe(() => {
    ref.dispose();
  });
  ref.attach(new ComponentPortal(content));

  return ref;
}

/** Content with a text field first, a button and a list that scrolls by itself. */
@Component({
  selector: 'arn-overlay-form-content',
  templateUrl: './overlay-form-content.html',
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormContent {}

export function overlayContainer(): HTMLElement {
  return TestBed.inject(OverlayContainer).getContainerElement();
}

/** The host element (stacking context) of every overlay in the DOM, bottom to top. */
export function overlayHosts(): HTMLElement[] {
  return Array.from(overlayContainer().querySelectorAll<HTMLElement>('.arn-overlay-host'));
}

export function overlayPanes(): HTMLElement[] {
  return Array.from(overlayContainer().querySelectorAll<HTMLElement>('.arn-overlay-pane'));
}

export function overlayBackdrops(): HTMLElement[] {
  return Array.from(overlayContainer().querySelectorAll<HTMLElement>('.arn-overlay-backdrop'));
}

export function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

/**
 * Long enough for a scroll event, the IntersectionObserver callback of its frame and what they
 * schedule: three frames, each followed by a task.
 */
export async function frames(): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await nextFrame();
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/** Renders, then waits until the overlay is positioned and the initial focus has moved. */
export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  await nextFrame();
}

/** `items.at(index)` that fails the test instead of returning `undefined`. */
export function at<T>(items: readonly T[], index: number): T {
  const item = items.at(index);

  if (item === undefined) {
    throw new Error(`No item at index ${String(index)} (length ${String(items.length)})`);
  }

  return item;
}

/** `querySelector()` that fails the test instead of returning `null`. */
export function query(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`No ${selector}`);
  }

  return found;
}

/** The test frame's window, read the way `pressEscape()` reads the document. */
function view(): Window {
  const frame = overlayContainer().ownerDocument.defaultView;

  if (!frame) {
    throw new Error('No window: the overlay history helpers need a browser.');
  }

  return frame;
}

/** The URL now, to give back to `restoreUrl()`. */
export function currentUrl(): string {
  return view().location.href;
}

/** Resolves on the next `type` event on the window, after Angular's own listeners have run. */
function nextWindowEvent(type: 'popstate' | 'hashchange'): Promise<void> {
  return new Promise((resolve) => {
    view().addEventListener(
      type,
      () => {
        resolve();
      },
      { once: true },
    );
  });
}

/**
 * Real browser history: adds an entry for the same URL, then goes back to the previous one. The
 * browser fires `popstate`, which Angular's `Location` reads.
 */
export async function goBack(): Promise<void> {
  history.pushState(history.state, '', currentUrl());

  const popped = nextWindowEvent('popstate');

  history.back();
  await popped;
}

let hashes = 0;

/**
 * Real browser history: moves to a new fragment of the page, as a link to `#…` would. Restore the
 * URL afterwards with `restoreUrl()`.
 */
export async function changeHash(): Promise<void> {
  const changed = nextWindowEvent('hashchange');

  hashes += 1;
  view().location.hash = `arn-test-${String(hashes)}`;
  await changed;
}

/** Puts the URL back as it was, without a new history entry or a navigation event. */
export function restoreUrl(href: string): void {
  history.replaceState(history.state, '', href);
}

export function pressEscape(): void {
  overlayContainer().ownerDocument.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
  );
}

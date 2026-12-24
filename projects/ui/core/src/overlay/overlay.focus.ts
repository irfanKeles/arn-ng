import { activeElement } from './overlay.inherit';
import type { OriginScroller } from './overlay.scroll';
import { renderedAncestors } from './overlay.tree';
import type { ArnOverlayPreset } from './overlay.types';

/** The elements each open panel (and its backdrop) was opened from, to follow it to the one below. */
const openers = new WeakMap<Element, readonly Element[]>();

/** Where focus goes when a panel closes, and when that element is gone, the panel it was in. */
interface ReturnTarget {
  readonly element: HTMLElement;
  readonly next: ReturnTarget | undefined;
}

const returnTargets = new WeakMap<Element, ReturnTarget>();

/** Called for the panel and for its backdrop, which is not always next to the panel in the DOM. */
export function rememberOpeners(part: Element, from: readonly Element[]): void {
  openers.set(part, from);
}

/** Whether `element` is in `pane`, or in an overlay (its backdrop included) opened from it. */
export function isInside(pane: Element, element: Element): boolean {
  const pending = [element];
  const visited = new Set<Element>();

  for (let from = pending.pop(); from; from = pending.pop()) {
    for (const ancestor of renderedAncestors(from)) {
      if (ancestor === pane) {
        return true;
      }

      if (!visited.has(ancestor)) {
        visited.add(ancestor);
        pending.push(...(openers.get(ancestor) ?? []));
      }
    }
  }

  return false;
}

export function rememberReturnTarget(pane: Element, element: HTMLElement): void {
  const panel = renderedAncestors(element).find((ancestor) => returnTargets.has(ancestor));

  returnTargets.set(pane, { element, next: panel && returnTargets.get(panel) });
}

/**
 * The element that gets focus back: the one that had it when the panel opened, or, when the panel
 * that one was in closed too (a confirmation that closes everything), the one before it.
 */
export function returnTarget(pane: Element): HTMLElement | undefined {
  let target = returnTargets.get(pane);

  while (target && !target.element.isConnected) {
    target = target.next;
  }

  return target?.element;
}

/**
 * Whether focus is lost if nobody takes it: it is nowhere, or on something the overlay is rendered
 * in (`<body>`; a modal `<dialog>`, which takes it when a backdrop inside it is clicked).
 */
export function isFocusLost(active: Element | null, host: Element | null): boolean {
  return !active || active === active.ownerDocument.body || (!!host && active.contains(host));
}

/** Input types that take no typed text. */
const NOT_TEXT = /^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/;

function isTextField(element: HTMLElement): boolean {
  return (
    element.localName === 'textarea' ||
    element.isContentEditable ||
    (element.localName === 'input' && !NOT_TEXT.test((element as HTMLInputElement).type))
  );
}

/**
 * Whether a panel stays open although its origin was scrolled out of sight. A popover does once the
 * user changed something in it: that must not be lost. A dropdown does only while focus is in a
 * text field (a searchable select) and it was not a container that scrolled: an on-screen keyboard
 * may scroll the page.
 */
export function staysOpen(
  preset: ArnOverlayPreset,
  pane: HTMLElement,
  scroller: OriginScroller,
  changed: boolean,
): boolean {
  if (preset === 'popover') {
    return changed;
  }

  if (preset !== 'dropdown' || scroller === 'container') {
    return false;
  }

  const focused = activeElement(pane.ownerDocument);

  return !!focused && isTextField(focused) && isInside(pane, focused);
}

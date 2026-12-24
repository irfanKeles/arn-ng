import type { ArnOverlayPreset } from './overlay.types';
import { activeElement } from './overlay.inherit';
import type { OriginScroller } from './overlay.scroll';
import { renderedAncestors } from './overlay.tree';

/** The element each open panel was opened from, to follow a panel back into the one below it. */
const openers = new WeakMap<Element, Element>();

export function rememberOpener(pane: Element, opener: Element): void {
  openers.set(pane, opener);
}

/** The focused element when it is in `pane` or in an overlay opened from it, however deep. */
function focusedInside(pane: HTMLElement): HTMLElement | null {
  const focused = activeElement(pane.ownerDocument);
  let from: Element | undefined = focused ?? undefined;

  while (from) {
    const ancestors: Element[] = renderedAncestors(from);

    if (ancestors.includes(pane)) {
      return focused;
    }

    const panel = ancestors.find((element) => openers.has(element));

    from = panel && openers.get(panel);
  }

  return null;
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
 * Whether a panel stays open although its origin was scrolled out of sight. A popover does while
 * focus is inside: what was typed in it must not be lost. A dropdown does only while focus is in a
 * text field (a searchable select) and it was not a container that scrolled: an on-screen keyboard
 * may scroll the page.
 */
export function staysOpenWithFocus(
  preset: ArnOverlayPreset,
  pane: HTMLElement,
  scroller: OriginScroller,
): boolean {
  if (preset === 'tooltip' || (preset === 'dropdown' && scroller === 'container')) {
    return false;
  }

  const focused = focusedInside(pane);

  return !!focused && (preset === 'popover' || isTextField(focused));
}

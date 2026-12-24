import { renderedAncestors } from './overlay.tree';

/** Where an overlay goes in the browser's top layer. */
export interface TopLayerPlace {
  /**
   * Element the host must be a child of, or `null` for the overlay container. Everything outside a
   * modal `<dialog>` is inert, and a click outside an `auto` popover closes it; a popover inside
   * them is spared both.
   */
  readonly parent: Element | null;
}

/**
 * Where to put an overlay opened from `opener`, or `null` when it does not belong in the top layer.
 * It does when the opener is already there (a Material dialog, a modal `<dialog>`, any popover):
 * whatever is in the top layer covers the rest of the page, whatever the z-index. An ancestor that
 * holds the overlay container too (`<html>` in full screen) does not count, the container is
 * already with it.
 */
export function topLayerPlace(opener: Element, container: Element): TopLayerPlace | null {
  // Without the popover API (Firefox 121-124) CDK cannot use the top layer either
  if (!('showPopover' in container)) {
    return null;
  }

  let found = false;
  let parent: Element | null = null;

  for (const element of renderedAncestors(opener)) {
    if (element.contains(container)) {
      break;
    }

    const openPopover = element.matches(':popover-open');

    found ||= openPopover || element.matches(':modal, :fullscreen');

    const holds =
      (element.localName === 'dialog' && element.matches(':modal')) ||
      (openPopover && element.getAttribute('popover') !== 'manual');

    // The overlay styles are the document's: in a shadow root the panel would have none
    if (holds && !parent && element.getRootNode() === element.ownerDocument) {
      parent = element;
    }
  }

  return found ? { parent } : null;
}

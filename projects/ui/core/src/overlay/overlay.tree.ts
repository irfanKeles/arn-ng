/** The parent as rendered: through the slot an element is assigned to and out of a shadow root. */
function renderedParent(element: Element): Element | null {
  if (element.assignedSlot) {
    return element.assignedSlot;
  }

  const parent = element.parentNode;

  // 11: a document fragment; only a shadow root has a host
  return parent?.nodeType === 11
    ? ((parent as Partial<ShadowRoot>).host ?? null)
    : element.parentElement;
}

/**
 * The element and everything it is rendered in, from the inside out. Crosses shadow roots both
 * ways; the slot of a closed shadow root cannot be seen.
 */
export function renderedAncestors(element: Element): Element[] {
  const chain: Element[] = [];

  for (let current: Element | null = element; current; current = renderedParent(current)) {
    // The ElementRef of an <ng-container> or <ng-template> is a comment
    if (current.nodeType === 1) {
      chain.push(current);
    }
  }

  return chain;
}

import { DestroyRef, effect, inject, Renderer2, type Signal } from '@angular/core';

/**
 * Turns a link (`<a>`) off while `disabled()` is true: its clicks and middle clicks are cancelled
 * and it leaves the tab order. Call it in an injection context (a constructor). `aria-disabled` and
 * the look stay with the component (a host binding and its stylesheet).
 *
 * - A host listener runs too late: the template's `(click)` and `RouterLink` are registered on the
 *   element before it. A capture listener on the target runs before the bubbling ones on the same
 *   element, so `stopImmediatePropagation` stops them.
 * - A middle click sends `auxclick`, not `click`; cancelling it keeps the link from opening (a new
 *   tab, or its target in WebKit). Only the middle button (1): the right button's `auxclick` and
 *   its context menu go through. Not reachable: the browser's context-menu "Open in new tab".
 * - A host binding would replace the consumer's `tabindex`; this keeps it while disabled and puts
 *   it back once enabled (or removes the `-1` it added when there was none).
 */
export function disabledLink(host: HTMLElement, disabled: Signal<boolean>): void {
  const renderer = inject(Renderer2);

  const cancel = (event: Event): void => {
    if (disabled()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  const cancelMiddle = (event: MouseEvent): void => {
    if (event.button === 1) {
      cancel(event);
    }
  };

  host.addEventListener('click', cancel, { capture: true });
  host.addEventListener('auxclick', cancelMiddle, { capture: true });
  inject(DestroyRef).onDestroy(() => {
    host.removeEventListener('click', cancel, { capture: true });
    host.removeEventListener('auxclick', cancelMiddle, { capture: true });
  });

  /** The consumer's own `tabindex`, kept while disabled; `undefined` = none kept. */
  let kept: string | null | undefined;

  effect(() => {
    if (disabled()) {
      if (kept === undefined) {
        kept = host.getAttribute('tabindex');
      }
      renderer.setAttribute(host, 'tabindex', '-1');
    } else if (kept !== undefined) {
      if (kept === null) {
        renderer.removeAttribute(host, 'tabindex');
      } else {
        renderer.setAttribute(host, 'tabindex', kept);
      }
      kept = undefined;
    }
  });
}

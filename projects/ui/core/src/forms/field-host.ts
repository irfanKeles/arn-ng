import { InjectionToken } from '@angular/core';

/**
 * Internal (exported as `ɵArnFieldHost`): what a form control of the library sees of the
 * `arn-field` around it. The control registers its native element; the field owns `id` (when the
 * element has none), `aria-describedby` and `aria-invalid` on it (decisions 2026-12, "ArnField
 * uygulaması").
 */
export interface FieldHost {
  /**
   * Called once: in the constructor when the control is the host element (ArnInput), in
   * `ngAfterViewInit` when it is in the control's own view (ArnCheckbox). A second control in the
   * same field is ignored.
   *
   * `orientation: 'horizontal'`: the control sits before its label (a checkbox); the field writes
   * `data-orientation="horizontal"` on its host and lays its parts out beside the control. Not
   * given: the field stacks its parts (an input). Inline type: no new ɵ export (4/4).
   */
  registerControl(
    element: HTMLElement,
    registration?: { readonly orientation?: 'horizontal' },
  ): void;
  /** Called when the control is destroyed. */
  unregisterControl(element: HTMLElement): void;
}

/**
 * Internal (exported as `ɵARN_FIELD`): the nearest `arn-field`. A control injects it with
 * `{ optional: true }`; without a field it does nothing, as before. Defined in core so that the
 * controls (input, checkbox, later select) and the field do not import each other.
 */
export const ARN_FIELD = new InjectionToken<FieldHost>('ArnField');

import { InjectionToken } from '@angular/core';

/**
 * Internal (exported as `ɵArnFieldHost`): what a form control of the library sees of the
 * `arn-field` around it. The control registers its native element; the field owns `id` (when the
 * element has none), `aria-describedby` and `aria-invalid` on it (decisions 2026-12, "ArnField
 * uygulaması").
 */
export interface FieldHost {
  /** Called once, in the control's constructor. A second control in the same field is ignored. */
  registerControl(element: HTMLElement): void;
  /** Called when the control is destroyed. */
  unregisterControl(element: HTMLElement): void;
}

/**
 * Internal (exported as `ɵARN_FIELD`): the nearest `arn-field`. A control injects it with
 * `{ optional: true }`; without a field it does nothing, as before. Defined in core so that the
 * controls (input, later checkbox and select) and the field do not import each other.
 */
export const ARN_FIELD = new InjectionToken<FieldHost>('ArnField');

import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { ɵARN_FIELD, ɵdevWarn } from '@arn-ng/ui/core';
import { fieldId, type FieldPart, FieldRegistry } from './field-registry';

/**
 * A label, hints and errors around one form control (`input[arnInput]` or `textarea[arnInput]`,
 * also inside an `arn-input-group`). The control finds the field through DI; the field gives it an
 * id when it has none, points the label's `for` at it, and owns its `aria-describedby` (the errors
 * when there is one, else the hints) and its `aria-invalid` (from `[invalid]`).
 *
 * The field shows and hides nothing: the template decides when an error is there (`@if`).
 *
 * @example
 * <arn-field [invalid]="showError()">
 *   <label arnFieldLabel>Email</label>
 *   <input arnInput type="email" required [formControl]="email" />
 *   @if (showError()) {
 *     <p arnFieldError>Enter your email address.</p>
 *   } @else {
 *     <p arnFieldHint>We never share it.</p>
 *   }
 * </arn-field>
 */
@Component({
  selector: 'arn-field',
  template: '<ng-content />',
  styleUrl: './field.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FieldRegistry, { provide: ɵARN_FIELD, useExisting: FieldRegistry }],
  host: {
    class: 'arn-field',
    '[attr.data-invalid]': "registry.invalid() === true ? '' : null",
    '[attr.data-disabled]': "registry.disabled() ? '' : null",
    '[attr.data-required]': "registry.required() ? '' : null",
  },
})
export class ArnField {
  /**
   * Whether the control's value is invalid now. `true` or `false`: written to the control's
   * `aria-invalid`, which also sets the error look (`false` keeps it off after a reset by code).
   * Not given: the field writes no `aria-invalid` and the browser's `:user-invalid` alone shows it.
   */
  readonly invalid = input<boolean | undefined>();

  protected readonly registry = inject(FieldRegistry);

  constructor() {
    this.registry.connectInvalid(this.invalid);
    effect(() => {
      this.registry.sync();
    });
  }
}

/** The field around a part, or `null` with a dev-mode warning. */
function injectRegistry(part: string): FieldRegistry | null {
  const registry = inject(FieldRegistry, { optional: true });

  if (registry === null) {
    ɵdevWarn(`${part} is used outside an arn-field; it is not linked to any control.`);
  }

  return registry;
}

/**
 * The label of the field: its `for` points at the control. The `*` after it is shown when the
 * control has the native `required` attribute; it is decorative (`aria-hidden`), the attribute
 * itself tells assistive technology.
 *
 * @example
 * <label arnFieldLabel>Email</label>
 */
@Component({
  selector: 'label[arnFieldLabel]',
  template:
    '<ng-content />@if (registry?.required()) {<span class="arn-field-required" aria-hidden="true">*</span>}',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'arn-field-label',
    '[attr.for]': 'registry?.controlId() ?? null',
  },
})
export class ArnFieldLabel {
  protected readonly registry = injectRegistry('arnFieldLabel');

  constructor() {
    if (inject(new HostAttributeToken('for'), { optional: true }) !== null) {
      ɵdevWarn('arn-field writes the for of arnFieldLabel; remove it from the label.');
    }
  }
}

/** Registers the host element as a part of the field, with its own id or a new one. */
function registerPart(kind: 'hint' | 'error', name: string): string {
  const registry = injectRegistry(name);
  const id = inject(new HostAttributeToken('id'), { optional: true }) ?? fieldId(kind);

  if (registry !== null) {
    const part: FieldPart = {
      id,
      element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    };

    registry.addPart(kind, part);
    inject(DestroyRef).onDestroy(() => {
      registry.removePart(kind, part);
    });
  }

  return id;
}

/**
 * A hint of the field: the control is described by it while the field has no error element.
 *
 * @example
 * <p arnFieldHint>We never share it.</p>
 */
@Directive({
  selector: '[arnFieldHint]',
  host: { class: 'arn-field-hint', '[id]': 'id' },
})
export class ArnFieldHint {
  protected readonly id = registerPart('hint', 'arnFieldHint');
}

/**
 * An error of the field: while one is in the DOM, the control is described by the errors instead
 * of the hints. Show it with `@if`; the field does not hide it.
 *
 * @example
 * @if (showError()) {
 *   <p arnFieldError>Enter your email address.</p>
 * }
 */
@Directive({
  selector: '[arnFieldError]',
  host: { class: 'arn-field-error', '[id]': 'id' },
})
export class ArnFieldError {
  protected readonly id = registerPart('error', 'arnFieldError');
}

import {
  type AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  model,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { ɵARN_FIELD } from '@arn-ng/ui/core';

/**
 * A checkbox: a native `<input type="checkbox">` with the library's look. It works without a
 * form (`[(checked)]`, `[(indeterminate)]`) and with every form API of `@angular/forms`
 * (`ngModel`, `formControl`, `formControlName`, `[formField]`) as a `FormCheckboxControl`.
 *
 * It has no content: name it with an `arn-field` label, a native `<label>` around it, or
 * `aria-label` / `aria-labelledby` (passed on to the native input). A `<label for>` that points
 * at the host does not work: the host is not a labelable element.
 *
 * @example
 * <label><arn-checkbox [(checked)]="terms" /> I accept the terms</label>
 * <arn-checkbox aria-label="Select all" [checked]="all()" [indeterminate]="some()" />
 */
@Component({
  selector: 'arn-checkbox',
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'arn-checkbox',
    '[attr.data-checked]': "checked() === true ? '' : null",
    '[attr.data-indeterminate]': "indeterminate() ? '' : null",
    '[attr.data-disabled]': "disabled() ? '' : null",
    '[attr.data-readonly]': "readonly() ? '' : null",
    // In an arn-field: the inline-control mark of the field's horizontal layout (not written alone)
    '[attr.data-field-control]': "field === null ? null : 'inline'",
    // Passed on to the native input; a static attribute is rendered on the host too, so remove it
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
  },
})
export class ArnCheckbox implements FormCheckboxControl, AfterViewInit {
  /**
   * Whether the box is checked. A form gives `null` on a classic reset: anything but `true` shows
   * an empty box (the value is not written back).
   */
  readonly checked = model(false);
  /**
   * The mixed state (a "select all" box over a partly selected list). Shown instead of the check;
   * set to `false` when the user changes the box. Not part of the form value.
   */
  readonly indeterminate = model(false);
  /** Disables the native input. A form directive sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * The native `required` of the input (in the browser: the box must be checked). A form
   * directive sets it from `Validators.required` or a template `required`.
   */
  readonly required = input(false, { transform: booleanAttribute });
  /**
   * Focusable, not dimmed, but the user cannot change it (mouse, Space, a label).
   * `aria-readonly="true"` on the native input.
   */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** The accessible name, on the native input (removed from the host). */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** The ids of the naming elements, on the native input (removed from the host). */
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  /**
   * The user has finished with the box (forms mark the control touched): on blur, and on a change
   * while the input is not focused (no blur follows it then).
   */
  readonly touch = output();

  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected readonly field = inject(ɵARN_FIELD, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  /** The native input exists from here on (it is in this component's view). */
  ngAfterViewInit(): void {
    const field = this.field;

    if (field !== null) {
      const element = this.box().nativeElement;

      // The box sits before its label: the field lays its parts out beside it
      field.registerControl(element, { orientation: 'horizontal' });
      this.destroyRef.onDestroy(() => {
        field.unregisterControl(element);
      });
    }
  }

  /** Moves focus to the native input (`[formField]` calls it for `focusBoundControl`). */
  focus(options?: FocusOptions): void {
    this.box().nativeElement.focus(options);
  }

  protected onClick(event: MouseEvent): void {
    if (this.readonly()) {
      event.preventDefault();
    }
  }

  /**
   * The user changed the box. When the input is not focused (WebKit gives a checkbox no focus on
   * a mouse or label click, and blurs a focused one before the change), no blur will follow:
   * touch now. After `checked` is set, so a blur-updated form takes the new value with the touch.
   */
  protected onChange(): void {
    const element = this.box().nativeElement;
    const root = element.getRootNode() as Document | ShadowRoot;

    this.indeterminate.set(false);
    this.checked.set(element.checked);

    if (root.activeElement !== element) {
      this.touch.emit();
    }
  }
}

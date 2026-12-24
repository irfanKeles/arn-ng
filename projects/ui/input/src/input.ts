import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { type ArnSize, ɵARN_FIELD, ɵinjectArnDefault } from '@arn-ng/ui/core';
import type { ArnInputVariant } from './input.types';

/**
 * Styles a native `<input>` (text, email, password, search) or `<textarea>`. The element stays the
 * element: `type`, `name`, `autocomplete`, `required`, `disabled`, `readonly`, `aria-*` and the
 * form directives of `@angular/forms` work as they always do. The styles come with the component;
 * the tokens come from `@arn-ng/ui/theme.css`.
 *
 * On its own it writes no `aria-invalid` and no `required`: the error look follows
 * `aria-invalid="true"` (set by the application) and the browser's `:user-invalid`. Inside an
 * `arn-field` it registers with the field, which then owns its `id` (when it has none),
 * `aria-describedby` and `aria-invalid`.
 *
 * @example
 * <input arnInput type="email" id="email" autocomplete="email" required />
 * <input arnInput inputSize="sm" type="search" aria-label="Search" />
 * <input arnInput variant="filled" id="city" />
 * <textarea arnInput id="notes"></textarea>
 */
@Component({
  selector: 'input[arnInput], textarea[arnInput]',
  // Keeps the static content of a <textarea> (an empty template removes it; decisions 2026-11)
  template: '<ng-content />',
  styleUrl: './input.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'arn-input',
    '[attr.data-size]': 'resolvedSize()',
    '[attr.data-variant]': 'resolvedVariant()',
  },
})
export class ArnInput {
  /**
   * Height, padding and font size. Not given: `defaults.input.size` of the config, else the `size`
   * config (default `md`). Named `inputSize` because `size` is a native attribute of `<input>`
   * (its width in characters).
   */
  readonly inputSize = input<ArnSize>();

  /**
   * `outline` (a border only) or `filled` (a neutral fill too). Not given: `defaults.input.variant`
   * of the config, else `outline`. Inside an `arn-input-group` the group's variant decides the look.
   */
  readonly variant = input<ArnInputVariant>();

  protected readonly resolvedSize = ɵinjectArnDefault('input', 'size', this.inputSize);
  protected readonly resolvedVariant = ɵinjectArnDefault('input', 'variant', this.variant);

  constructor() {
    // The nearest arn-field, through DI only (decisions 2026-12, "ArnField uygulaması")
    const field = inject(ɵARN_FIELD, { optional: true });

    if (field !== null) {
      const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

      field.registerControl(element);
      inject(DestroyRef).onDestroy(() => {
        field.unregisterControl(element);
      });
    }
  }
}

import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { type ArnSize, ɵinjectArnDefault } from '@arn-ng/ui/core';

/**
 * Styles a native `<input>` (text, email, password, search) or `<textarea>`. The element stays the
 * element: `type`, `name`, `autocomplete`, `required`, `disabled`, `readonly`, `aria-*` and the
 * form directives of `@angular/forms` work as they always do. The styles come with the component;
 * the tokens come from `@arn-ng/ui/theme.css`.
 *
 * It writes no `aria-invalid` and no `required`: the error look follows `aria-invalid="true"` (set
 * by the application) and the browser's `:user-invalid`.
 *
 * @example
 * <input arnInput type="email" id="email" autocomplete="email" required />
 * <input arnInput inputSize="sm" type="search" aria-label="Search" />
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
  },
})
export class ArnInput {
  /**
   * Height, padding and font size. Not given: `defaults.input.size` of the config, else the `size`
   * config (default `md`). Named `inputSize` because `size` is a native attribute of `<input>`
   * (its width in characters).
   */
  readonly inputSize = input<ArnSize>();

  protected readonly resolvedSize = ɵinjectArnDefault('input', 'size', this.inputSize);
}

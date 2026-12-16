import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-field-errors-example',
  imports: [
    ArnButton,
    ArnField,
    ArnFieldError,
    ArnFieldHint,
    ArnFieldLabel,
    ArnInput,
    ReactiveFormsModule,
  ],
  templateUrl: './errors.example.html',
  styleUrl: './errors.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldErrorsExampleComponent {
  // The required attribute in the template gives the validation and the native required state
  protected readonly email = new FormControl('', { nonNullable: true });

  // Invalid and touched, the field's own timing for aria-invalid: reset() makes the control
  // untouched, so the error goes and the field writes aria-invalid="false", which also turns off
  // the browser's :user-invalid look
  protected showError(): boolean {
    return this.email.invalid && this.email.touched;
  }
}

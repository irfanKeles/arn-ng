import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-input-forms-example',
  imports: [ArnInput, ReactiveFormsModule],
  templateUrl: './forms.example.html',
  styleUrl: './forms.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputFormsExampleComponent {
  // The required attribute in the template gives the validation and the native required state
  protected readonly email = new FormControl('', { nonNullable: true });

  // No form path writes aria-invalid: the template binds it, "true" or "false". "false" also
  // keeps the error look off after reset(), which leaves the browser's :user-invalid on
  protected showError(): boolean {
    return this.email.invalid && this.email.touched;
  }
}

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-invalid-example',
  imports: [ArnButton, ArnInput, ArnInputGroup, ReactiveFormsModule],
  templateUrl: './invalid.example.html',
  styleUrl: './invalid.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupInvalidExampleComponent {
  // The required attribute in the template gives the validation and the native required state
  protected readonly email = new FormControl('', { nonNullable: true });

  // No form path writes aria-invalid: the template binds it, "true" or "false". "false" also
  // keeps the error look off after reset(), which leaves the browser's :user-invalid on
  protected showError(): boolean {
    return this.email.invalid && this.email.touched;
  }
}

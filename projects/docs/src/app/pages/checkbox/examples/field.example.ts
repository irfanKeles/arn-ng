import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';

@Component({
  selector: 'docs-checkbox-field-example',
  imports: [ArnCheckbox, ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel, ReactiveFormsModule],
  templateUrl: './field.example.html',
  styleUrl: './field.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxFieldExampleComponent {
  // requiredTrue: an unchecked box is invalid. The template's required adds the * and the native
  // attribute (Validators.required alone would accept an unchecked box).
  protected readonly terms = new FormControl(false, {
    nonNullable: true,
    validators: (control) => Validators.requiredTrue(control),
  });
}

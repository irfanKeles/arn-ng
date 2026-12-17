import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';

@Component({
  selector: 'docs-checkbox-forms-example',
  imports: [ArnCheckbox, FormField, FormsModule, ReactiveFormsModule],
  templateUrl: './forms.example.html',
  styleUrl: './forms.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxFormsExampleComponent {
  protected readonly model = signal({ newsletter: true });
  protected readonly settings = form(this.model);
  protected readonly updates = new FormControl(false, { nonNullable: true });
  protected readonly tips = signal(false);
}

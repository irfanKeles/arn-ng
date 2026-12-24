import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { ArnField, ArnFieldError, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnSelect } from '@arn-ng/ui/select';

interface Order {
  size: string | null;
}

@Component({
  selector: 'docs-select-forms-example',
  imports: [
    ArnField,
    ArnFieldError,
    ArnFieldLabel,
    ArnSelect,
    FormField,
    FormsModule,
    ReactiveFormsModule,
  ],
  templateUrl: './forms.example.html',
  styleUrl: './forms.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectFormsExampleComponent {
  protected readonly sizes = ['S', 'M', 'L'];
  protected readonly colors = ['Black', 'White'];
  protected readonly wraps = ['None', 'Gift wrap'];

  protected readonly model = signal<Order>({ size: null });
  protected readonly order = form(this.model, (path) => {
    required(path.size);
  });
  // Validators.required itself, not a function that calls it: Angular finds it by reference to
  // set required on the select
  // eslint-disable-next-line @typescript-eslint/unbound-method
  protected readonly color = new FormControl<string | null>('Black', Validators.required);
  protected readonly wrap = signal<string | null>('None');
}

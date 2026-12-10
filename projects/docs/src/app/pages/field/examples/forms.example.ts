import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-field-forms-example',
  imports: [ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel, ArnInput, FormField],
  templateUrl: './forms.example.html',
  styleUrl: './forms.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldFormsExampleComponent {
  private readonly model = signal({ name: '' });

  protected readonly profile = form(this.model, (path) => {
    required(path.name);
  });

  protected readonly showError = computed(
    () => this.profile.name().invalid() && this.profile.name().touched(),
  );
}

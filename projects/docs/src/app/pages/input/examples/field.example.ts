import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-input-field-example',
  imports: [ArnInput],
  templateUrl: './field.example.html',
  styleUrl: './field.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputFieldExampleComponent {}

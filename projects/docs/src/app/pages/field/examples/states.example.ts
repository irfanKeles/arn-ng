import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnField, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-field-states-example',
  imports: [ArnField, ArnFieldHint, ArnFieldLabel, ArnInput],
  templateUrl: './states.example.html',
  styleUrl: './states.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldStatesExampleComponent {}

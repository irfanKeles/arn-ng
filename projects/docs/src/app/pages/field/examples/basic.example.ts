import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnField, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-field-basic-example',
  imports: [ArnField, ArnFieldHint, ArnFieldLabel, ArnInput],
  templateUrl: './basic.example.html',
  styleUrl: './basic.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldBasicExampleComponent {}

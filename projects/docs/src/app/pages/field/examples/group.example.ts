import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnField, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-field-group-example',
  imports: [ArnField, ArnFieldHint, ArnFieldLabel, ArnInput, ArnInputGroup],
  templateUrl: './group.example.html',
  styleUrl: './group.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldGroupExampleComponent {}

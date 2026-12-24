import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-variants-example',
  imports: [ArnInput, ArnInputGroup],
  templateUrl: './variants.example.html',
  styleUrl: './variants.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupVariantsExampleComponent {}

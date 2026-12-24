import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-input-variants-example',
  imports: [ArnInput],
  templateUrl: './variants.example.html',
  styleUrl: './variants.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputVariantsExampleComponent {}

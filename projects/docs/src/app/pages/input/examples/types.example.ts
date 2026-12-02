import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-input-types-example',
  imports: [ArnInput],
  templateUrl: './types.example.html',
  styleUrl: './types.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputTypesExampleComponent {}

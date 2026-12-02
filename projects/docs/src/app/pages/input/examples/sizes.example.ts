import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-input-sizes-example',
  imports: [ArnInput],
  templateUrl: './sizes.example.html',
  styleUrl: './sizes.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputSizesExampleComponent {}

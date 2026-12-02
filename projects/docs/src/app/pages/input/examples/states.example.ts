import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'docs-input-states-example',
  imports: [ArnInput],
  templateUrl: './states.example.html',
  styleUrl: './states.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputStatesExampleComponent {}

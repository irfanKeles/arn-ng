import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';

@Component({
  selector: 'docs-checkbox-states-example',
  imports: [ArnCheckbox],
  templateUrl: './states.example.html',
  styleUrl: './states.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxStatesExampleComponent {}

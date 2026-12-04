import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-states-example',
  imports: [ArnButton, ArnInput, ArnInputGroup],
  templateUrl: './states.example.html',
  styleUrl: './states.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupStatesExampleComponent {}

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnSelect } from '@arn-ng/ui/select';

@Component({
  selector: 'docs-select-states-example',
  imports: [ArnSelect],
  templateUrl: './states.example.html',
  styleUrl: './states.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectStatesExampleComponent {
  protected readonly sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  protected readonly plans = ['Free', 'Team', 'Company'];
}

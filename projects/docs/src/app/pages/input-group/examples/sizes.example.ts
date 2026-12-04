import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { type ArnSize } from '@arn-ng/ui/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-sizes-example',
  imports: [ArnButton, ArnInput, ArnInputGroup],
  templateUrl: './sizes.example.html',
  styleUrl: './sizes.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupSizesExampleComponent {
  protected readonly sizes: readonly { size: ArnSize; label: string }[] = [
    { size: 'xs', label: 'Extra small' },
    { size: 'sm', label: 'Small' },
    { size: 'md', label: 'Medium' },
    { size: 'lg', label: 'Large' },
    { size: 'xl', label: 'Extra large' },
  ];
}

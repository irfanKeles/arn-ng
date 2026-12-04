import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-rtl-example',
  imports: [ArnButton, ArnInput, ArnInputGroup],
  templateUrl: './rtl.example.html',
  styleUrl: './rtl.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupRtlExampleComponent {}

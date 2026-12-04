import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-addon-example',
  imports: [ArnInput, ArnInputGroup],
  templateUrl: './addon.example.html',
  styleUrl: './addon.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupAddonExampleComponent {}

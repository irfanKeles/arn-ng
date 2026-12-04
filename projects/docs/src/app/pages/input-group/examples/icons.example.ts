import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-icons-example',
  imports: [ArnInput, ArnInputGroup],
  templateUrl: './icons.example.html',
  styleUrl: './icons.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupIconsExampleComponent {}

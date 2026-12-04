import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-basic-example',
  imports: [ArnInput, ArnInputGroup],
  templateUrl: './basic.example.html',
  styleUrl: './basic.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupBasicExampleComponent {}

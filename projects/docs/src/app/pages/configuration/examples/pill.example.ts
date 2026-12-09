import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';

@Component({
  selector: 'docs-configuration-pill-example',
  imports: [ArnButton],
  templateUrl: './pill.example.html',
  styleUrl: './pill.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationPillExampleComponent {}

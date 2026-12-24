import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';

@Component({
  selector: 'docs-button-severity-example',
  imports: [ArnButton],
  templateUrl: './severity.example.html',
  styleUrl: './severity.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonSeverityExampleComponent {}

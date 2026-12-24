import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnBadge } from '@arn-ng/ui/badge';

@Component({
  selector: 'docs-badge-severity-example',
  imports: [ArnBadge],
  templateUrl: './severity.example.html',
  styleUrl: './severity.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeSeverityExampleComponent {}

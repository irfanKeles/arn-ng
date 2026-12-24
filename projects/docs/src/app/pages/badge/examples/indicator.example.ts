import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnBadge } from '@arn-ng/ui/badge';

@Component({
  selector: 'docs-badge-indicator-example',
  imports: [ArnBadge],
  templateUrl: './indicator.example.html',
  styleUrl: './indicator.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeIndicatorExampleComponent {}

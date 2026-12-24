import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnBadge } from '@arn-ng/ui/badge';

@Component({
  selector: 'docs-badge-own-class-example',
  imports: [ArnBadge],
  templateUrl: './own-class.example.html',
  styleUrl: './own-class.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeOwnClassExampleComponent {}

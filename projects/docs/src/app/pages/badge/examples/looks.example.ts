import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ArnBadgeVariant, ArnBadge, type ArnSeverity } from '@arn-ng/ui/badge';

@Component({
  selector: 'docs-badge-looks-example',
  imports: [ArnBadge],
  templateUrl: './looks.example.html',
  styleUrl: './looks.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeLooksExampleComponent {
  protected readonly severities: readonly ArnSeverity[] = [
    'primary',
    'secondary',
    'success',
    'info',
    'warning',
    'destructive',
  ];
  protected readonly variants: readonly ArnBadgeVariant[] = ['solid', 'soft', 'outline'];
}

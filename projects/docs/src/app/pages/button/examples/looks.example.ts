import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ArnButtonVariant, ArnButton, type ArnSeverity } from '@arn-ng/ui/button';

@Component({
  selector: 'docs-button-looks-example',
  imports: [ArnButton],
  templateUrl: './looks.example.html',
  styleUrl: './looks.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonLooksExampleComponent {
  protected readonly severities: readonly ArnSeverity[] = [
    'primary',
    'secondary',
    'success',
    'info',
    'warning',
    'destructive',
  ];
  protected readonly variants: readonly ArnButtonVariant[] = ['solid', 'outline', 'ghost', 'link'];
}

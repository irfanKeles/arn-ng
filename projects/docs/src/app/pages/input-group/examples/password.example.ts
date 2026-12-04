import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-password-example',
  imports: [ArnButton, ArnInput, ArnInputGroup],
  templateUrl: './password.example.html',
  styleUrl: './password.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupPasswordExampleComponent {
  // A toggle button: its name stays "Show password", aria-pressed says whether it is on
  protected readonly shown = signal(false);

  protected toggle(): void {
    this.shown.update((shown) => !shown);
  }
}

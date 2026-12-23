import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';

@Component({
  selector: 'docs-button-custom-colors-example',
  imports: [ArnButton],
  templateUrl: './custom-colors.example.html',
  styleUrl: './custom-colors.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonCustomColorsExampleComponent {}

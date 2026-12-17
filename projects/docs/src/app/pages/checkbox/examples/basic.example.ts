import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';

@Component({
  selector: 'docs-checkbox-basic-example',
  imports: [ArnCheckbox],
  templateUrl: './basic.example.html',
  styleUrl: './basic.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxBasicExampleComponent {
  protected readonly terms = signal(false);
}

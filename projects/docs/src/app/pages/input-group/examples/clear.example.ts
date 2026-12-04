import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

@Component({
  selector: 'docs-input-group-clear-example',
  imports: [ArnButton, ArnInput, ArnInputGroup],
  templateUrl: './clear.example.html',
  styleUrl: './clear.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupClearExampleComponent {
  protected readonly query = signal('');

  private readonly field = viewChild.required<string, ElementRef<HTMLInputElement>>('field', {
    read: ElementRef,
  });

  protected update(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.query.set(event.target.value);
    }
  }

  // The button goes away with the text: focus moves to the input first, so it is not lost
  protected clear(): void {
    this.query.set('');
    this.field().nativeElement.focus();
  }
}

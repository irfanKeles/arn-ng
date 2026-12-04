import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

/** How long the made-up availability check takes. */
export const CHECK_MS = 600;

@Component({
  selector: 'docs-input-group-loading-example',
  imports: [ArnInput, ArnInputGroup],
  templateUrl: './loading.example.html',
  styleUrl: './loading.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupLoadingExampleComponent {
  protected readonly checking = signal(false);
  protected readonly result = signal('');

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
    });
  }

  // Stands in for a request to the server: every name is free here
  protected check(event: Event): void {
    const name = event.target instanceof HTMLInputElement ? event.target.value : '';

    clearTimeout(this.timer);
    this.result.set('');
    this.checking.set(name !== '');

    if (name === '') {
      return;
    }

    this.timer = setTimeout(() => {
      this.checking.set(false);
      this.result.set(`${name} is available.`);
    }, CHECK_MS);
  }
}

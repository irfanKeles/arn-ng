import { Component, signal } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'app-greeting',
  imports: [ArnButton, ArnInput],
  templateUrl: './greeting.html',
})
export class Greeting {
  protected readonly name = signal('');
  protected readonly message = signal('');

  protected onInput(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected greet(): void {
    this.message.set(`Hello, ${this.name().trim() || 'world'}!`);
  }
}

import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';

interface Channel {
  readonly name: string;
  readonly on: boolean;
}

@Component({
  selector: 'docs-checkbox-select-all-example',
  imports: [ArnCheckbox],
  templateUrl: './select-all.example.html',
  styleUrl: './select-all.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxSelectAllExampleComponent {
  protected readonly channels = signal<readonly Channel[]>([
    { name: 'Email', on: true },
    { name: 'SMS', on: false },
    { name: 'Push notifications', on: false },
  ]);

  protected readonly all = computed(() => this.channels().every((channel) => channel.on));
  protected readonly some = computed(
    () => !this.all() && this.channels().some((channel) => channel.on),
  );

  protected setAll(on: boolean): void {
    this.channels.update((channels) => channels.map((channel) => ({ ...channel, on })));
  }

  protected set(index: number, on: boolean): void {
    this.channels.update((channels) =>
      channels.map((channel, i) => (i === index ? { ...channel, on } : channel)),
    );
  }
}

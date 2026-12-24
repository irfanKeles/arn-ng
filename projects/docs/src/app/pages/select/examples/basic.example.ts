import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ArnField, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnSelect } from '@arn-ng/ui/select';

interface City {
  id: number;
  name: string;
}

@Component({
  selector: 'docs-select-basic-example',
  imports: [ArnField, ArnFieldLabel, ArnSelect],
  templateUrl: './basic.example.html',
  styleUrl: './basic.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectBasicExampleComponent {
  protected readonly cities: readonly City[] = [
    { id: 6, name: 'Ankara' },
    { id: 34, name: 'Istanbul' },
    { id: 35, name: 'Izmir' },
    { id: 7, name: 'Antalya' },
  ];
  protected readonly cityId = signal<number | null>(null);
}

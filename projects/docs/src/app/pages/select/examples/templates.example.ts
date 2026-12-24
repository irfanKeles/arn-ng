import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ArnField, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnSelect, ArnSelectOptionTemplate, ArnSelectValueTemplate } from '@arn-ng/ui/select';

interface Person {
  id: number;
  name: string;
  role: string;
}

@Component({
  selector: 'docs-select-templates-example',
  imports: [ArnField, ArnFieldLabel, ArnSelect, ArnSelectOptionTemplate, ArnSelectValueTemplate],
  templateUrl: './templates.example.html',
  styleUrl: './templates.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectTemplatesExampleComponent {
  protected readonly people: readonly Person[] = [
    { id: 1, name: 'Ada Lovelace', role: 'Owner' },
    { id: 2, name: 'Grace Hopper', role: 'Editor' },
    { id: 3, name: 'Alan Turing', role: 'Viewer' },
  ];
  protected readonly person = signal<Person | null>(null);
}

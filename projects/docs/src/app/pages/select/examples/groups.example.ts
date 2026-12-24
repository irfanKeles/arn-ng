import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ArnField, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnSelect } from '@arn-ng/ui/select';

interface Product {
  sku: string;
  name: string;
  kind: string;
  stock: number;
}

@Component({
  selector: 'docs-select-groups-example',
  imports: [ArnField, ArnFieldLabel, ArnSelect],
  templateUrl: './groups.example.html',
  styleUrl: './groups.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectGroupsExampleComponent {
  protected readonly products: readonly Product[] = [
    { sku: 'APL', name: 'Apple', kind: 'Fruit', stock: 12 },
    { sku: 'LEK', name: 'Leek', kind: 'Vegetable', stock: 4 },
    { sku: 'BAN', name: 'Banana', kind: 'Fruit', stock: 0 },
    { sku: 'KAL', name: 'Kale', kind: 'Vegetable', stock: 7 },
  ];
  protected readonly sku = signal<string | null>(null);

  // A function lives in the class; the template only names it
  protected readonly soldOut = (product: Product): boolean => product.stock === 0;
}

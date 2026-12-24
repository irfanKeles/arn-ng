import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnField, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnSelect } from '@arn-ng/ui/select';

interface Country {
  code: string;
  name: string;
}

@Component({
  selector: 'docs-select-loading-example',
  imports: [ArnButton, ArnField, ArnFieldLabel, ArnSelect],
  templateUrl: './loading.example.html',
  styleUrl: './loading.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectLoadingExampleComponent {
  protected readonly countries = signal<readonly Country[]>([]);
  protected readonly loading = signal(false);
  /** Known before the list is: its label shows when the options come. */
  protected readonly code = signal<string | null>('TR');

  protected loadOnce(): void {
    if (this.countries().length === 0) {
      this.load();
    }
  }

  protected load(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    // Stands in for a request
    setTimeout(() => {
      this.countries.set([
        { code: 'DE', name: 'Germany' },
        { code: 'NL', name: 'Netherlands' },
        { code: 'TR', name: 'Turkey' },
      ]);
      this.loading.set(false);
    }, 2000);
  }
}

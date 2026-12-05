import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CodeBlockComponent } from '../code/code-block.component';
import { CopyButtonComponent } from '../code/copy-button.component';
import type { DocsCodeLanguage } from '../code/docs-code';

export { COPIED_RESET_MS } from '../code/copy-button.component';

type ExampleFileId = 'html' | 'ts' | 'css';

interface ExampleFile {
  readonly id: ExampleFileId;
  readonly label: string;
  readonly language: DocsCodeLanguage;
}

const HTML_FILE: ExampleFile = { id: 'html', label: 'HTML', language: 'html' };
const TS_FILE: ExampleFile = { id: 'ts', label: 'TS', language: 'typescript' };
const CSS_FILE: ExampleFile = { id: 'css', label: 'CSS', language: 'css' };

/** How many lines of the template the closed card shows. */
export const PEEK_LINES = 5;

let nextId = 0;

/**
 * An example card: the running demo (projected content) and, under it in the same frame, its code.
 * Closed, the code area shows the first lines of the template faded, "View Code" in the middle and
 * a copy button (the template) in the corner. View Code opens the template: options on top (HTML,
 * TS and, if the example has one, CSS) with the copy button at their end, the numbered code, and
 * "Hide code" at the bottom. `html`, `ts` and `css` are the texts of the files the demo is
 * compiled from.
 */
@Component({
  selector: 'docs-example',
  imports: [CodeBlockComponent, CopyButtonComponent],
  templateUrl: './example.component.html',
  styleUrl: './example.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExampleComponent {
  private readonly id = `docs-example-${String(nextId++)}`;
  private readonly injector = inject(Injector);
  private readonly optionButtons = viewChildren<ElementRef<HTMLButtonElement>>('option');
  private readonly viewCodeButton = viewChild<ElementRef<HTMLButtonElement>>('viewCode');
  private readonly copyButton = viewChild.required(CopyButtonComponent);

  /** The text of the example's template file. */
  readonly html = input.required<string>();
  /** The text of the example's component file. */
  readonly ts = input.required<string>();
  /** The text of the example's stylesheet; without it there is no CSS option. */
  readonly css = input<string>();

  protected readonly files = computed<readonly ExampleFile[]>(() =>
    this.css() === undefined ? [HTML_FILE, TS_FILE] : [HTML_FILE, TS_FILE, CSS_FILE],
  );
  protected readonly codeId = `${this.id}-code`;
  protected readonly open = signal(false);
  /** The chosen file while the code is shown. */
  private readonly selected = signal<ExampleFileId>('html');
  /** The chosen file; back to HTML if it goes away. */
  protected readonly activeFile = computed(
    () => this.files().find((file) => file.id === this.selected()) ?? HTML_FILE,
  );
  protected readonly shownCode = computed(() => {
    switch (this.activeFile().id) {
      case 'html':
        return this.html();
      case 'ts':
        return this.ts();
      case 'css':
        return this.css() ?? '';
    }
  });
  /** The first lines of the template, shown faded while the code is hidden. */
  protected readonly peek = computed(() => this.html().split('\n').slice(0, PEEK_LINES).join('\n'));
  /** What the copy button copies: the shown file, or the template while the code is hidden. */
  protected readonly copyText = computed(() => (this.open() ? this.shownCode() : this.html()));

  protected pressed(id: ExampleFileId): boolean {
    return this.open() && this.activeFile().id === id;
  }

  /**
   * Shows a file. Choosing the shown file again keeps it shown. From the closed card (View Code,
   * which goes away), focus moves to the pressed option.
   */
  protected select(id: ExampleFileId): void {
    if (this.pressed(id)) {
      return;
    }

    const opening = !this.open();

    this.selected.set(id);
    this.open.set(true);
    this.copyButton().reset();

    if (opening) {
      this.afterRender(() => {
        const index = this.files().indexOf(this.activeFile());

        this.optionButtons()[index]?.nativeElement.focus();
      });
    }
  }

  /** Hides the code. The hide button goes away with it, so focus moves to View Code. */
  protected hide(): void {
    this.open.set(false);
    this.selected.set('html');
    this.copyButton().reset();
    this.afterRender(() => {
      this.viewCodeButton()?.nativeElement.focus();
    });
  }

  private afterRender(action: () => void): void {
    afterNextRender({ read: action }, { injector: this.injector });
  }
}

// Used in specs only; not exported from the entry point.
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  signal,
  type TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounce, disabled, form, FormField, required } from '@angular/forms/signals';
import {
  ArnConfigDirective,
  type ArnInputVariant,
  type ArnOverlayCloseReason,
  ArnOverlayService,
  type ArnSize,
} from '@arn-ng/ui/core';
import { ArnField, ArnFieldLabel } from '@arn-ng/ui/field';
import { userEvent } from 'vitest/browser';
import { ArnInput } from '../../input/src/input';
import { ArnSelect } from './select';
import { ArnSelectOptionTemplate, ArnSelectValueTemplate } from './select-templates';

export interface Fruit {
  id: string;
  name: string;
  off?: boolean;
  kind?: string | null;
}

export const FRUITS: readonly Fruit[] = [
  { id: 'a', name: 'Apple' },
  { id: 'b', name: 'Banana' },
  { id: 'c', name: 'Cherry' },
  { id: 'o', name: 'Coconut' },
  { id: 'd', name: 'Date', off: true },
  { id: 'e', name: 'Elderberry' },
  { id: 'y', name: 'New York' },
  { id: 'z', name: 'New Zealand' },
];

export const GROUPED: readonly Fruit[] = [
  { id: 'a', name: 'Apple', kind: 'Fruit' },
  { id: 'b', name: 'Banana', kind: 'Fruit' },
  { id: 'k', name: 'Kale', kind: 'Vegetable' },
  { id: 'l', name: 'Leek', kind: 'Vegetable' },
];

export const many = (count: number): Fruit[] =>
  Array.from({ length: count }, (_, i) => ({ id: String(i), name: `Item ${String(i)}` }));

/** The template is set per test (`make()`); the fields are what it binds. */
@Component({
  selector: 'arn-select-host',
  imports: [
    ArnSelect,
    ArnSelectOptionTemplate,
    ArnSelectValueTemplate,
    ArnConfigDirective,
    ArnField,
    ArnFieldLabel,
    ArnInput,
    FormField,
    FormsModule,
    ReactiveFormsModule,
  ],
  // Replaced in every test; it uses the imports so the compiler keeps them
  templateUrl: './select.testing.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectHost {
  readonly options = signal<readonly unknown[] | null | undefined>(FRUITS);
  readonly loading = signal(false);
  readonly value = signal<unknown>(null);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly required = signal(false);
  readonly invalid = signal(false);
  readonly clearable = signal(true);
  readonly size = signal<ArnSize | undefined>(undefined);
  readonly variant = signal<ArnInputVariant | undefined>(undefined);
  readonly locale = signal<string | undefined>(undefined);
  readonly shown = signal(true);
  readonly log: unknown[] = [];

  // eslint-disable-next-line @typescript-eslint/unbound-method -- the reference itself is what is looked for
  readonly control = new FormControl<unknown>(null, Validators.required);
  readonly blurControl = new FormControl<unknown>(null, { updateOn: 'blur' });
  readonly model = signal<{ x: string | null }>({ x: null });
  readonly form = form(this.model, (path) => {
    required(path.x);
    disabled(path.x, { when: () => this.disabled() });
  });
  readonly blurModel = signal<{ x: string | null }>({ x: null });
  readonly blurForm = form(this.blurModel, (path) => {
    debounce(path.x, 'blur');
  });
  ngModelValue: unknown = null;

  readonly modal = viewChild<TemplateRef<unknown>>('modal');
  readonly overlay = inject(ArnOverlayService);
  readonly injector = inject(Injector);
  readonly viewContainerRef = inject(ViewContainerRef);

  readonly nameOf = (option: Fruit): string => option.name;
  readonly idOf = (option: Fruit): string => option.id;
  readonly byId = (a: { id: unknown }, b: { id: unknown }): boolean => a.id === b.id;

  onClosed(reason: ArnOverlayCloseReason): void {
    this.log.push(['closed', reason]);
  }

  openModal(): void {
    const content = this.modal();

    if (!content) {
      throw new Error('No #modal');
    }

    this.overlay.open(content, {
      preset: 'modal',
      injector: this.injector,
      viewContainerRef: this.viewContainerRef,
    });
  }
}

export type Fixture = ComponentFixture<SelectHost>;

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Rendered, positioned, and the promises of a closed panel resolved. */
export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await sleep(20);
  await fixture.whenStable();
  await sleep(20);
}

/** An `<arn-select>` over the options of the host; by default with `[(value)]`. */
export const el = (attributes = '[(value)]="value"', content = ''): string =>
  `<arn-select [options]="options()" optionLabel="name" optionValue="id" optionDisabled="off" ` +
  `optionGroup="kind" [loading]="loading()" ${attributes}>${content}</arn-select>`;

export const field = (content: string): string =>
  `<arn-field><label arnFieldLabel>Fruit</label>${content}</arn-field>`;

let current: Fixture | undefined;
let styles: HTMLStyleElement[] = [];

export async function make(template: string, setup?: (host: SelectHost) => void): Promise<Fixture> {
  TestBed.overrideTemplate(
    SelectHost,
    `<button class="before">before</button><div>${template}</div><button class="after">after</button>` +
      '<div class="outside" style="position: fixed; inset: auto 20px 20px auto">outside</div>',
  );

  const fixture = TestBed.createComponent(SelectHost);

  current = fixture;
  setup?.(fixture.componentInstance);
  fixture.autoDetectChanges();
  await settle(fixture);

  return fixture;
}

export function cleanup(): void {
  current?.destroy();
  current = undefined;
  styles.forEach((style) => {
    style.remove();
  });
  styles = [];
  page().defaultView?.scrollTo(0, 0);
}

/** Unlayered page CSS, as a consumer writes it; removed by `cleanup()`. */
export function css(text: string): void {
  const style = page().createElement('style');

  style.textContent = text;
  page().head.append(style);
  styles.push(style);
}

// eslint-disable-next-line no-restricted-globals -- test environment, not library code
export const page = (): Document => document;

export const find = (selector: string): HTMLElement | null =>
  page().querySelector<HTMLElement>(selector);

export function get(selector: string): HTMLElement {
  const found = find(selector);

  if (!found) {
    throw new Error(`No ${selector}`);
  }

  return found;
}

export const trigger = (): HTMLButtonElement => get('.arn-select-trigger') as HTMLButtonElement;
export const panel = (): HTMLElement | null => find('.arn-select-panel');
export const list = (): HTMLElement => get('[role=listbox]');
export const optionElements = (): HTMLElement[] =>
  Array.from(page().querySelectorAll<HTMLElement>('[role=option]'));
export const textOf = (element: Element | null | undefined): string =>
  (element?.textContent ?? '').trim();
export const labels = (): string[] => optionElements().map(textOf);
/** What is shown in the closed select: the label or the placeholder. */
export const text = (): string => textOf(get('.arn-select-value'));

export function option(label: string): HTMLElement {
  const found = optionElements().find((element) => textOf(element) === label);

  if (!found) {
    throw new Error(`No option ${label} in ${labels().join(', ')}`);
  }

  return found;
}

/** The label of the option `aria-activedescendant` of the focused element points to. */
export function active(): string | null {
  const id = page().activeElement?.getAttribute('aria-activedescendant');

  return id ? textOf(page().getElementById(id)) || `missing #${id}` : null;
}

/** The characters of a text, for `burst()`. */
export const letters = (text: string): string[] => Array.from(text);

export async function press(fixture: Fixture, keys: string): Promise<void> {
  await userEvent.keyboard(keys);
  await settle(fixture);
}

export async function click(fixture: Fixture, target: Element): Promise<void> {
  await userEvent.click(target);
  await settle(fixture);
}

/** A real Tab onto the trigger. */
export async function tabTo(fixture: Fixture): Promise<void> {
  await userEvent.click(get('.before'));
  await userEvent.tab();
  await settle(fixture);
  expect(page().activeElement).toBe(trigger());
}

export async function openByKey(fixture: Fixture): Promise<void> {
  await tabTo(fixture);
  await press(fixture, '{ArrowDown}');
  expect(panel()).not.toBeNull();
}

const CODES: Readonly<Record<string, number>> = {
  ArrowDown: 40,
  ArrowUp: 38,
  Enter: 13,
  Home: 36,
  End: 35,
  ' ': 32,
};

/** Keys in one task, with no render between them (a slow device, a key burst). */
export function burst(...keys: string[]): void {
  for (const key of keys) {
    page().activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        keyCode: CODES[key] ?? key.toUpperCase().charCodeAt(0),
        bubbles: true,
        cancelable: true,
        composed: true,
      }),
    );
  }
}

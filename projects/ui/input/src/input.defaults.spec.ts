import {
  ChangeDetectionStrategy,
  Component,
  type EnvironmentProviders,
  type Provider,
  signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  type ArnComponentDefaults,
  ArnConfigDirective,
  ArnConfigService,
  type ArnSize,
  provideArn,
} from '@arn-ng/ui/core';
import { ArnInput } from './input';

/*
 * ArnConfig.defaults.input. The values differ from the library default (md) and from the global
 * size (lg): xs as the default, xl as the input.
 */
@Component({
  selector: 'arn-input-defaults-host',
  imports: [ArnInput, ArnConfigDirective],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template: '<div arnConfig><input arnInput aria-label="A" /></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly size = signal<ArnSize | undefined>(undefined);
  readonly sectionSize = signal<ArnSize | undefined>(undefined);
  readonly sectionDefaults = signal<ArnComponentDefaults | undefined>(undefined);
}

const TEMPLATE = `
  <input arnInput class="at-root" aria-label="Root" />
  <textarea arnInput class="area" aria-label="Notes"></textarea>
  <div arnConfig [size]="sectionSize()" [defaults]="sectionDefaults()">
    <input arnInput class="in-section" aria-label="In" [inputSize]="size()" />
  </div>`;

describe('ArnInput component defaults', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let rem: number;

  async function render(
    providers: (Provider | EnvironmentProviders)[] = [],
  ): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.configureTestingModule({ providers });
    TestBed.overrideTemplate(Host, TEMPLATE);
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();

    return { host: fixture.componentInstance, root: fixture.nativeElement as HTMLElement };
  }

  function el(root: Element, selector: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  const sizeOf = (root: Element, selector: string): string | null =>
    el(root, selector).getAttribute('data-size');
  const height = (element: Element): number =>
    Math.round(element.getBoundingClientRect().height * 1000) / 1000;

  beforeEach(() => {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    vi.restoreAllMocks();
  });

  it('control: without any config md; with the global size alone lg', async () => {
    const { root } = await render();

    expect(sizeOf(root, '.at-root')).toBe('md');
    expect(height(el(root, '.at-root'))).toBe(2.25 * rem);

    fixture?.destroy();
    TestBed.resetTestingModule();
    const { root: global } = await render([provideArn({ size: 'lg' })]);

    expect(sizeOf(global, '.at-root')).toBe('lg');
  });

  it('the component default wins over the global size, on <input> and <textarea>', async () => {
    const { root } = await render([
      provideArn({ size: 'lg', defaults: { input: { size: 'xs' } } }),
    ]);

    expect(sizeOf(root, '.at-root')).toBe('xs');
    expect(sizeOf(root, '.area')).toBe('xs');
    expect(height(el(root, '.at-root'))).toBe(1.5 * rem);
  });

  it('inputSize wins over the component default, and not given falls back to it', async () => {
    const { host, root } = await render([
      provideArn({ size: 'lg', defaults: { input: { size: 'xs' } } }),
    ]);

    host.size.set('xl');
    await fixture?.whenStable();
    expect(sizeOf(root, '.in-section')).toBe('xl');

    host.size.set(undefined);
    await fixture?.whenStable();
    expect(sizeOf(root, '.in-section')).toBe('xs');
  });

  it('a button default does not apply to the input', async () => {
    const { root } = await render([
      provideArn({ size: 'lg', defaults: { button: { size: 'xs' } } }),
    ]);

    expect(sizeOf(root, '.at-root')).toBe('lg');
  });

  it('a section default wins over the section size; a root default wins over a nearer section size', async () => {
    const { host, root } = await render([provideArn({ defaults: { input: { size: 'sm' } } })]);

    host.sectionSize.set('lg');
    await fixture?.whenStable();
    expect(sizeOf(root, '.in-section')).toBe('sm');

    host.sectionDefaults.set({ input: { size: 'xl' } });
    await fixture?.whenStable();
    expect(sizeOf(root, '.in-section')).toBe('xl');
    expect(sizeOf(root, '.at-root')).toBe('sm');
  });

  it('control: without a component default the section size applies', async () => {
    const { host, root } = await render([provideArn({ size: 'xs' })]);

    host.sectionSize.set('lg');
    await fixture?.whenStable();

    expect(sizeOf(root, '.in-section')).toBe('lg');
  });

  it('follows ArnConfigService.setDefaults (OnPush)', async () => {
    const { root } = await render([provideArn({ size: 'lg' })]);

    TestBed.inject(ArnConfigService).setDefaults({ input: { size: 'xs' } });
    await fixture?.whenStable();

    expect(sizeOf(root, '.at-root')).toBe('xs');
    expect(sizeOf(root, '.in-section')).toBe('xs');
  });
});

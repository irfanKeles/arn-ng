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
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from './input-group';

/*
 * The group has no key of its own: its default is defaults.input.size (else the global size).
 * The input inside reads the same default from its own config; the group does not pass its size
 * to it. Values differ from the library default (md) and from the global size (lg).
 */
@Component({
  selector: 'arn-input-group-defaults-host',
  imports: [ArnInput, ArnInputGroup, ArnConfigDirective],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<div arnConfig><arn-input-group><input arnInput aria-label="A" /></arn-input-group></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly size = signal<ArnSize | undefined>(undefined);
  readonly sectionSize = signal<ArnSize | undefined>(undefined);
  readonly sectionDefaults = signal<ArnComponentDefaults | undefined>(undefined);
}

const TEMPLATE = `
  <arn-input-group class="at-root"><input arnInput aria-label="Root" /></arn-input-group>
  <div arnConfig [size]="sectionSize()" [defaults]="sectionDefaults()">
    <arn-input-group class="in-section" [size]="size()"><input arnInput aria-label="In" /></arn-input-group>
  </div>`;

describe('ArnInputGroup component defaults', () => {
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

  /** [data-size of the group, data-size of the input inside]. */
  function sizes(root: Element, group: string): [string | null, string | null] {
    return [
      el(root, group).getAttribute('data-size'),
      el(root, `${group} > .arn-input`).getAttribute('data-size'),
    ];
  }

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

  it('control: without any config both md; with the global size alone both lg', async () => {
    const { root } = await render();

    expect(sizes(root, '.at-root')).toEqual(['md', 'md']);
    expect(height(el(root, '.at-root'))).toBe(2.25 * rem);

    fixture?.destroy();
    TestBed.resetTestingModule();
    const { root: global } = await render([provideArn({ size: 'lg' })]);

    expect(sizes(global, '.at-root')).toEqual(['lg', 'lg']);
  });

  it('defaults.input.size is the default of the group and of the input inside: they agree', async () => {
    const { root } = await render([
      provideArn({ size: 'lg', defaults: { input: { size: 'xl' } } }),
    ]);

    expect(sizes(root, '.at-root')).toEqual(['xl', 'xl']);
    expect(height(el(root, '.at-root'))).toBe(3 * rem);
  });

  it('the size input of the group is not passed to the input inside (data-size)', async () => {
    const { host, root } = await render([
      provideArn({ size: 'lg', defaults: { input: { size: 'xl' } } }),
    ]);

    host.size.set('sm');
    await fixture?.whenStable();

    expect(sizes(root, '.in-section')).toEqual(['sm', 'xl']);
    // the group still draws the box at its own size
    expect(height(el(root, '.in-section'))).toBe(2 * rem);
  });

  it('a button default does not reach the group', async () => {
    const { root } = await render([
      provideArn({ size: 'lg', defaults: { button: { size: 'xs' } } }),
    ]);

    expect(sizes(root, '.at-root')).toEqual(['lg', 'lg']);
  });

  it('in a section: the section default wins over the section size; both follow it', async () => {
    const { host, root } = await render([provideArn({ defaults: { input: { size: 'sm' } } })]);

    host.sectionSize.set('lg');
    await fixture?.whenStable();
    // the root default wins over the nearer section size
    expect(sizes(root, '.in-section')).toEqual(['sm', 'sm']);

    host.sectionDefaults.set({ input: { size: 'xs' } });
    await fixture?.whenStable();
    expect(sizes(root, '.in-section')).toEqual(['xs', 'xs']);
    expect(sizes(root, '.at-root')).toEqual(['sm', 'sm']);
  });

  it('follows ArnConfigService.setDefaults (OnPush), group and input together', async () => {
    const { root } = await render([provideArn({ size: 'lg' })]);

    TestBed.inject(ArnConfigService).setDefaults({ input: { size: 'xs' } });
    await fixture?.whenStable();

    expect(sizes(root, '.at-root')).toEqual(['xs', 'xs']);
    expect(sizes(root, '.in-section')).toEqual(['xs', 'xs']);
  });
});

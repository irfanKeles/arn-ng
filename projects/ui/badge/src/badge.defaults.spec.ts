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
import { ArnBadge } from './badge';
import type { ArnBadgeVariant, ArnSeverity } from './badge.types';

/*
 * ArnConfig.defaults.badge. The values differ from the library default (primary, solid): outline
 * or secondary as the default, soft or destructive as the input. The badge has no size: the global size must not reach it.
 */
@Component({
  selector: 'arn-badge-defaults-host',
  imports: [ArnBadge, ArnConfigDirective],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template: '<div arnConfig><arn-badge>B</arn-badge></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly severity = signal<ArnSeverity | undefined>(undefined);
  readonly variant = signal<ArnBadgeVariant | undefined>(undefined);
  readonly sectionSize = signal<ArnSize | undefined>(undefined);
  readonly sectionDefaults = signal<ArnComponentDefaults | undefined>(undefined);
}

const TEMPLATE = `
  <arn-badge class="at-root">Root</arn-badge>
  <a arnBadge href="#x" class="link">Link</a>
  <div arnConfig [size]="sectionSize()" [defaults]="sectionDefaults()">
    <arn-badge class="in-section" [severity]="severity()" [variant]="variant()">In</arn-badge>
  </div>`;

describe('ArnBadge component defaults', () => {
  let fixture: ComponentFixture<Host> | undefined;

  async function render(
    providers: (Provider | EnvironmentProviders)[] = [],
  ): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.configureTestingModule({ providers });
    TestBed.overrideTemplate(Host, TEMPLATE);
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();

    return { host: fixture.componentInstance, root: fixture.nativeElement as HTMLElement };
  }

  /** "<data-severity> <data-variant>" of an element. */
  function lookOf(root: Element, selector: string): string {
    const badge = el(root, selector);

    return ['data-severity', 'data-variant'].map((name) => badge.getAttribute(name)).join(' ');
  }

  function el(root: Element, selector: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    vi.restoreAllMocks();
  });

  it('control: without any config, primary and solid', async () => {
    const { root } = await render();

    expect(lookOf(root, '.at-root')).toBe('primary solid');
    expect(lookOf(root, '.link')).toBe('primary solid');
  });

  it('the component default applies to <arn-badge> and a[arnBadge], and the CSS follows it', async () => {
    const { root: control } = await render();
    const controlBackground = getComputedStyle(el(control, '.at-root')).backgroundColor;
    fixture?.destroy();
    TestBed.resetTestingModule();

    const { root } = await render([provideArn({ defaults: { badge: { variant: 'outline' } } })]);

    expect(lookOf(root, '.at-root')).toBe('primary outline');
    expect(lookOf(root, '.link')).toBe('primary outline');
    expect(getComputedStyle(el(root, '.at-root')).backgroundColor).not.toBe(controlBackground);
  });

  it('a status severity can be the component default', async () => {
    const { root } = await render([provideArn({ defaults: { badge: { severity: 'success' } } })]);

    expect(lookOf(root, '.at-root')).toBe('success solid');
    expect(lookOf(root, '.link')).toBe('success solid');
  });

  it('the input wins over the component default, and not given falls back to it', async () => {
    const { host, root } = await render([
      provideArn({ defaults: { badge: { variant: 'outline' } } }),
    ]);

    host.variant.set('soft');
    await fixture?.whenStable();
    expect(lookOf(root, '.in-section')).toBe('primary soft');

    host.variant.set(undefined);
    host.severity.set('destructive');
    await fixture?.whenStable();
    expect(lookOf(root, '.in-section')).toBe('destructive outline');

    host.severity.set(undefined);
    await fixture?.whenStable();
    expect(lookOf(root, '.in-section')).toBe('primary outline');
  });

  it('a button default and the global size do not reach the badge', async () => {
    const { root } = await render([
      provideArn({ size: 'xs', defaults: { button: { variant: 'ghost', size: 'xl' } } }),
    ]);

    expect(lookOf(root, '.at-root')).toBe('primary solid');
    expect(el(root, '.at-root').hasAttribute('data-size')).toBe(false);
  });

  it('control: a section size changes nothing on the badge (it has no size)', async () => {
    const { host, root } = await render([
      provideArn({ defaults: { badge: { severity: 'secondary' } } }),
    ]);

    host.sectionSize.set('lg');
    await fixture?.whenStable();

    expect(lookOf(root, '.in-section')).toBe('secondary solid');
    expect(el(root, '.in-section').hasAttribute('data-size')).toBe(false);
  });

  it('a section default wins over provideArn', async () => {
    const { host, root } = await render([
      provideArn({ defaults: { badge: { severity: 'secondary' } } }),
    ]);

    expect(lookOf(root, '.in-section')).toBe('secondary solid');

    host.sectionDefaults.set({ badge: { variant: 'outline' } });
    await fixture?.whenStable();
    // the severity still comes from provideArn: the levels are deep-merged
    expect(lookOf(root, '.in-section')).toBe('secondary outline');
    expect(lookOf(root, '.at-root')).toBe('secondary solid');
  });

  it('follows ArnConfigService.setDefaults (OnPush)', async () => {
    const { root } = await render();

    TestBed.inject(ArnConfigService).setDefaults({ badge: { severity: 'destructive' } });
    await fixture?.whenStable();

    expect(lookOf(root, '.at-root')).toBe('destructive solid');
    expect(lookOf(root, '.in-section')).toBe('destructive solid');
  });
});

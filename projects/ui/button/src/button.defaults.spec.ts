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
import { ArnButton } from './button';
import type { ArnButtonVariant, ArnSeverity } from './button.types';

/*
 * ArnConfig.defaults.button. The values differ from the library default (md, primary, solid) and from
 * the global size (lg): xs / ghost as the default, xl / outline as the input.
 */
@Component({
  selector: 'arn-button-defaults-host',
  imports: [ArnButton, ArnConfigDirective],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template: '<div arnConfig><button arnButton type="button">B</button></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly size = signal<ArnSize | undefined>(undefined);
  readonly severity = signal<ArnSeverity | undefined>(undefined);
  readonly variant = signal<ArnButtonVariant | undefined>(undefined);
  readonly sectionSize = signal<ArnSize | undefined>(undefined);
  readonly sectionDefaults = signal<ArnComponentDefaults | undefined>(undefined);
}

const TEMPLATE = `
  <button arnButton type="button" class="at-root">Root</button>
  <div arnConfig [size]="sectionSize()" [defaults]="sectionDefaults()">
    <button arnButton type="button" class="in-section" [size]="size()" [severity]="severity()" [variant]="variant()">In</button>
  </div>`;

describe('ArnButton component defaults', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let rem: number;

  async function render(
    providers: (Provider | EnvironmentProviders)[] = [],
    template = TEMPLATE,
  ): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.configureTestingModule({ providers });
    TestBed.overrideTemplate(Host, template);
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

  /** [data-size, data-severity, data-variant] of an element. */
  function look(root: Element, selector: string): (string | null)[] {
    const button = el(root, selector);

    return ['data-size', 'data-severity', 'data-variant'].map((name) => button.getAttribute(name));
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

  describe('at the root (provideArn)', () => {
    it('control: without any config, md, primary and solid', async () => {
      const { root } = await render();

      expect(look(root, '.at-root')).toEqual(['md', 'primary', 'solid']);
      expect(height(el(root, '.at-root'))).toBe(2.25 * rem);
    });

    it('control: the global size alone gives lg and the library look', async () => {
      const { root } = await render([provideArn({ size: 'lg' })]);

      expect(look(root, '.at-root')).toEqual(['lg', 'primary', 'solid']);
    });

    it('the component default wins over the global size, and the CSS follows it', async () => {
      const { root: control } = await render([provideArn({ size: 'lg' })]);
      const controlBackground = getComputedStyle(el(control, '.at-root')).backgroundColor;
      fixture?.destroy();
      TestBed.resetTestingModule();

      const { root } = await render([
        provideArn({ size: 'lg', defaults: { button: { size: 'xs', variant: 'ghost' } } }),
      ]);
      const button = el(root, '.at-root');

      expect(look(root, '.at-root')).toEqual(['xs', 'primary', 'ghost']);
      expect(height(button)).toBe(1.5 * rem);
      expect(getComputedStyle(button).backgroundColor).not.toBe(controlBackground);
    });

    it('the input wins over the component default', async () => {
      const { host, root } = await render([
        provideArn({ size: 'lg', defaults: { button: { size: 'xs', variant: 'ghost' } } }),
      ]);

      host.size.set('xl');
      host.variant.set('outline');
      await fixture?.whenStable();

      expect(look(root, '.in-section')).toEqual(['xl', 'primary', 'outline']);

      host.size.set(undefined);
      host.variant.set(undefined);
      await fixture?.whenStable();

      expect(look(root, '.in-section')).toEqual(['xs', 'primary', 'ghost']);
    });

    it('severity and variant are two defaults: the input of one leaves the other', async () => {
      const { host, root } = await render([
        provideArn({ defaults: { button: { severity: 'secondary', variant: 'outline' } } }),
      ]);

      host.severity.set('destructive');
      await fixture?.whenStable();

      expect(look(root, '.in-section')).toEqual(['md', 'destructive', 'outline']);
      expect(look(root, '.at-root')).toEqual(['md', 'secondary', 'outline']);
    });

    it('a default of another component does not apply to the button', async () => {
      const { root } = await render([
        provideArn({
          size: 'lg',
          defaults: { input: { size: 'xs' }, badge: { variant: 'outline' } },
        }),
      ]);

      expect(look(root, '.at-root')).toEqual(['lg', 'primary', 'solid']);
    });
  });

  describe('in an arnConfig section', () => {
    it('the section default wins over the section size and over provideArn', async () => {
      const { host, root } = await render([
        provideArn({ size: 'lg', defaults: { button: { severity: 'secondary' } } }),
      ]);

      host.sectionSize.set('sm');
      host.sectionDefaults.set({ button: { size: 'xs', variant: 'ghost' } });
      await fixture?.whenStable();

      // severity is not given in the section: it comes from the root
      expect(look(root, '.in-section')).toEqual(['xs', 'secondary', 'ghost']);
      expect(look(root, '.at-root')).toEqual(['lg', 'secondary', 'solid']);
    });

    it('a component default at the root wins over a size given in a nearer section', async () => {
      const { host, root } = await render([provideArn({ defaults: { button: { size: 'sm' } } })]);

      host.sectionSize.set('lg');
      await fixture?.whenStable();

      expect(look(root, '.in-section')).toEqual(['sm', 'primary', 'solid']);
    });

    it('control: without a component default the section size applies', async () => {
      const { host, root } = await render([provideArn({ size: 'xs' })]);

      host.sectionSize.set('lg');
      await fixture?.whenStable();

      expect(look(root, '.in-section')).toEqual(['lg', 'primary', 'solid']);
    });
  });

  describe('at runtime (OnPush)', () => {
    it('follows ArnConfigService.setDefaults', async () => {
      const { root } = await render([provideArn({ size: 'lg' })]);

      TestBed.inject(ArnConfigService).setDefaults({
        button: { size: 'xs', severity: 'destructive' },
      });
      await fixture?.whenStable();

      expect(look(root, '.at-root')).toEqual(['xs', 'destructive', 'solid']);
      expect(look(root, '.in-section')).toEqual(['xs', 'destructive', 'solid']);
      expect(height(el(root, '.at-root'))).toBe(1.5 * rem);
    });

    it('an invalid value set at runtime keeps the previous one', async () => {
      const { root } = await render([provideArn({ defaults: { button: { size: 'xs' } } })]);
      const untyped: object = { button: { size: 'huge' } };
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      TestBed.inject(ArnConfigService).setDefaults(untyped);
      await fixture?.whenStable();

      expect(look(root, '.at-root')).toEqual(['xs', 'primary', 'solid']);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('provideArn with an invalid default size falls back to the global size, not md', async () => {
      const untyped: object = { size: 'lg', defaults: { button: { size: 'huge' } } };
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { root } = await render([provideArn(untyped)]);

      expect(look(root, '.at-root')).toEqual(['lg', 'primary', 'solid']);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  /*
   * round is not a component default (decisions 2026-12): the same look comes from the token.
   * [data-round] only sets border-radius: var(--arn-radius-full) (button.css).
   */
  describe('round through --arn-button-radius', () => {
    const ROUND = `
      <div class="pair">
        <button arnButton type="button" class="by-input" round>Label</button>
        <button arnButton type="button" class="by-input-icon" round iconOnly aria-label="Add">+</button>
      </div>
      <div class="pair" style="--arn-button-radius: var(--arn-radius-full)">
        <button arnButton type="button" class="by-token">Label</button>
        <button arnButton type="button" class="by-token-icon" iconOnly aria-label="Add">+</button>
      </div>
      <div class="pair">
        <button arnButton type="button" class="plain">Label</button>
      </div>`;

    /** Every standard computed property that differs between the two elements. */
    function differences(a: Element, b: Element): string[] {
      const styleA = getComputedStyle(a);
      const styleB = getComputedStyle(b);

      return Array.from(styleA)
        .filter((name) => !name.startsWith('--'))
        .filter((name) => styleA.getPropertyValue(name) !== styleB.getPropertyValue(name));
    }

    it('a container token gives the same computed style as the round input', async () => {
      const { root } = await render([], ROUND);

      expect(el(root, '.by-input').hasAttribute('data-round')).toBe(true);
      expect(el(root, '.by-token').hasAttribute('data-round')).toBe(false);
      expect(differences(el(root, '.by-input'), el(root, '.by-token'))).toEqual([]);
      expect(differences(el(root, '.by-input-icon'), el(root, '.by-token-icon'))).toEqual([]);
    });

    it('control: without the token or the input only the corner radius differs', async () => {
      const { root } = await render([], ROUND);
      const changed = differences(el(root, '.by-input'), el(root, '.plain'));

      expect(changed.length).toBeGreaterThan(0);
      expect(changed.every((name) => name.endsWith('-radius'))).toBe(true);
    });
  });
});

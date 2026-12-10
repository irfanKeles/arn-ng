import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnInput } from '@arn-ng/ui/input';
import { contrastRatio } from '../../testing/contrast';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from './field';

const TEMPLATE = `
  <div [class]="scheme()" [style.background]="surface()" class="surface">
    <arn-field [invalid]="true">
      <label arnFieldLabel>Email</label><input arnInput required />
      <p arnFieldHint>Hint</p><p arnFieldError>Error</p>
    </arn-field>
  </div>
`;

@Component({
  imports: [ArnField, ArnFieldLabel, ArnFieldHint, ArnFieldError, ArnInput],
  // Replaced by TEMPLATE in beforeEach; it uses the imports so the compiler keeps them
  template:
    '<arn-field><label arnFieldLabel>A</label><input arnInput />' +
    '<p arnFieldHint>H</p><p arnFieldError>E</p></arn-field>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly surface = signal('var(--arn-background)');
}

type Scheme = 'light' | 'dark';
type Surface = '--arn-background' | '--arn-card';
type Part = 'label' | 'hint' | 'error';

const SELECTORS: Record<Part, string> = {
  label: '.arn-field-label',
  hint: '.arn-field-hint',
  error: '.arn-field-error',
};

/**
 * Measured text contrast of the parts (WCAG 1.4.3, 4.5:1; decisions 2026-12, "ArnField
 * uygulaması"). The values are the theme's: label --arn-foreground, hint --arn-muted-foreground,
 * error --arn-destructive.
 */
const EXPECTED: Record<Scheme, Record<Surface, Record<Part, number>>> = {
  light: {
    '--arn-background': { label: 19.79, hint: 4.73, error: 4.76 },
    '--arn-card': { label: 19.79, hint: 4.73, error: 4.76 },
  },
  dark: {
    '--arn-background': { label: 18.96, hint: 7.63, error: 6.84 },
    '--arn-card': { label: 17.16, hint: 6.91, error: 6.19 },
  },
};

describe('ArnField contrast', () => {
  let fixture: ComponentFixture<Host>;

  beforeEach(async () => {
    TestBed.overrideTemplate(Host, TEMPLATE);
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
  });

  for (const scheme of ['light', 'dark'] as const) {
    for (const surface of ['--arn-background', '--arn-card'] as const) {
      it(`${scheme}, on ${surface}: label, hint and error text reach 4.5:1`, async () => {
        fixture.componentInstance.scheme.set(scheme);
        fixture.componentInstance.surface.set(`var(${surface})`);
        await fixture.whenStable();

        const root = fixture.nativeElement as HTMLElement;
        const read = (selector: string): CSSStyleDeclaration => {
          const found = root.querySelector(selector);

          if (!found) {
            throw new Error(`Expected ${selector}`);
          }

          return getComputedStyle(found);
        };
        const backdrop = read('.surface').backgroundColor;

        for (const part of ['label', 'hint', 'error'] as const) {
          const color = read(SELECTORS[part]).color;
          const ratio = Math.round(contrastRatio(color, backdrop) * 100) / 100;

          expect([part, ratio >= 4.5]).toEqual([part, true]);
          expect([part, ratio]).toEqual([part, EXPECTED[scheme][surface][part]]);
        }
      });
    }
  }
});

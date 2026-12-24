import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnBadge } from '../badge/src/badge';
import { ArnButton } from '../button/src/button';
import { ArnInput } from '../input/src/input';
import { ArnInputGroup } from '../input-group/src/input-group';
import { resetDocument } from './document';
import {
  at,
  overlayBackdrops,
  overlayContainer,
  overlayHosts,
  overlayPanes,
  OverlayTrigger,
  resetOverlayProbes,
} from './overlay';

// The library's place in the cascade (decisions 2026-12, "Cascade katmanları"): theme tokens in
// @layer arn.theme, every rule that styles an element in @layer arn.components; the forcing rules
// (.dark, .light, [data-density]) and the overlay z-index rules stay unlayered.
//
// The fixtures stand in for a consumer's global stylesheet, framework-free. A global stylesheet
// loads before the component styles in an application, so a fixture goes first in <head> unless a
// test says otherwise.

/** Every element the checks read; the classes u-*, mine-zero and g-mine are styled per test. */
@Component({
  imports: [ArnButton, ArnBadge, ArnInput, ArnInputGroup],
  templateUrl: './cascade.spec.host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {}

@Component({
  imports: [OverlayTrigger],
  template: '<arn-overlay-trigger />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class OverlayHost {
  readonly trigger = viewChild.required(OverlayTrigger);
}

/** A computed property of one element of the host. */
interface Check {
  readonly selector: string;
  readonly property: string;
}

const check = (selector: string, property: string): Check => ({ selector, property });

/** The look a universal margin / padding reset can break. */
const SPACING = {
  'button padding-inline-start': check('.fx-button', 'padding-inline-start'),
  'input padding-inline-start': check('.fx-input', 'padding-inline-start'),
  'link badge padding-inline-start': check('.fx-link', 'padding-inline-start'),
  'group padding-inline-start': check('.fx-group', 'padding-inline-start'),
  'group input margin-inline-start': check('.fx-group-input', 'margin-inline-start'),
  'group input padding-inline-start': check('.fx-group-input', 'padding-inline-start'),
  'group button margin-inline-end': check('.fx-group-button', 'margin-inline-end'),
} satisfies Record<string, Check>;

/** The look a form-element reset (Tailwind v3 preflight-like) can break. */
const FORM = {
  'button font-size': check('.fx-button', 'font-size'),
  'button color': check('.fx-button', 'color'),
  'button padding-inline-start': check('.fx-button', 'padding-inline-start'),
  'button background-color': check('.fx-button', 'background-color'),
  'button border-top-width': check('.fx-button', 'border-top-width'),
  'outline button border-top-width': check('.fx-outline', 'border-top-width'),
  'outline button background-color': check('.fx-outline', 'background-color'),
  'link badge color': check('.fx-link', 'color'),
  'link badge text-decoration-line': check('.fx-link', 'text-decoration-line'),
  'input font-size': check('.fx-input', 'font-size'),
  'input color': check('.fx-input', 'color'),
  'input padding-inline-start': check('.fx-input', 'padding-inline-start'),
  'input border-top-width': check('.fx-input', 'border-top-width'),
  'group input margin-inline-start': check('.fx-group-input', 'margin-inline-start'),
  'group input padding-inline-start': check('.fx-group-input', 'padding-inline-start'),
  'group input color': check('.fx-group-input', 'color'),
  'group input border-top-width': check('.fx-group-input', 'border-top-width'),
  'group input background-color': check('.fx-group-input', 'background-color'),
  'group button margin-inline-end': check('.fx-group-button', 'margin-inline-end'),
  'group button padding-inline-start': check('.fx-group-button', 'padding-inline-start'),
} satisfies Record<string, Check>;

/** What the form reset writes: `inherit` reads the parent's computed value. */
const FORM_RESET_VALUE: Record<keyof typeof FORM, string> = {
  'button font-size': 'inherit',
  'button color': 'inherit',
  'button padding-inline-start': '0px',
  'button background-color': 'rgba(0, 0, 0, 0)',
  'button border-top-width': '0px',
  'outline button border-top-width': '0px',
  'outline button background-color': 'rgba(0, 0, 0, 0)',
  'link badge color': 'inherit',
  'link badge text-decoration-line': 'inherit',
  'input font-size': 'inherit',
  'input color': 'inherit',
  'input padding-inline-start': '0px',
  'input border-top-width': '0px',
  'group input margin-inline-start': '0px',
  'group input padding-inline-start': '0px',
  'group input color': 'inherit',
  'group input border-top-width': '0px',
  'group input background-color': 'rgba(0, 0, 0, 0)',
  'group button margin-inline-end': '0px',
  'group button padding-inline-start': '0px',
};

/** The five utilities a consumer puts on library elements. */
const UTILITY = {
  'button background-color': check('.fx-button', 'background-color'),
  'button padding-inline-start': check('.fx-button', 'padding-inline-start'),
  'input padding-inline-start': check('.fx-input', 'padding-inline-start'),
  'link badge border-top-left-radius': check('.fx-link', 'border-top-left-radius'),
  'group border-top-left-radius': check('.fx-group', 'border-top-left-radius'),
} satisfies Record<string, Check>;

const UTILITY_CSS = `
  .u-bg { background-color: rgb(9, 8, 7); }
  .u-px { padding-inline: 9px; }
  .u-rounded-none { border-radius: 0; }
`;

const UTILITY_VALUE: Record<keyof typeof UTILITY, string> = {
  'button background-color': 'rgb(9, 8, 7)',
  'button padding-inline-start': '9px',
  'input padding-inline-start': '9px',
  'link badge border-top-left-radius': '0px',
  'group border-top-left-radius': '0px',
};

const UNIVERSAL_RESET = '* { margin: 0; padding: 0; }';

const FORM_RESET = `
  button, input {
    font: inherit;
    color: inherit;
    margin: 0;
    padding: 0;
    background-color: transparent;
    border: 0 solid;
  }
  a { color: inherit; text-decoration: inherit; }
`;

/** Tailwind v3 preflight's border reset, which the ripple must survive too. */
const BORDER_RESET = '*, ::before, ::after { box-sizing: border-box; border: 0 solid; }';

/** The sheet of theme.css (the ui test target loads it through `styles`). */
function themeSheet(): CSSStyleSheet {
  const sheet = Array.from(document.styleSheets).find((candidate) =>
    Array.from(candidate.cssRules).some((rule) => rule.cssText.includes('--arn-z-dropdown')),
  );

  if (!sheet) {
    throw new Error('Expected the theme stylesheet in the document');
  }

  return sheet;
}

/** The <style> Angular added for a component, found by a text only that stylesheet has. */
function componentStyle(marker: string): HTMLStyleElement {
  const found = Array.from(document.head.querySelectorAll('style')).find((style) =>
    style.textContent.includes(marker),
  );

  if (!found) {
    throw new Error(`Expected a <style> with ${marker}`);
  }

  return found;
}

const styleSelectors = (rules: CSSRuleList | undefined): string[] =>
  Array.from(rules ?? [])
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
    .map((rule) => rule.selectorText.replaceAll('"', "'"));

/** Every layer block or statement of the document, walking into imports and grouping rules. */
function layerNames(): Set<string> {
  const names = new Set<string>();
  const walk = (rules: CSSRuleList): void => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSLayerBlockRule) {
        names.add(rule.name);
      } else if (rule instanceof CSSLayerStatementRule) {
        rule.nameList.forEach((name) => names.add(name));
      }

      if (rule instanceof CSSImportRule && rule.styleSheet) {
        walk(rule.styleSheet.cssRules);
      } else if ('cssRules' in rule && rule.cssRules instanceof CSSRuleList) {
        walk(rule.cssRules);
      }
    }
  };

  for (const sheet of Array.from(document.styleSheets)) {
    walk(sheet.cssRules);
  }

  return names;
}

describe('cascade layers', () => {
  const root = document.documentElement;
  const added: HTMLElement[] = [];

  /** A consumer stylesheet: first in <head>, last in <head>, or right after theme.css. */
  function addStyle(css: string, where: 'first' | 'last' | 'after-theme' = 'first'): void {
    const style = document.createElement('style');

    style.textContent = css;

    if (where === 'first') {
      document.head.prepend(style);
    } else if (where === 'last') {
      document.head.append(style);
    } else {
      const owner = themeSheet().ownerNode;

      if (!(owner instanceof Element)) {
        throw new Error('Expected the theme stylesheet to have an owner element');
      }

      owner.after(style);
    }

    added.push(style);
  }

  /** Plain elements outside Angular, removed after the test. */
  function addElement(html: string): HTMLElement {
    const element = document.createElement('div');

    element.innerHTML = html;
    document.body.append(element);
    added.push(element);

    return element;
  }

  afterEach(() => {
    added.splice(0).forEach((element) => {
      element.remove();
    });
    resetDocument(document);
  });

  /**
   * A div styled only by a layered class of its own, apart from theme.css: whatever the theme's
   * :root defaults are, the class alone sets the values (D2, D3).
   */
  function layeredProbe(): Element {
    addStyle(
      '@layer fx-theme { .fx-layered { color-scheme: dark; --fx-density: 0.875; } }',
      'last',
    );

    const probe = addElement('<div class="fx-layered"></div>').firstElementChild;

    if (!probe) {
      throw new Error('No layered probe');
    }

    return probe;
  }

  describe('components', () => {
    let fixture: ComponentFixture<Host>;

    function element(selector: string): Element {
      const found = (fixture.nativeElement as HTMLElement).querySelector(selector);

      if (!found) {
        throw new Error(`No ${selector} in the host`);
      }

      return found;
    }

    function read<K extends string>(checks: Record<K, Check>): Record<K, string> {
      const values = {} as Record<K, string>;

      for (const [name, { selector, property }] of Object.entries(checks) as [K, Check][]) {
        values[name] = getComputedStyle(element(selector)).getPropertyValue(property);
      }

      return values;
    }

    /** The value `inherit` gives: the parent's computed value of the same property. */
    function inherited({ selector, property }: Check): string {
      const parent = element(selector).parentElement;

      if (!parent) {
        throw new Error(`${selector} has no parent`);
      }

      return getComputedStyle(parent).getPropertyValue(property);
    }

    /** The library's own look, read before any consumer stylesheet is added. */
    let library: Record<string, string>;

    beforeEach(() => {
      fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      library = { ...read(SPACING), ...read(FORM), ...read(UTILITY) };
    });

    afterEach(() => {
      fixture.destroy();
    });

    it('the baseline differs from what the fixtures write, so every check can tell them apart', () => {
      const same = Object.entries(FORM_RESET_VALUE)
        .filter(([, value]) => value !== 'inherit')
        .filter(([name, value]) => library[name] === value)
        .map(([name]) => name);

      // The bare input inside the group is already borderless and transparent
      expect(same).toEqual(['group input border-top-width', 'group input background-color']);
    });

    it('the baseline differs from the inherited value wherever the form reset writes inherit', () => {
      const same = (Object.entries(FORM_RESET_VALUE) as [keyof typeof FORM, string][])
        .filter(([, value]) => value === 'inherit')
        .filter(([name]) => library[name] === inherited(FORM[name]))
        .map(([name]) => name);

      expect(same).toEqual([]);
    });

    describe('structure', () => {
      const markers = {
        button: 'arnButtonBadge',
        badge: 'arn-badge-spin',
        input: 'field-sizing',
        'input-group': 'arn-input-group-spin',
      };

      for (const [name, marker] of Object.entries(markers)) {
        it(`S1: every rule of the ${name} stylesheet is in @layer arn.components`, () => {
          const rules = Array.from(componentStyle(marker).sheet?.cssRules ?? []);

          expect(rules.length).toBeGreaterThan(0);
          expect(
            rules.map((rule) => (rule instanceof CSSLayerBlockRule ? rule.name : rule.cssText)),
          ).toEqual(rules.map(() => 'arn.components'));
        });
      }

      it('S2: theme.css declares the order (with arn.preset), layers the tokens and leaves the forcing and overlay rules out', () => {
        const rules = Array.from(themeSheet().cssRules);
        const first = rules[0];
        const block = (name: string): CSSRuleList | undefined =>
          rules.find(
            (rule): rule is CSSLayerBlockRule =>
              rule instanceof CSSLayerBlockRule && rule.name === name,
          )?.cssRules;
        const themeBlock = block('arn.theme');
        const rootRule = Array.from(themeBlock ?? []).find(
          (rule): rule is CSSStyleRule => rule instanceof CSSStyleRule,
        );

        expect(first instanceof CSSLayerStatementRule ? [...first.nameList] : []).toEqual([
          'arn.theme',
          'arn.preset',
          'arn.components',
        ]);
        expect(styleSelectors(themeBlock)).toEqual([':root']);
        expect([
          rootRule?.style.getPropertyValue('color-scheme'),
          rootRule?.style.getPropertyValue('--arn-primary') !== '',
        ]).toEqual(['light dark', true]);
        expect(styleSelectors(block('arn.components'))).toEqual([
          '.arn-ripple-container',
          '.arn-ripple-wave',
          '.arn-rtl-mirror:dir(rtl)',
        ]);
        expect(styleSelectors(themeSheet().cssRules)).toEqual([
          '.dark',
          '.light',
          "[data-density='comfortable']",
          "[data-density='compact']",
          '.arn-overlay-host.arn-overlay-host-dropdown, .arn-overlay-backdrop.arn-overlay-backdrop-dropdown',
          '.arn-overlay-host.arn-overlay-host-popover, .arn-overlay-backdrop.arn-overlay-backdrop-popover',
          '.arn-overlay-host.arn-overlay-host-modal, .arn-overlay-backdrop.arn-overlay-backdrop-modal',
          '.arn-overlay-host.arn-overlay-host-toast, .arn-overlay-backdrop.arn-overlay-backdrop-toast',
          '.arn-overlay-host.arn-overlay-host-tooltip, .arn-overlay-backdrop.arn-overlay-backdrop-tooltip',
          '.arn-overlay-host[popover] > .arn-overlay-backdrop.arn-overlay-backdrop',
          ':where(.cdk-overlay-container)',
        ]);
        // The preset layer has no rule in theme.css; provideArnTheme writes it
        expect(block('arn.preset')).toBeUndefined();
      });
    });

    describe('R1: an unlayered universal reset overrides the library (the documented breakage)', () => {
      for (const [name, item] of Object.entries(SPACING)) {
        it(`R1: ${name} is 0px`, () => {
          addStyle(UNIVERSAL_RESET);

          expect(getComputedStyle(element(item.selector)).getPropertyValue(item.property)).toBe(
            '0px',
          );
        });
      }
    });

    it('R2: the same reset in a layer declared before arn leaves the library alone', () => {
      addStyle(`@layer reset, arn; @layer reset { ${UNIVERSAL_RESET} }`);

      expect(read(SPACING)).toEqual(pick(library, SPACING));
    });

    it('R3: without the order statement a layered reset added after theme.css wins', () => {
      addStyle(`@layer reset { ${UNIVERSAL_RESET} }`, 'after-theme');

      expect(read(SPACING)).toEqual(mapValues(SPACING, () => '0px'));
    });

    describe('F1: an unlayered form reset overrides the library (the documented breakage)', () => {
      for (const [name, item] of Object.entries(FORM) as [keyof typeof FORM, Check][]) {
        it(`F1: ${name}`, () => {
          addStyle(FORM_RESET);

          const written = FORM_RESET_VALUE[name];

          expect(getComputedStyle(element(item.selector)).getPropertyValue(item.property)).toBe(
            written === 'inherit' ? inherited(item) : written,
          );
        });
      }
    });

    it('F2: the same form reset in a layer declared before arn leaves the library alone', () => {
      addStyle(`@layer reset, arn; @layer reset { ${FORM_RESET} }`);

      expect(read(FORM)).toEqual(pick(library, FORM));
    });

    it('U1: utilities in a layer declared after arn win on library elements', () => {
      addStyle(`@layer reset, arn, utilities; @layer utilities { ${UTILITY_CSS} }`);

      expect(read(UTILITY)).toEqual(UTILITY_VALUE);
    });

    it('U2: a utility layer that appears before theme.css, with no order statement, loses', () => {
      addStyle(`@layer utilities { ${UTILITY_CSS} }`);

      expect(read(UTILITY)).toEqual(pick(library, UTILITY));
    });

    it('C1: an unlayered consumer rule of zero specificity wins even when it loads first', () => {
      addStyle(':where(.mine-zero) { padding-inline: 5px; }');

      expect([
        getComputedStyle(element('.fx-button')).paddingInlineStart,
        getComputedStyle(element('.fx-input')).paddingInlineStart,
      ]).toEqual(['5px', '5px']);
    });

    for (const where of ['first', 'last'] as const) {
      it(`C2: a single class on the input inside a group wins when it loads ${where}`, () => {
        addStyle('.g-mine { padding-inline-start: 5px; }', where);

        expect(getComputedStyle(element('.fx-group-input')).paddingInlineStart).toBe('5px');
      });
    }

    it('P1: the ripple keeps its geometry under unlayered universal, form and border resets', () => {
      addStyle(`${UNIVERSAL_RESET} ${FORM_RESET} ${BORDER_RESET}`);

      const container = getComputedStyle(element('.arn-ripple-container'));
      const wave = getComputedStyle(element('.arn-ripple-wave'));

      expect([
        container.position,
        container.overflowX,
        container.pointerEvents,
        container.borderTopLeftRadius,
        wave.position,
        wave.borderTopLeftRadius,
        wave.pointerEvents,
      ]).toEqual(['absolute', 'hidden', 'none', '8px', 'absolute', '50%', 'none']);
    });
  });

  describe('color scheme', () => {
    /** Div probes painted with --arn-background, under the given classes (nested in sections). */
    function scheme(classes: { top: string; light: string; dark: string }): string[] {
      const host = addElement(`
        <div class="probe-top" style="background-color: var(--arn-background)"></div>
        <section class="${classes.light}">
          <div class="probe-light" style="background-color: var(--arn-background)"></div>
          <section class="${classes.dark}">
            <div class="probe-dark" style="background-color: var(--arn-background)"></div>
          </section>
        </section>
        <div class="ref-light" style="color-scheme: light; background-color: var(--arn-background)"></div>
        <div class="ref-dark" style="color-scheme: dark; background-color: var(--arn-background)"></div>
      `);
      const bg = (selector: string): string => {
        const found = host.querySelector(selector);

        if (!found) {
          throw new Error(`No ${selector}`);
        }

        return getComputedStyle(found).backgroundColor;
      };

      root.classList.add(classes.top);

      const named = (value: string): string =>
        value === bg('.ref-dark') ? 'dark' : value === bg('.ref-light') ? 'light' : value;

      return [bg('.probe-top'), bg('.probe-light'), bg('.probe-dark')].map(named);
    }

    it('D1: an unlayered html, section { color-scheme: light } does not undo .dark, nor a nested .light / .dark', () => {
      // The element rule matches the root and both nested wrappers: each class must win over it
      addStyle('html, section { color-scheme: light; }');

      expect(scheme({ top: 'dark', light: 'light', dark: 'dark' })).toEqual([
        'dark',
        'light',
        'dark',
      ]);
    });

    it('D2: why .dark and .light stay unlayered: a layered class loses to an unlayered element rule', () => {
      const probe = layeredProbe();

      // Control: the layered class applies while nothing outside the layers competes
      expect(getComputedStyle(probe).colorScheme).toBe('dark');

      addStyle('div { color-scheme: light; --fx-density: 1; }', 'last');
      expect(getComputedStyle(probe).colorScheme).toBe('light');
    });
  });

  describe('density', () => {
    const density = (target: Element): string =>
      getComputedStyle(target).getPropertyValue('--arn-density').trim();

    it('D3: an unlayered html, div { --arn-density: 1 } does not undo data-density="compact"', () => {
      // The element rule matches the root and the container: the attribute must win over it on both
      addStyle('html, div { --arn-density: 1; }');

      const section = addElement('<div data-density="compact"></div>').firstElementChild;

      root.setAttribute('data-density', 'compact');

      expect([density(root), section ? density(section) : '']).toEqual(['0.875', '0.875']);
    });

    it('D3: why [data-density] stays unlayered: a layered rule loses to an unlayered element rule', () => {
      const probe = layeredProbe();
      const value = (): string => getComputedStyle(probe).getPropertyValue('--fx-density').trim();

      // Control: the layered rule applies while nothing outside the layers competes
      expect(value()).toBe('0.875');

      addStyle('div { color-scheme: light; --fx-density: 1; }', 'last');
      expect(value()).toBe('1');
    });
  });

  describe('overlay', () => {
    let fixture: ComponentFixture<OverlayHost>;

    beforeEach(() => {
      resetOverlayProbes();
      fixture = TestBed.createComponent(OverlayHost);
      fixture.detectChanges();
    });

    afterEach(() => {
      fixture.destroy();
      expect(overlayContainer().childElementCount).toBe(0);
    });

    it('O1: with the CDK styles added at the first open (@layer cdk-overlay), the layer z-index tokens apply', () => {
      const trigger = fixture.componentInstance.trigger();

      trigger.open('modal');
      trigger.open('tooltip');

      const zIndex = (element: Element): string => getComputedStyle(element).zIndex;

      expect(layerNames().has('cdk-overlay')).toBe(true);
      expect([
        zIndex(at(overlayHosts(), 0)),
        zIndex(at(overlayBackdrops(), 0)),
        zIndex(at(overlayHosts(), 1)),
      ]).toEqual(['1200', '1200', '1400']);
    });

    it('O2: why the overlay rules stay unlayered: a layered rule loses to a layer added later', () => {
      const host = addElement(`
        <div class="fx-o2 fx-o2-layered" style="position: relative"></div>
        <div class="fx-o2 fx-o2-unlayered" style="position: relative"></div>
      `);

      addStyle(
        `@layer fx-lib { .fx-o2.fx-o2-layered { z-index: 1200; } }
         .fx-o2.fx-o2-unlayered { z-index: 1200; }`,
        'last',
      );
      addStyle('@layer fx-cdk { .fx-o2 { z-index: 1000; } }', 'last');

      const zIndex = (selector: string): string => {
        const found = host.querySelector(selector);

        return found ? getComputedStyle(found).zIndex : '';
      };

      expect([zIndex('.fx-o2-layered'), zIndex('.fx-o2-unlayered')]).toEqual(['1000', '1200']);
    });

    // The recipes name cdk-overlay in the order statement, before arn and the consumer's layers.
    // CDK 22 adds its stylesheet at the first open, after the global styles: without the name in
    // the statement its layer comes last and wins over every earlier layer. Only part of it is
    // layered, though: .cdk-overlay-dark-backdrop's background, the backdrop transition and the
    // z-index values. The pane's position, display, box-sizing, pointer-events, max-width and
    // max-height are unlayered and win over any normal layered rule (decisions 2026-12,
    // "Cascade katmanları").

    /** The consumer's global stylesheet: before the CDK styles, with or without the statement. */
    function consumerLayer(css: string, statement: boolean): void {
      addStyle(`${statement ? '@layer cdk-overlay, fx-app;' : ''} @layer fx-app { ${css} }`);
    }

    const BACKDROP_CSS =
      '.arn-overlay-backdrop { background-color: rgb(10, 20, 30); color: rgb(10, 20, 30); }';

    function openModal(panelClass: string[] = []): { pane: Element; backdrop: Element } {
      fixture.componentInstance.trigger().open('modal', { panelClass });

      return {
        pane: at(overlayPanes(), 0),
        backdrop: at(overlayBackdrops(), 0),
      };
    }

    it("O3: control: the CDK styles are in the document and the backdrop has CDK's dark color", () => {
      const { backdrop } = openModal();

      expect(layerNames().has('cdk-overlay')).toBe(true);
      expect(getComputedStyle(backdrop).backgroundColor).toBe('rgba(0, 0, 0, 0.32)');
    });

    it('O3: a backdrop background in a consumer layer loses when the statement leaves out cdk-overlay', () => {
      consumerLayer(BACKDROP_CSS, false);

      const style = getComputedStyle(openModal().backdrop);

      // Control: the rule matches the backdrop (CDK sets no color).
      expect(style.color).toBe('rgb(10, 20, 30)');
      expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0.32)');
    });

    it('O3: a backdrop background in a consumer layer wins when cdk-overlay comes first in the statement', () => {
      consumerLayer(BACKDROP_CSS, true);

      const style = getComputedStyle(openModal().backdrop);

      expect(style.color).toBe('rgb(10, 20, 30)');
      expect(style.backgroundColor).toBe('rgb(10, 20, 30)');
    });

    for (const statement of [false, true]) {
      const order = statement ? 'with cdk-overlay first in the statement' : 'without the statement';

      it(`O4: a layered display on the pane loses to CDK's unlayered display: flex, ${order}`, () => {
        consumerLayer('.fx-pane { display: block; padding-left: 24px; }', statement);

        const style = getComputedStyle(openModal(['fx-pane']).pane);

        // Control: the rule matches the pane (CDK sets no padding).
        expect(style.paddingLeft).toBe('24px');
        expect(style.display).toBe('flex');
      });

      it(`O4: the same layered display with !important wins, ${order}`, () => {
        consumerLayer('.fx-pane { display: block !important; padding-left: 24px; }', statement);

        const style = getComputedStyle(openModal(['fx-pane']).pane);

        expect(style.paddingLeft).toBe('24px');
        expect(style.display).toBe('block');
      });
    }
  });
});

function pick<K extends string>(
  values: Record<string, string>,
  checks: Record<K, Check>,
): Record<K, string> {
  return mapValues(checks, (_, name) => values[name] ?? '');
}

function mapValues<K extends string, T>(
  checks: Record<K, Check>,
  map: (item: Check, name: K) => T,
): Record<K, T> {
  const result = {} as Record<K, T>;

  for (const [name, item] of Object.entries(checks) as [K, Check][]) {
    result[name] = map(item, name);
  }

  return result;
}

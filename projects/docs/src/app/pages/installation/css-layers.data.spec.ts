import { THEME_CSS } from '../../api/testing/theme-source';
import {
  ANGULAR_JSON_AFTER,
  ANGULAR_JSON_BEFORE,
  BOOTSTRAP_5_RECIPE,
  CSS_RECIPES,
  LAYERS_CODE,
  layerOrder,
  PANE_CODE,
  PANE_CSS_CODE,
  PLAIN_RECIPE,
} from './css-layers.data';

// The recipes as measured outside the repo (decisions 2026-12, "Cascade katmanları"): the layer
// that holds a framework's reset comes first, then cdk-overlay, then arn, then the utilities.

/** The layer each recipe puts its reset in, and the layers its utilities are in. */
const FRAMEWORK_LAYERS: Record<string, { reset: string | null; utilities: readonly string[] }> = {
  plain: { reset: null, utilities: [] },
  'tailwind-3': { reset: 'tailwind-base', utilities: ['tailwind-utilities'] },
  'tailwind-4': { reset: 'base', utilities: ['components', 'utilities'] },
  'bootstrap-5': { reset: 'bootstrap', utilities: [] },
  reset: { reset: 'reset', utilities: [] },
};

describe('CSS layer recipes', () => {
  it('has the five recipes, the plain one first', () => {
    expect(CSS_RECIPES.map((recipe) => recipe.id)).toEqual([
      'plain',
      'tailwind-3',
      'tailwind-4',
      'bootstrap-5',
      'reset',
    ]);
  });

  it("names arn, the root of the theme's own layers", () => {
    expect(layerOrder(THEME_CSS)).toEqual(['arn.theme', 'arn.preset', 'arn.components']);
  });

  for (const recipe of CSS_RECIPES) {
    describe(recipe.id, () => {
      const order = layerOrder(recipe.code);
      const at = (name: string): number => order.indexOf(name);
      const layers = FRAMEWORK_LAYERS[recipe.id];

      it('starts with the order statement, before any import or layer block', () => {
        const code = recipe.code.replace(/\/\*[\s\S]*?\*\//g, '').trim();

        expect(code.startsWith(`@layer ${order.join(', ')};`)).toBe(true);
      });

      it('names cdk-overlay before arn', () => {
        expect(at('cdk-overlay')).toBeGreaterThanOrEqual(0);
        expect(at('cdk-overlay')).toBeLessThan(at('arn'));
      });

      it('names the reset layer before cdk-overlay and the utility layers after arn', () => {
        if (layers?.reset) {
          expect(at(layers.reset)).toBeGreaterThanOrEqual(0);
          expect(at(layers.reset)).toBeLessThan(at('cdk-overlay'));
        }

        for (const name of layers?.utilities ?? []) {
          expect(at(name)).toBeGreaterThan(at('arn'));
        }
      });

      it('names its setup in the first line, which the page shows', () => {
        const first = recipe.code.split(/\n/)[0]?.toLowerCase() ?? '';

        expect(first).toContain(
          recipe.id === 'plain' ? 'src/styles.css' : recipe.label.toLowerCase(),
        );
      });

      it('imports the theme', () => {
        expect(recipe.code).toContain("@import '@arn-ng/ui/theme.css';");
      });
    });
  }

  it('imports Bootstrap into the layer the statement names', () => {
    expect(BOOTSTRAP_5_RECIPE.code).toContain(
      "@import 'bootstrap/dist/css/bootstrap.css' layer(bootstrap);",
    );
  });

  it('moves the stylesheet out of the angular.json array', () => {
    expect(ANGULAR_JSON_BEFORE).toContain('node_modules/bootstrap/dist/css/bootstrap.css');
    expect(ANGULAR_JSON_AFTER).not.toContain('bootstrap.css');
  });

  it('writes the !important form of a utility as each Tailwind version spells it', () => {
    expect(PANE_CODE).toMatch(/'!block'.*Tailwind v3/);
    expect(PANE_CODE).toMatch(/'block!'.*Tailwind v4/);
    expect(PANE_CODE).not.toContain('{ display');
  });

  it('writes the CSS form as one rule of two classes on the pane', () => {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(PANE_CSS_CODE);

    expect(Array.from(sheet.cssRules).map((rule) => (rule as CSSStyleRule).selectorText)).toEqual([
      '.arn-overlay-pane.my-pane',
    ]);
  });

  it("quotes the theme's own statement", () => {
    expect(LAYERS_CODE).toContain(`@layer ${layerOrder(THEME_CSS).join(', ')};`);
    expect(THEME_CSS).toContain('.dark {');
  });

  it('reads the first statement and ignores comments and layer blocks', () => {
    expect(layerOrder('/* @layer x; */ @layer a {} @layer b, c.d ;')).toEqual(['b', 'c.d']);
    expect(layerOrder('@import "x";')).toEqual([]);
    expect(layerOrder(PLAIN_RECIPE.code)).toEqual(['cdk-overlay', 'arn']);
  });
});

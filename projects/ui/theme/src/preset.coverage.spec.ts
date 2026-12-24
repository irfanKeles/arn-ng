import { COMPONENT_CSS, THEME_CSS } from '../../testing/sources';
import {
  COMPONENTS,
  CONTROL_PROPS,
  kebab,
  LIBRARY_DERIVED,
  type PresetKind,
  SEMANTIC_COLORS,
  SEMANTIC_SCALE,
  SIZES,
  Z_INDEX,
} from './preset.tokens';
import { runPreset } from './preset.testing';
import type { ArnPreset } from './preset.types';

const sample = (kind: PresetKind): string | number =>
  kind === 'color' ? 'red' : kind === 'weight' ? 500 : '1px';

/** A preset that sets every key the maps list. */
function fullPreset(): ArnPreset {
  const fill = (props: Readonly<Record<string, PresetKind>>): Record<string, string | number> =>
    Object.fromEntries(Object.entries(props).map(([key, kind]) => [key, sample(kind)]));
  const components: Record<string, unknown> = {};

  for (const [key, { props, groups }] of Object.entries(COMPONENTS)) {
    components[key] = {
      ...fill(props),
      ...Object.fromEntries(
        Object.entries<Readonly<Record<string, PresetKind>>>(groups).map(([group, own]) => [
          group,
          fill(own),
        ]),
      ),
    };
  }

  return {
    semantic: { ...fill(SEMANTIC_COLORS), ...fill(SEMANTIC_SCALE) },
    control: Object.fromEntries(
      Object.keys(CONTROL_PROPS).map((key) => [
        key,
        Object.fromEntries(SIZES.map((size) => [size, '1px'])),
      ]),
    ),
    components,
    zIndex: Object.fromEntries(Object.keys(Z_INDEX).map((key) => [key, 1])),
  };
}

/** The custom properties declared on :root in theme.css, with their values as written. */
function rootTokens(): Map<string, string> {
  const sheet = new CSSStyleSheet();
  const found = new Map<string, string>();

  sheet.replaceSync(THEME_CSS);

  const walk = (rules: CSSRuleList): void => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule && rule.selectorText === ':root') {
        for (const name of Array.from(rule.style)) {
          if (name.startsWith('--')) {
            found.set(name, rule.style.getPropertyValue(name).trim());
          }
        }
      } else if ('cssRules' in rule && rule.cssRules instanceof CSSRuleList) {
        walk(rule.cssRules);
      }
    }
  };

  walk(sheet.cssRules);

  return found;
}

describe('preset coverage', () => {
  const root = rootTokens();
  const written = [...runPreset(fullPreset()).tokens.keys()];
  const componentCss = Object.values(COMPONENT_CSS).join('\n');

  it('the full preset writes every key without a warning', () => {
    const { warnings } = runPreset(fullPreset());

    expect(warnings).toEqual([]);
    expect(written.length).toBe(
      Object.keys(SEMANTIC_COLORS).length +
        Object.keys(SEMANTIC_SCALE).length +
        Object.keys(CONTROL_PROPS).length * SIZES.length +
        // radius, and the 37 and 28 color tokens (decisions 2026-12, "Renk token'ları iki eksende")
        (1 + 37) +
        (1 + 28) +
        // The rest; input has one variant token, filled.bg (decisions 2026-12, "Input variant")
        [
          COMPONENTS.input,
          COMPONENTS.inputGroup,
          COMPONENTS.checkbox,
          COMPONENTS.field,
          COMPONENTS.select,
        ].reduce((sum, { props }) => sum + Object.keys(props).length, 0) +
        1 +
        // select.filled.bg
        1 +
        Object.keys(Z_INDEX).length,
    );
  });

  it('every token of the preset is defined on :root or read by a component stylesheet', () => {
    // The formatter may put the name on the line after `var(`
    const reads = (name: string): boolean =>
      new RegExp(`var\\(\\s*${name}\\s*[,)]`).test(componentCss);
    const unread = written.filter((name) => !root.has(name) && !reads(name));

    expect(unread).toEqual([]);
  });

  it('every severity and variant token a component stylesheet reads is in the preset', () => {
    const read = new Set(
      Array.from(
        componentCss.matchAll(
          /var\(\s*(--arn-(?:button|badge|input)-(?:primary|secondary|success|info|warning|destructive|solid|outline|ghost|link|soft|filled)-[a-z-]+)/g,
        ),
        (match) => match[1] ?? '',
      ),
    );

    expect([...read].sort()).toEqual(
      written
        .filter(
          (name) =>
            (/^--arn-(button|badge)-/.test(name) && !name.endsWith('-radius')) ||
            name.startsWith('--arn-input-filled-'),
        )
        .sort(),
    );
  });

  it('the semantic colors are exactly the light-dark() tokens of theme.css', () => {
    const themeColors = [...root]
      .filter(([, value]) => value.startsWith('light-dark('))
      .map(([name]) => name);
    const presetColors = written.filter((name) =>
      Object.keys(SEMANTIC_COLORS).some(
        (key) => name === `--arn-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`,
      ),
    );

    expect(presetColors.sort()).toEqual(themeColors.sort());
  });

  it('the control tokens are exactly the per-size tokens of theme.css', () => {
    const pattern = /^--arn-control-.+-(xs|sm|md|lg|xl)$/;

    expect(written.filter((name) => pattern.test(name)).sort()).toEqual(
      [...root.keys()].filter((name) => pattern.test(name)).sort(),
    );
  });

  it('the zIndex tokens are exactly the --arn-z-* tokens of theme.css, --arn-z-overlay included', () => {
    const z = (name: string): boolean => name.startsWith('--arn-z-');

    expect(root.get('--arn-z-overlay')).toBe('1000');
    expect(written.filter(z).sort()).toEqual([...root.keys()].filter(z).sort());
  });

  it('LIBRARY_DERIVED lists exactly the tokens of theme.css that derive from a semantic token', () => {
    // Transitive: a token that reads a derived token derives from the semantic token too
    const sources = new Set(
      [...Object.keys(SEMANTIC_COLORS), ...Object.keys(SEMANTIC_SCALE)].map(
        (key) => `--arn-${kebab(key)}`,
      ),
    );
    const derived: Record<string, string[]> = {};
    let changed = true;

    while (changed) {
      changed = false;

      for (const [name, value] of root) {
        const reads = Array.from(
          value.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)/gi),
          (match) => match[1] ?? '',
        ).filter((target) => sources.has(target) || target in derived);

        if (reads.length > 0 && !(name in derived) && !sources.has(name)) {
          derived[name] = [...new Set(reads)];
          changed = true;
        }
      }
    }

    expect(Object.keys(derived).length).toBeGreaterThan(0);
    expect(derived).toEqual(LIBRARY_DERIVED);
  });
});

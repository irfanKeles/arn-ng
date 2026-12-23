import { captureWarnings } from '../../testing/console';
import { presetToCss } from './preset.css';
import { runPreset } from './preset.testing';
import type { ArnPreset } from './preset.types';

/** One rejected and one accepted value per rule; the accepted one is written as given. */
const RULES: readonly (readonly [
  rule: string,
  rejected: string,
  accepted: string,
  reason: string,
])[] = [
  ['";"', 'red; color: blue', 'red', '";"'],
  ['"{" (an unresolved reference)', '{nope}', '{primary}', '{nope}'],
  ['"}"', 'red}', 'oklch(60% 0.2 250deg)', '"}"'],
  ['"<"', '</style><script>alert(1)</script>', 'calc(1rem + 2px)', '"<"'],
  ['">"', 'a > b', 'a b', '">"'],
  ['"!"', 'red !important', 'rgb(1 2 3 / 50%)', '"!"'],
  ['a backslash', '\\72 ed', 'red', 'a backslash'],
  ['"/*"', 'red /* x', 'red / 2', '"/*"'],
  ['a line break', 'red\nblue', 'red blue', 'a line break'],
  ['an unclosed quote', "'Segoe UI", "'Segoe UI', sans-serif", 'an unclosed quote'],
  ['an unclosed double quote', '"Segoe UI', '"Segoe UI", sans-serif', 'an unclosed quote'],
  [
    'unbalanced (',
    'rgb(1, 2, 3',
    'light-dark(calc(1px * 2), color-mix(in oklch, {primary} 80%, white))',
    'unbalanced brackets',
  ],
  ['unbalanced [', '[a', "'a(b', serif", 'unbalanced brackets'],
  ['a stray )', 'red)', 'min(1px, 2px)', 'unbalanced brackets'],
  ['crossed brackets', '([)]', '([])', 'unbalanced brackets'],
  ['an empty value', '  ', '0', 'empty'],
];

describe('preset value checks', () => {
  for (const [rule, rejected, accepted, reason] of RULES) {
    it(`rejects ${rule}, drops only that token, writes the rest`, () => {
      const { tokens, warnings, css } = runPreset({
        semantic: { primary: 'blue', ring: rejected, radius: '1rem' },
      });

      expect(tokens.has('--arn-ring')).toBe(false);
      expect(tokens.get('--arn-primary')).toBe('blue');
      expect(tokens.get('--arn-radius')).toBe('1rem');
      expect(warnings.length).toBe(1);
      expect(warnings[0]).toContain('--arn-ring');
      expect(warnings[0]).toContain(reason);
      expect(css).not.toContain('</style');
    });

    it(`accepts the valid value next to ${rule}`, () => {
      const { tokens, warnings } = runPreset({ semantic: { ring: accepted } });

      expect(warnings).toEqual([]);
      expect(tokens.get('--arn-ring')).toBe(accepted.replace('{primary}', 'var(--arn-primary)'));
    });
  }

  it('checks each half of a { light, dark } pair', () => {
    const { tokens, warnings } = runPreset({
      semantic: { primary: { light: 'red', dark: 'red; x' }, ring: { light: 'a', dark: 'b' } },
    });

    expect(tokens.has('--arn-primary')).toBe(false);
    expect(tokens.get('--arn-ring')).toBe('light-dark(a, b)');
    expect(warnings.length).toBe(1);
  });

  it('checks the value after the references are resolved', () => {
    // '{primary}' alone would contain "{"; resolved it is var(--arn-primary)
    expect(
      runPreset({ extend: { a: 'color-mix(in oklch, {primary} 50%, white)' } }).tokens.get(
        '--app-a',
      ),
    ).toBe('color-mix(in oklch, var(--arn-primary) 50%, white)');
  });

  it('zIndex takes integers only', () => {
    const { tokens, warnings } = runPreset({
      zIndex: { overlay: 1200, modal: 1.5, toast: '1300' as unknown as number },
    });

    expect(tokens.get('--arn-z-overlay')).toBe('1200');
    expect(tokens.has('--arn-z-modal')).toBe(false);
    expect(tokens.has('--arn-z-toast')).toBe(false);
    expect(warnings.length).toBe(2);
  });

  it('rejects an invalid extend name and warns about a name written twice', () => {
    const { tokens, warnings } = runPreset({
      extend: {
        'my brand': 'red',
        'bad-': 'red',
        '1st': 'red',
        brandAccent: 'a',
        brand: { accent: 'b' },
      },
    });

    expect([...tokens.keys()]).toEqual(['--app-brand-accent']);
    expect(tokens.get('--app-brand-accent')).toBe('b');
    expect(warnings.filter((message) => message.includes('not a valid name')).length).toBe(3);
    expect(warnings.some((message) => message.includes('--app-brand-accent is set twice'))).toBe(
      true,
    );
  });

  it('warns about unknown keys and wrong value types, and ignores them', () => {
    const { tokens, warnings } = runPreset(
      JSON.parse(
        '{"semantic":{"primery":"red","radius":{"light":"1px","dark":"2px"}},"theme":{},"components":{"button":{"bg":"red","default":{"ringColor":"x"}},"card":{}},"control":{"height":{"xxl":"1px"}}}',
      ) as ArnPreset,
    );

    expect(tokens.size).toBe(0);
    expect(warnings.length).toBe(7);
  });

  it('warns through ɵdevWarn in development by default', () => {
    const warnings = captureWarnings(() => presetToCss({ semantic: { ring: 'red;' } }));

    expect(warnings.length).toBe(1);
    expect(warnings[0]).toMatch(/^\[@arn-ng\/ui\] provideArnTheme: --arn-ring/);
  });
});

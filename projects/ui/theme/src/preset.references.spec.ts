import { defineArnPreset } from './preset.merge';
import { runPreset } from './preset.testing';

describe('preset references', () => {
  describe('lookup order: semantic names first, then extend', () => {
    it('resolves a semantic name, a one-part and a dotted extend name', () => {
      const { tokens, warnings } = runPreset({
        semantic: { ring: '{primary}' },
        extend: {
          sidebar: 'red',
          brand: { accent: 'blue' },
          a: '{sidebar}',
          b: 'color-mix(in oklch, {brand.accent} 50%, {primaryForeground})',
          c: '{brandAccent}',
        },
      });

      expect(warnings).toEqual([]);
      expect(tokens.get('--arn-ring')).toBe('var(--arn-primary)');
      expect(tokens.get('--app-a')).toBe('var(--app-sidebar)');
      expect(tokens.get('--app-b')).toBe(
        'color-mix(in oklch, var(--app-brand-accent) 50%, var(--arn-primary-foreground))',
      );
      expect(tokens.get('--app-c')).toBe('var(--app-brand-accent)');
    });

    it('an extend name equal to a semantic name is written, warned, and loses the reference', () => {
      const { tokens, warnings } = runPreset({ extend: { primary: 'red', a: '{primary}' } });

      expect(tokens.get('--app-primary')).toBe('red');
      expect(tokens.get('--app-a')).toBe('var(--arn-primary)');
      expect(warnings.length).toBe(1);
      expect(warnings[0]).toContain('extend.primary has the name of a semantic token');
    });

    it('a reference to a subtree, not a leaf, is unknown', () => {
      const { tokens, warnings } = runPreset({
        extend: { brand: { accent: 'red' }, a: '{brand}' },
      });

      expect(tokens.has('--app-a')).toBe(false);
      expect(warnings[0]).toContain('{brand}');
    });
  });

  describe('{ light, dark } is a color only when both are strings', () => {
    it('a light / dark subtree of extend stays a subtree', () => {
      const { tokens } = runPreset({ extend: { light: { bg: 'x' }, dark: { bg: 'y' } } });

      expect(Object.fromEntries(tokens)).toEqual({ '--app-light-bg': 'x', '--app-dark-bg': 'y' });
    });

    it('{ light: string, dark: number } is a subtree', () => {
      const { tokens } = runPreset({ extend: { tone: { light: 'a', dark: 2 } } });

      expect(Object.fromEntries(tokens)).toEqual({
        '--app-tone-light': 'a',
        '--app-tone-dark': '2',
      });
    });

    it('{ light: string, dark: string } is light-dark()', () => {
      expect(
        runPreset({ extend: { tone: { light: 'a', dark: 'b' } } }).tokens.get('--app-tone'),
      ).toBe('light-dark(a, b)');
    });

    it('merging keeps the same distinction', () => {
      const merged = defineArnPreset(
        { extend: { tone: { light: 'a', dark: 2 } } },
        { extend: { tone: { light: 'c' } } },
      );

      expect(Object.fromEntries(runPreset(merged).tokens)).toEqual({
        '--app-tone-light': 'c',
        '--app-tone-dark': '2',
      });
    });
  });

  describe('loops are not written', () => {
    const loopWarning = (warnings: readonly string[]): string =>
      warnings.find((message) => message.includes('a loop of references')) ?? '';

    it('a semantic token that refers to itself in the light half', () => {
      const { tokens, warnings } = runPreset({
        semantic: { primary: { light: '{primary}', dark: 'red' }, ring: 'blue' },
      });

      expect(tokens.has('--arn-primary')).toBe(false);
      expect(tokens.get('--arn-ring')).toBe('blue');
      expect(loopWarning(warnings)).toContain('(--arn-primary → --arn-primary)');
    });

    it('a semantic token that refers to itself in the dark half', () => {
      const { tokens } = runPreset({ semantic: { primary: { light: 'red', dark: '{primary}' } } });

      expect(tokens.has('--arn-primary')).toBe(false);
    });

    it('primary ↔ ring', () => {
      const { tokens, warnings } = runPreset({
        semantic: { primary: '{ring}', ring: '{primary}', border: '{primary}' },
      });

      expect(tokens.has('--arn-primary')).toBe(false);
      expect(tokens.has('--arn-ring')).toBe(false);
      // Outside the loop: a semantic reference stays valid with the library value
      expect(tokens.get('--arn-border')).toBe('var(--arn-primary)');
      expect(loopWarning(warnings)).toContain('(--arn-primary → --arn-ring → --arn-primary)');
    });

    it('extend a → b → a', () => {
      const { tokens, warnings } = runPreset({ extend: { a: '{b}', b: '{a}', c: 'red' } });

      expect([...tokens.keys()]).toEqual(['--app-c']);
      expect(loopWarning(warnings)).toContain('(--app-a → --app-b → --app-a)');
    });

    it('semantic ↔ extend', () => {
      const { tokens, warnings } = runPreset({
        semantic: { primary: '{brand}' },
        extend: { brand: '{primary}' },
      });

      expect(tokens.size).toBe(0);
      expect(loopWarning(warnings)).toContain('--arn-primary → --app-brand → --arn-primary');
    });

    it('a loop through a node reached only by a later edge', () => {
      // a → b, b → a, a → c, c → b: c is in the loop a → c → b → a too
      const { tokens } = runPreset({ extend: { a: '{b} {c}', b: '{a}', c: '{b}' } });

      expect(tokens.size).toBe(0);
    });

    describe('plain var() references are edges too', () => {
      it('a color that refers to itself with var()', () => {
        const { tokens, warnings } = runPreset({
          semantic: { primary: 'color-mix(in oklch, var(--arn-primary) 90%, black)' },
        });

        expect(tokens.has('--arn-primary')).toBe(false);
        expect(loopWarning(warnings)).toContain('(--arn-primary → --arn-primary)');
      });

      it('a radius that refers to itself with var()', () => {
        const { tokens, warnings } = runPreset({
          semantic: { radius: 'calc(var(--arn-radius) * 2)' },
        });

        expect(tokens.has('--arn-radius')).toBe(false);
        expect(loopWarning(warnings)).toContain('(--arn-radius → --arn-radius)');
      });

      it('primary ↔ ring, one with {…} and the other with var()', () => {
        const { tokens } = runPreset({
          semantic: { primary: '{ring}', ring: 'var(--arn-primary)' },
        });

        expect(tokens.size).toBe(0);
      });

      it('a var() with a fallback is an edge', () => {
        const { tokens } = runPreset({ semantic: { primary: 'var(--arn-primary, red)' } });

        expect(tokens.size).toBe(0);
      });

      it('a var() of a name the preset does not write is free: no drop, no warning', () => {
        const { tokens, warnings } = runPreset({
          semantic: { primary: 'var(--my-brand)', ring: 'var(--arn-neutral-500)' },
        });

        expect(warnings).toEqual([]);
        expect(tokens.get('--arn-primary')).toBe('var(--my-brand)');
        expect(tokens.get('--arn-ring')).toBe('var(--arn-neutral-500)');
      });

      it('var(--app-b) to a dropped extend token drops the reader', () => {
        const { tokens } = runPreset({ extend: { a: 'var(--app-b)', b: 'red; x' } });

        expect(tokens.size).toBe(0);
      });
    });
  });

  describe('a token that refers to a dropped token', () => {
    it('is dropped and warned when the target is an extend token, transitively', () => {
      const { tokens, warnings } = runPreset({
        extend: { b: 'red; x', a: '{b}', c: '{a}', d: 'blue' },
      });

      expect([...tokens.keys()]).toEqual(['--app-d']);
      expect(
        warnings.some(
          (message) => message.includes('--app-a') && message.includes('refers to --app-b'),
        ),
      ).toBe(true);
      expect(
        warnings.some(
          (message) => message.includes('--app-c') && message.includes('refers to --app-a'),
        ),
      ).toBe(true);
    });

    it('stays when the target is a semantic token: the library value is there', () => {
      const { tokens } = runPreset({
        semantic: { primary: 'red; x' },
        extend: { x: '{primary}' },
        components: { button: { default: { bg: '{primary}' } } },
      });

      expect(tokens.has('--arn-primary')).toBe(false);
      expect(tokens.get('--app-x')).toBe('var(--arn-primary)');
      expect(tokens.get('--arn-button-default-bg')).toBe('var(--arn-primary)');
    });

    it('is dropped when the target is in a loop', () => {
      const { tokens } = runPreset({ extend: { a: '{b}', b: '{a}', c: '{a}' } });

      expect(tokens.size).toBe(0);
    });
  });
});

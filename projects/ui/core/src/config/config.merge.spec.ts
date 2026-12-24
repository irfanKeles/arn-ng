import { captureWarnings } from '../../../testing/console';
import { deepMerge, sanitizeConfig } from './config.merge';
import type { ArnConfig } from './config.types';

describe('deepMerge', () => {
  const base = {
    common: { yes: 'Yes', no: 'No' },
    names: ['a', 'b', 'c'] as readonly string[],
    flag: true,
  };

  it('merges nested objects and keeps keys that are not given', () => {
    expect(deepMerge(base, { common: { yes: 'Evet' } })).toEqual({
      common: { yes: 'Evet', no: 'No' },
      names: ['a', 'b', 'c'],
      flag: true,
    });
  });

  it('replaces an array as a whole instead of splitting it', () => {
    expect(deepMerge(base, { names: ['x'] }).names).toEqual(['x']);
  });

  it('skips undefined values', () => {
    expect(deepMerge(base, { flag: undefined, common: { no: undefined } })).toEqual(base);
  });

  it('returns base itself when there is no patch', () => {
    expect(deepMerge(base, undefined)).toBe(base);
  });

  it('does not mutate the inputs', () => {
    const patch = { common: { yes: 'Evet' } };
    const snapshot = JSON.stringify(base);

    const result = deepMerge(base, patch);

    expect(JSON.stringify(base)).toBe(snapshot);
    expect(patch).toEqual({ common: { yes: 'Evet' } });
    expect(result.common).not.toBe(base.common);
  });

  it('on a two-level ArnConfig, a single leaf keeps its siblings at every level', () => {
    const config: ArnConfig = {
      size: 'sm',
      messages: { common: { ok: 'Tamam', yes: 'Evet' }, dialog: { closeLabel: 'Kapat' } },
      defaults: { button: { size: 'xs', variant: 'ghost' }, badge: { variant: 'outline' } },
    };

    expect(deepMerge(config, { messages: { common: { ok: 'Peki' } } })).toEqual({
      size: 'sm',
      messages: { common: { ok: 'Peki', yes: 'Evet' }, dialog: { closeLabel: 'Kapat' } },
      defaults: { button: { size: 'xs', variant: 'ghost' }, badge: { variant: 'outline' } },
    });
    expect(deepMerge(config, { defaults: { button: { size: 'xl' } } })).toEqual({
      size: 'sm',
      messages: { common: { ok: 'Tamam', yes: 'Evet' }, dialog: { closeLabel: 'Kapat' } },
      defaults: { button: { size: 'xl', variant: 'ghost' }, badge: { variant: 'outline' } },
    });
  });

  it('the __proto__ key does not change the prototype', () => {
    const patch = JSON.parse('{"__proto__": {"polluted": true}}') as Partial<typeof base>;
    const result = deepMerge(base, patch);

    expect('polluted' in result).toBe(false);
    expect('polluted' in {}).toBe(false);
  });
});

describe('sanitizeConfig', () => {
  /** Mimics a consumer that bypasses the type system (JS, JSON). */
  const untyped = (value: object): ArnConfig => value;

  it('passes a valid config through unchanged without warning', () => {
    const config: ArnConfig = {
      size: 'sm',
      density: 'compact',
      colorScheme: 'dark',
      direction: 'rtl',
      ripple: true,
      locale: 'tr-TR',
      messages: { common: { ok: 'Tamam' } },
      forms: { showErrorsOn: 'dirty' },
    };
    let result: ArnConfig = {};

    const warnings = captureWarnings(() => {
      result = sanitizeConfig(config, 'test');
    });

    expect(result).toEqual(config);
    expect(warnings).toEqual([]);
  });

  it('drops an unknown field and warns', () => {
    let result: ArnConfig = {};

    const warnings = captureWarnings(() => {
      result = sanitizeConfig(untyped({ sise: 'sm', size: 'lg' }), 'provideArn');
    });

    expect(result).toEqual({ size: 'lg' });
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toContain('provideArn');
    expect(warnings[0]).toContain('"sise"');
  });

  it('drops an invalid value and warns', () => {
    let result: ArnConfig = {};

    const warnings = captureWarnings(() => {
      result = sanitizeConfig(
        untyped({
          size: 'huge',
          density: 'dense',
          ripple: 'yes',
          locale: 5,
          messages: 'x',
          forms: { showErrorsOn: 'blur' },
          colorScheme: 'dark',
        }),
        'test',
      );
    });

    expect(result).toEqual({ colorScheme: 'dark' });
    expect(warnings.length).toBe(6);
    expect(warnings[0]).toContain('"huge"');
    expect(warnings[0]).toContain('"size"');
  });

  it('silently skips an undefined field', () => {
    let result: ArnConfig = {};

    const warnings = captureWarnings(() => {
      result = sanitizeConfig({ size: undefined, density: 'compact' }, 'test');
    });

    expect(result).toEqual({ density: 'compact' });
    expect(warnings).toEqual([]);
  });

  it('does not treat a name from Object.prototype as a known field', () => {
    const warnings = captureWarnings(() => {
      expect(sanitizeConfig(untyped({ toString: 'x' }), 'test')).toEqual({});
    });

    expect(warnings.length).toBe(1);
  });

  describe('defaults', () => {
    function sanitize(config: object): { result: ArnConfig; warnings: string[] } {
      let result: ArnConfig = {};
      const warnings = captureWarnings(() => {
        result = sanitizeConfig(untyped(config), 'provideArn');
      });

      return { result, warnings };
    }

    it('passes valid defaults through unchanged without warning', () => {
      const defaults = {
        button: { size: 'xs', severity: 'secondary', variant: 'ghost' },
        badge: { severity: 'success', variant: 'soft' },
        input: { size: 'xl', variant: 'filled' },
      };

      expect(sanitize({ defaults })).toEqual({ result: { defaults }, warnings: [] });
    });

    it('drops only the invalid leaf; its valid siblings stay', () => {
      const { result, warnings } = sanitize({
        defaults: { button: { size: 'huge', variant: 'ghost' }, input: { size: 'lg' } },
      });

      expect(result).toEqual({ defaults: { button: { variant: 'ghost' }, input: { size: 'lg' } } });
      expect(warnings).toEqual([
        '[@arn-ng/ui] provideArn: invalid value "huge" for "defaults.button.size" was ignored.',
      ]);
    });

    it('input.variant takes the input variants only', () => {
      const { result, warnings } = sanitize({
        defaults: { input: { size: 'lg', variant: 'solid' } },
      });

      expect(result).toEqual({ defaults: { input: { size: 'lg' } } });
      expect(warnings).toEqual([
        '[@arn-ng/ui] provideArn: invalid value "solid" for "defaults.input.variant" was ignored.',
      ]);
    });

    it('drops an unknown component and an unknown field, each with a warning', () => {
      const { result, warnings } = sanitize({
        defaults: { card: { size: 'sm' }, badge: { size: 'sm', severity: 'secondary' } },
      });

      expect(result).toEqual({ defaults: { badge: { severity: 'secondary' } } });
      expect(warnings).toEqual([
        '[@arn-ng/ui] provideArn: unknown config key "defaults.card" was ignored.',
        '[@arn-ng/ui] provideArn: unknown config key "defaults.badge.size" was ignored.',
      ]);
    });

    it('a component that is not an object drops alone', () => {
      const { result, warnings } = sanitize({
        defaults: { button: 'sm', badge: { severity: 'destructive' } },
      });

      expect(result).toEqual({ defaults: { badge: { severity: 'destructive' } } });
      expect(warnings).toEqual([
        '[@arn-ng/ui] provideArn: invalid value "sm" for "defaults.button" was ignored.',
      ]);
    });

    it('defaults that are not an object drop as a whole', () => {
      const { result, warnings } = sanitize({ defaults: ['button'], size: 'lg' });

      expect(result).toEqual({ size: 'lg' });
      expect(warnings).toEqual([
        '[@arn-ng/ui] provideArn: invalid value ["button"] for "defaults" was ignored.',
      ]);
    });

    it('a variant of the other component is rejected (button variants are not badge variants)', () => {
      const { result, warnings } = sanitize({ defaults: { badge: { variant: 'ghost' } } });

      expect(result).toEqual({ defaults: { badge: {} } });
      expect(warnings.length).toBe(1);
    });

    it('every severity is accepted by both components', () => {
      const severities = ['primary', 'secondary', 'success', 'info', 'warning', 'destructive'];

      for (const severity of severities) {
        const defaults = { button: { severity }, badge: { severity } };

        expect(sanitize({ defaults })).toEqual({ result: { defaults }, warnings: [] });
      }
    });

    it('the variant names before the split have no alias: each is dropped with a warning', () => {
      for (const variant of ['default', 'secondary', 'destructive', 'success', 'warning', 'info']) {
        for (const component of ['button', 'badge']) {
          const { result, warnings } = sanitize({ defaults: { [component]: { variant } } });

          expect(result).toEqual({ defaults: { [component]: {} } });
          expect(warnings).toEqual([
            `[@arn-ng/ui] provideArn: invalid value "${variant}" for "defaults.${component}.variant" was ignored.`,
          ]);
        }
      }
    });

    // A key from Object.prototype must not reach a validator table at any level
    for (const key of ['constructor', 'toString', '__proto__']) {
      it(`"${key}" is unknown as a top-level key, a component and a field`, () => {
        const parse = (json: string): object => JSON.parse(json) as object;

        const top = sanitize(parse(`{"${key}": {"polluted": true}, "size": "sm"}`));
        const component = sanitize(
          parse(`{"defaults": {"${key}": {"polluted": true}, "input": {"size": "sm"}}}`),
        );
        const field = sanitize(
          parse(`{"defaults": {"button": {"${key}": {"polluted": true}, "variant": "link"}}}`),
        );

        expect(top.result).toEqual({ size: 'sm' });
        expect(top.warnings).toEqual([
          `[@arn-ng/ui] provideArn: unknown config key "${key}" was ignored.`,
        ]);
        expect(component.result).toEqual({ defaults: { input: { size: 'sm' } } });
        expect(component.warnings).toEqual([
          `[@arn-ng/ui] provideArn: unknown config key "defaults.${key}" was ignored.`,
        ]);
        expect(field.result).toEqual({ defaults: { button: { variant: 'link' } } });
        expect(field.warnings).toEqual([
          `[@arn-ng/ui] provideArn: unknown config key "defaults.button.${key}" was ignored.`,
        ]);
        expect('polluted' in {}).toBe(false);
      });
    }
  });
});

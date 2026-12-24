import type { ArnConfig, ArnResolvedConfig, ArnRootConfig } from './config.types';

/*
 * Compile-time test: each `@ts-expect-error` line expects the expression below it to be a type
 * error. If the type loosens (the error goes away) the unused directive fails the build and the test.
 */
describe('ArnConfig type', () => {
  const accept = (config: ArnRootConfig): ArnRootConfig => config;

  it('every field is optional; a partial object is accepted', () => {
    const configs: ArnConfig[] = [
      {},
      { size: 'sm' },
      { density: 'compact', colorScheme: 'dark', direction: 'rtl', ripple: true, locale: 'tr-TR' },
      { messages: { common: { ok: 'Tamam' } } },
      { messages: { datePicker: { monthNames: ['Ocak'] } } },
      { forms: { showErrorsOn: 'dirty' } },
    ];

    expect(configs.length).toBe(6);
    expect(accept({ size: 'xl', applyToDocument: true })).toEqual({
      size: 'xl',
      applyToDocument: true,
    });
  });

  it('fields and values outside the types do not compile', () => {
    const rejected = [
      // @ts-expect-error size can only be xs | sm | md | lg | xl
      accept({ size: 'huge' }),
      // @ts-expect-error an unknown field (typo) is rejected; there is no index signature
      accept({ sise: 'sm' }),
      // @ts-expect-error density can only be comfortable | compact
      accept({ density: 'dense' }),
      // @ts-expect-error colorScheme can only be light | dark | system
      accept({ colorScheme: 'auto' }),
      // @ts-expect-error direction can only be ltr | rtl | auto
      accept({ direction: 'left' }),
      // @ts-expect-error ripple must be a boolean
      accept({ ripple: 'yes' }),
      // @ts-expect-error an unknown key inside messages is rejected
      accept({ messages: { common: { okay: 'x' } } }),
      // @ts-expect-error an unknown group inside messages is rejected
      accept({ messages: { unknownGroup: {} } }),
      // @ts-expect-error a text must be a string
      accept({ messages: { common: { ok: 1 } } }),
      // @ts-expect-error forms.showErrorsOn can only be touched | dirty
      accept({ forms: { showErrorsOn: 'blur' } }),
      // @ts-expect-error submitted was removed; Signal Forms has no submitted state on a field
      accept({ forms: { showErrorsOn: 'submitted' } }),
    ];

    expect(rejected.length).toBe(11);
  });

  it('defaults: every component and field is optional', () => {
    const configs: ArnConfig[] = [
      { defaults: {} },
      { defaults: { button: {} } },
      { defaults: { button: { size: 'xs' } } },
      { defaults: { button: { variant: 'link' }, badge: { variant: 'outline' } } },
      { defaults: { button: { severity: 'info' }, badge: { severity: 'info', variant: 'soft' } } },
      { defaults: { input: { size: 'xl', variant: 'filled' } } },
    ];

    expect(configs.length).toBe(6);
  });

  it('defaults: components, fields and values outside the types do not compile', () => {
    const rejected = [
      // @ts-expect-error there is no default for an unknown component
      accept({ defaults: { card: { size: 'sm' } } }),
      // @ts-expect-error input-group has no key of its own; it follows defaults.input
      accept({ defaults: { inputGroup: { size: 'sm' } } }),
      // @ts-expect-error badge has no size
      accept({ defaults: { badge: { size: 'sm' } } }),
      // @ts-expect-error state inputs have no defaults
      accept({ defaults: { button: { disabled: true } } }),
      // @ts-expect-error round is not a default (decisions 2026-12 "Bileşen varsayılanları")
      accept({ defaults: { button: { round: true } } }),
      // @ts-expect-error a size can only be xs | sm | md | lg | xl
      accept({ defaults: { button: { size: 'huge' } } }),
      // @ts-expect-error ghost is a button variant, not a badge variant
      accept({ defaults: { badge: { variant: 'ghost' } } }),
      // @ts-expect-error soft is a badge variant, not a button variant
      accept({ defaults: { button: { variant: 'soft' } } }),
      // @ts-expect-error filled is the input variant; solid is painted with a severity
      accept({ defaults: { input: { variant: 'solid' } } }),
      // @ts-expect-error a severity is not a variant (decisions 2026-12 "Severity ve variant")
      accept({ defaults: { button: { variant: 'destructive' } } }),
      // @ts-expect-error a variant is not a severity
      accept({ defaults: { badge: { severity: 'outline' } } }),
    ];

    expect(rejected.length).toBe(11);
  });

  it('the resolved defaults have every value', () => {
    const resolved: ArnResolvedConfig['defaults'] = {
      button: { size: 'md', severity: 'primary', variant: 'solid' },
      badge: { severity: 'primary', variant: 'solid' },
      input: { size: 'md', variant: 'outline' },
    };
    // @ts-expect-error a resolved default cannot be missing
    const missing: ArnResolvedConfig['defaults'] = { button: { size: 'md' }, badge: {}, input: {} };

    expect([resolved, missing].length).toBe(2);
  });

  it('the resolved direction is never auto', () => {
    const resolved: ArnResolvedConfig['direction'][] = [
      'ltr',
      'rtl',
      // @ts-expect-error auto is an input value only; the resolved direction is ltr | rtl
      'auto',
    ];

    expect(resolved.length).toBe(3);
  });
});

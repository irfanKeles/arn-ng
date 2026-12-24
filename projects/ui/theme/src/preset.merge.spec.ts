import { defineArnPreset } from './preset.merge';
import type { ArnPreset } from './preset.types';

describe('defineArnPreset', () => {
  it('returns an empty preset with no parts', () => {
    expect(defineArnPreset()).toEqual({});
  });

  it('merges deeply; the part on the right wins', () => {
    const preset = defineArnPreset(
      {
        semantic: { primary: 'red', radius: '1rem' },
        components: { button: { primary: { bg: 'a', fg: 'b' } } },
      },
      { semantic: { primary: 'blue' }, components: { button: { primary: { bg: 'c' } } } },
    );

    expect(preset).toEqual({
      semantic: { primary: 'blue', radius: '1rem' },
      components: { button: { primary: { bg: 'c', fg: 'b' } } },
    });
  });

  it('never splits a { light, dark } pair', () => {
    expect(
      defineArnPreset(
        { semantic: { primary: { light: 'a', dark: 'b' } } },
        { semantic: { primary: 'c' } },
      ),
    ).toEqual({ semantic: { primary: 'c' } });
    expect(
      defineArnPreset(
        { semantic: { primary: 'c' } },
        { semantic: { primary: { light: 'a', dark: 'b' } } },
      ),
    ).toEqual({ semantic: { primary: { light: 'a', dark: 'b' } } });
    expect(
      defineArnPreset(
        { semantic: { primary: { light: 'a', dark: 'b' } } },
        { semantic: { primary: { light: 'x', dark: 'y' } } },
      ),
    ).toEqual({ semantic: { primary: { light: 'x', dark: 'y' } } });
  });

  it('merges a light / dark subtree of extend that is not a color pair', () => {
    expect(
      defineArnPreset(
        { extend: { light: { bg: 'x' }, dark: { bg: 'y' } } },
        { extend: { light: { fg: 'z' } } },
      ),
    ).toEqual({ extend: { light: { bg: 'x', fg: 'z' }, dark: { bg: 'y' } } });
    expect(
      defineArnPreset(
        { extend: { tone: { light: 'a', dark: 2 } } },
        { extend: { tone: { dark: 3 } } },
      ),
    ).toEqual({ extend: { tone: { light: 'a', dark: 3 } } });
  });

  it('skips undefined and does not change the parts', () => {
    const first: ArnPreset = { semantic: { primary: 'red' }, extend: { a: { b: 'x' } } };
    const second: ArnPreset = {
      semantic: { primary: undefined, ring: 'blue' },
      extend: { a: { c: 'y' } },
    };
    const snapshot = JSON.stringify([first, second]);
    const preset = defineArnPreset(first, second);

    expect(preset).toEqual({
      semantic: { primary: 'red', ring: 'blue' },
      extend: { a: { b: 'x', c: 'y' } },
    });
    expect(JSON.stringify([first, second])).toBe(snapshot);
    expect(preset.extend?.['a']).not.toBe(first.extend?.['a']);
  });

  it('ignores __proto__ and constructor keys', () => {
    const hostile = JSON.parse(
      '{"extend":{"__proto__":{"polluted":"yes"},"constructor":"x","ok":"y"}}',
    ) as ArnPreset;
    const preset = defineArnPreset(hostile);

    expect(preset).toEqual({ extend: { ok: 'y' } });
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });
});

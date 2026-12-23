import { defineArnPreset } from './preset.merge';
import type { ArnPreset } from './preset.types';

/*
 * Compile-time test: each `@ts-expect-error` line expects the expression below it to be a type
 * error. If the type loosens (the error goes away) the unused directive fails the build and the test.
 */
describe('ArnPreset type', () => {
  const accept = (preset: ArnPreset): ArnPreset => preset;

  it('every field is optional; colors take a string or { light, dark }', () => {
    const presets: ArnPreset[] = [
      {},
      { semantic: { primary: 'oklch(55% 0.2 260deg)', radius: '0.5rem' } },
      { semantic: { primary: { light: 'oklch(40% 0.2 260deg)', dark: 'oklch(80% 0.1 260deg)' } } },
      { control: { height: { md: '2.5rem' } } },
      {
        components: { button: { radius: '9999px', default: { bg: '{primary}', bgActive: 'red' } } },
      },
      {
        components: { badge: { outline: { bgHover: '{muted}' } }, field: { labelFontWeight: 600 } },
      },
      { zIndex: { overlay: 1200 } },
      { extend: { brand: { accent: { light: 'red', dark: 'pink' }, size: 4 } } },
    ];

    expect(defineArnPreset(...presets)).toBeTruthy();
  });

  it('keys and values outside the types do not compile', () => {
    const rejected = [
      // @ts-expect-error a typo in a semantic name
      accept({ semantic: { primery: 'red' } }),
      // @ts-expect-error an unknown button variant
      accept({ components: { button: { primary: { bg: 'red' } } } }),
      // @ts-expect-error a button color without a variant (the general tokens are not in the preset)
      accept({ components: { button: { bg: 'red' } } }),
      // @ts-expect-error badge has no active state, without a variant
      accept({ components: { badge: { bgActive: 'red' } } }),
      // @ts-expect-error badge has no active state, under a variant
      accept({ components: { badge: { default: { bgActive: 'red' } } } }),
      // @ts-expect-error the ring color has no variant step; it is semantic.ring
      accept({ components: { button: { default: { ringColor: 'red' } } } }),
      // @ts-expect-error a size token that would equalize every size is not in the preset
      accept({ components: { input: { fontSize: '1rem' } } }),
      // @ts-expect-error zIndex takes a number
      accept({ zIndex: { overlay: '1200' } }),
      // @ts-expect-error an unknown size
      accept({ control: { height: { xxl: '4rem' } } }),
      // @ts-expect-error radius is a length, not a color pair
      accept({ semantic: { radius: { light: '1px', dark: '2px' } } }),
    ];

    expect(rejected.length).toBe(10);
  });
});

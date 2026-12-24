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
        components: {
          button: {
            radius: '9999px',
            primary: { color: 'red', bg: '{primary}', bgActive: 'red' },
            ghost: { bgHover: 'red' },
          },
        },
      },
      {
        components: {
          badge: { outline: { bgHover: '{muted}' }, soft: { borderColor: 'transparent' } },
          field: { labelFontWeight: 600 },
          input: { bg: 'red', filled: { bg: { light: 'red', dark: 'pink' } } },
        },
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
      // @ts-expect-error an old variant name: it is the primary severity
      accept({ components: { button: { default: { bg: 'red' } } } }),
      // @ts-expect-error a button color without a severity (the general tokens are not in the preset)
      accept({ components: { button: { color: 'red' } } }),
      // @ts-expect-error solid and link have no tokens of their own
      accept({ components: { button: { link: { bg: 'red' } } } }),
      // @ts-expect-error one text color for every severity would undo the severities
      accept({ components: { button: { outline: { fg: 'red' } } } }),
      // @ts-expect-error a soft badge takes only a border color
      accept({ components: { badge: { soft: { bg: 'red' } } } }),
      // @ts-expect-error badge has no active state
      accept({ components: { badge: { primary: { bgActive: 'red' } } } }),
      // @ts-expect-error the ring color is semantic.ring
      accept({ components: { button: { primary: { ringColor: 'red' } } } }),
      // @ts-expect-error a size token that would equalize every size is not in the preset
      accept({ components: { input: { fontSize: '1rem' } } }),
      // @ts-expect-error filled has a fill only; the border and the text are the input's
      accept({ components: { input: { filled: { borderColor: 'red' } } } }),
      // @ts-expect-error the group reads the filled token of the input
      accept({ components: { inputGroup: { filled: { bg: 'red' } } } }),
      // @ts-expect-error zIndex takes a number
      accept({ zIndex: { overlay: '1200' } }),
      // @ts-expect-error an unknown size
      accept({ control: { height: { xxl: '4rem' } } }),
      // @ts-expect-error radius is a length, not a color pair
      accept({ semantic: { radius: { light: '1px', dark: '2px' } } }),
    ];

    expect(rejected.length).toBe(14);
  });
});

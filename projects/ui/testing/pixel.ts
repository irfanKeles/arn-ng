// Used in tests only; not exported from any entry point. Compares colors as painted 8-bit pixels:
// engines serialize a computed color-mix() differently, and a last-digit difference in the text
// does not change what is painted.

export type Pixel = readonly [red: number, green: number, blue: number, alpha: number];

let context: CanvasRenderingContext2D | null = null;

function canvas(): CanvasRenderingContext2D {
  if (!context) {
    // eslint-disable-next-line no-restricted-globals -- test environment, not library code
    const element = document.createElement('canvas');

    element.width = 1;
    element.height = 1;
    context = element.getContext('2d', { willReadFrequently: true });
  }

  if (!context) {
    throw new Error('Expected a 2D canvas context');
  }

  return context;
}

/**
 * The 8-bit sRGB pixel a color paints over an opaque backdrop: the backdrop is painted first, so a
 * translucent color (a 90% mix with transparent) is compared as it shows on the page.
 */
export function paintedPixel(color: string, backdrop: string): Pixel {
  const ctx = canvas();

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);

  const [red = 0, green = 0, blue = 0, alpha = 0] = ctx.getImageData(0, 0, 1, 1).data;

  return [red, green, blue, alpha];
}

/**
 * The computed value of a CSS color expression, resolved on a probe element inside `parent`: the
 * semantic tokens and light-dark() resolve as they do on a component there.
 */
export function resolveColor(expression: string, parent: Element): string {
  const probe = parent.ownerDocument.createElement('span');

  probe.style.setProperty('color', expression);
  parent.appendChild(probe);

  const resolved = getComputedStyle(probe).color;

  probe.remove();

  if (probe.style.getPropertyValue('color') === '') {
    throw new Error(`Not a valid color expression: ${expression}`);
  }

  return resolved;
}

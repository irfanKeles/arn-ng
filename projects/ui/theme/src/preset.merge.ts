import type { ArnPreset } from './preset.types';

/** Keys that would reach the prototype instead of an own property. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export type PlainObject = Readonly<Record<string, unknown>>;

export function isPlainObject(value: unknown): value is PlainObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const proto: unknown = Object.getPrototypeOf(value);

  return proto === Object.prototype || proto === null;
}

/**
 * A color pair: exactly the keys `light` and `dark`, both strings. Any other object (a subtree of
 * `extend` with a `light` branch, `{ light: 'a', dark: 2 }`) is a plain subtree.
 */
export function isColorPair(value: unknown): value is { light: string; dark: string } {
  if (!isPlainObject(value)) {
    return false;
  }

  const keys = Object.keys(value);

  return (
    keys.length === 2 &&
    keys.includes('light') &&
    keys.includes('dark') &&
    typeof value['light'] === 'string' &&
    typeof value['dark'] === 'string'
  );
}

/** A subtree that merges key by key: a plain object that is not a color pair. */
function isTree(value: unknown): value is PlainObject {
  return isPlainObject(value) && !isColorPair(value);
}

function copy(value: unknown): unknown {
  return isTree(value) ? merge({}, value) : isColorPair(value) ? { ...value } : value;
}

function merge(target: Record<string, unknown>, source: PlainObject): Record<string, unknown> {
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined || UNSAFE_KEYS.has(key)) {
      continue;
    }

    const current = target[key];

    target[key] = isTree(current) && isTree(value) ? merge({ ...current }, value) : copy(value);
  }

  return target;
}

/**
 * Merges the parts of a preset into one, left to right: a later part wins. Objects merge key by
 * key; a color pair (`{ light, dark }`) is never split, it replaces the value as a whole.
 * `undefined` leaves the earlier value; the parts are not changed.
 *
 * ```ts
 * export const preset = defineArnPreset(brand, { semantic: { radius: '0.5rem' } });
 * ```
 */
export function defineArnPreset(...parts: readonly ArnPreset[]): ArnPreset {
  const result: Record<string, unknown> = {};

  for (const part of parts) {
    if (isPlainObject(part)) {
      merge(result, part);
    }
  }

  return result;
}

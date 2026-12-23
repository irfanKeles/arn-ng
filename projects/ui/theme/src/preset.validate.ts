/*
 * Value and name checks of the preset. The CSS of a preset goes into a <style> element as text, so
 * a value must not be able to end the declaration, the rule or the element, or swallow the
 * declarations after it (decisions 2026-12, "TypeScript tema preset").
 */

/** Characters and sequences no value may contain. */
const FORBIDDEN: readonly (readonly [text: string, label: string])[] = [
  [';', '";"'],
  ['{', '"{"'],
  ['}', '"}"'],
  ['<', '"<"'],
  ['>', '">"'],
  ['!', '"!"'],
  ['\\', 'a backslash'],
  ['/*', '"/*"'],
];

const CLOSING: Readonly<Record<string, string>> = { ')': '(', ']': '[' };

/**
 * Why a value cannot be written, or null if it can. Quotes must be closed and ( [ balanced;
 * brackets inside quotes do not count ('a(b', serif is fine).
 */
export function invalidReason(value: string): string | null {
  if (value.trim() === '') {
    return 'the value is empty';
  }

  for (const [text, label] of FORBIDDEN) {
    if (value.includes(text)) {
      return `the value contains ${label}`;
    }
  }

  if (/[\n\r\f]/.test(value)) {
    return 'the value contains a line break';
  }

  const open: string[] = [];
  let quote: string | null = null;

  for (const char of value) {
    if (quote) {
      if (char === quote) {
        quote = null;
      }
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '(' || char === '[') {
      open.push(char);
    } else if (char in CLOSING) {
      if (open.pop() !== CLOSING[char]) {
        return 'the value has unbalanced brackets';
      }
    }
  }

  if (quote) {
    return 'the value has an unclosed quote';
  }

  if (open.length > 0) {
    return 'the value has unbalanced brackets';
  }

  return null;
}

/** A name segment of `extend`: a letter, then letters, digits and inner hyphens. */
export function isValidSegment(name: string): boolean {
  return /^[A-Za-z][A-Za-z0-9-]*$/.test(name) && !name.endsWith('-');
}

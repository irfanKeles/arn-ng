// Used in specs only; not exported from the entry point.
import { presetToCss } from './preset.css';
import type { ArnPreset } from './preset.types';

export interface PresetRun {
  readonly css: string;
  readonly warnings: readonly string[];
  /** The written tokens, by name. */
  readonly tokens: ReadonlyMap<string, string>;
}

/** Runs presetToCss with the warnings collected instead of printed. */
export function runPreset(preset: ArnPreset): PresetRun {
  const warnings: string[] = [];
  const css = presetToCss(preset, (message) => warnings.push(message));
  const tokens = new Map(
    Array.from(css.matchAll(/^ {4}(--[A-Za-z0-9-]+): (.*);$/gm), (match) => [
      match[1] ?? '',
      match[2] ?? '',
    ]),
  );

  return { css, warnings, tokens };
}

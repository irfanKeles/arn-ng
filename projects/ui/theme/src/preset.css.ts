import { ɵdevWarn as devWarn } from '@arn-ng/ui/core';
import { isColorPair, isPlainObject, type PlainObject } from './preset.merge';
import {
  CONTROL_PROPS,
  FLAT_COMPONENTS,
  kebab,
  LIBRARY_DERIVED,
  LOOK_COMPONENTS,
  type PresetKind,
  SEMANTIC_COLORS,
  SEMANTIC_SCALE,
  SIZES,
  Z_INDEX,
} from './preset.tokens';
import type { ArnPreset } from './preset.types';
import { invalidReason, isValidSegment } from './preset.validate';

/** What a preset key takes: a kind of theme.css, an integer (zIndex) or an extend leaf. */
type EntryKind = PresetKind | 'integer' | 'extend';

interface Entry {
  /** The custom property: --arn-primary, --app-brand-accent. */
  readonly name: string;
  /** Where it is in the preset, for the warnings: semantic.primary. */
  readonly path: string;
  readonly raw: unknown;
  readonly kind: EntryKind;
}

const PREFIX = 'provideArnTheme';

const SEMANTIC_KEYS = new Set([...Object.keys(SEMANTIC_COLORS), ...Object.keys(SEMANTIC_SCALE)]);

const has = (object: object, key: string): boolean => Object.hasOwn(object, key);

/** Walks the preset and lists every token it sets; unknown keys and wrong shapes are warned. */
function collect(preset: ArnPreset, warn: (message: string) => void): Map<string, Entry> {
  const entries = new Map<string, Entry>();
  const add = (name: string, path: string, raw: unknown, kind: EntryKind): void => {
    if (raw === undefined) {
      return;
    }

    const earlier = entries.get(name);

    if (earlier) {
      warn(`${PREFIX}: ${name} is set twice (${earlier.path}, ${path}); the later one wins.`);
      entries.delete(name);
    }

    entries.set(name, { name, path, raw, kind });
  };

  /** The object at `path`, or null (warned) when it is set but not an object. */
  const branch = (value: unknown, path: string): PlainObject | null => {
    if (value === undefined) {
      return null;
    }

    if (!isPlainObject(value)) {
      warn(`${PREFIX}: ${path} must be an object; it is ignored.`);

      return null;
    }

    return value;
  };

  const unknown = (path: string): void => {
    warn(`${PREFIX}: unknown key ${path} is ignored.`);
  };

  const root = branch(preset, 'the preset') ?? {};

  for (const key of Object.keys(root)) {
    if (!['semantic', 'control', 'components', 'zIndex', 'extend'].includes(key)) {
      unknown(key);
    }
  }

  const semantic = branch(root['semantic'], 'semantic');

  for (const [key, raw] of Object.entries(semantic ?? {})) {
    const kind = has(SEMANTIC_COLORS, key) ? 'color' : has(SEMANTIC_SCALE, key) ? 'value' : null;

    if (kind) {
      add(`--arn-${kebab(key)}`, `semantic.${key}`, raw, kind);
    } else {
      unknown(`semantic.${key}`);
    }
  }

  const control = branch(root['control'], 'control');

  for (const [property, perSize] of Object.entries(control ?? {})) {
    if (!has(CONTROL_PROPS, property)) {
      unknown(`control.${property}`);
      continue;
    }

    for (const [size, raw] of Object.entries(branch(perSize, `control.${property}`) ?? {})) {
      if ((SIZES as readonly string[]).includes(size)) {
        add(
          `--arn-control-${kebab(property)}-${size}`,
          `control.${property}.${size}`,
          raw,
          'value',
        );
      } else {
        unknown(`control.${property}.${size}`);
      }
    }
  }

  const components = branch(root['components'], 'components');

  for (const [component, tokens] of Object.entries(components ?? {})) {
    const path = `components.${component}`;
    const values = branch(tokens, path);

    if (has(LOOK_COMPONENTS, component)) {
      const { name, groups } = LOOK_COMPONENTS[component as keyof typeof LOOK_COMPONENTS];

      for (const [key, raw] of Object.entries(values ?? {})) {
        if (key === 'radius') {
          add(`--arn-${name}-radius`, `${path}.radius`, raw, 'value');
        } else if (has(groups, key)) {
          const props = groups[key as keyof typeof groups];

          for (const [property, color] of Object.entries(branch(raw, `${path}.${key}`) ?? {})) {
            if (has(props, property)) {
              add(
                `--arn-${name}-${key}-${kebab(property)}`,
                `${path}.${key}.${property}`,
                color,
                'color',
              );
            } else {
              unknown(`${path}.${key}.${property}`);
            }
          }
        } else {
          unknown(`${path}.${key}`);
        }
      }
    } else if (has(FLAT_COMPONENTS, component)) {
      const { name, props } = FLAT_COMPONENTS[component as keyof typeof FLAT_COMPONENTS];

      for (const [key, raw] of Object.entries(values ?? {})) {
        if (has(props, key)) {
          add(
            `--arn-${name}-${kebab(key)}`,
            `${path}.${key}`,
            raw,
            (props as Record<string, PresetKind>)[key] ?? 'value',
          );
        } else {
          unknown(`${path}.${key}`);
        }
      }
    } else {
      unknown(path);
    }
  }

  const zIndex = branch(root['zIndex'], 'zIndex');

  for (const [key, raw] of Object.entries(zIndex ?? {})) {
    if (has(Z_INDEX, key)) {
      add(`--arn-z-${kebab(key)}`, `zIndex.${key}`, raw, 'integer');
    } else {
      unknown(`zIndex.${key}`);
    }
  }

  const extend = branch(root['extend'], 'extend');
  const walk = (tree: PlainObject, segments: readonly string[]): void => {
    for (const [key, raw] of Object.entries(tree)) {
      const path = ['extend', ...segments, key].join('.');

      if (!isValidSegment(key)) {
        warn(
          `${PREFIX}: ${path} is not a valid name (a letter, then letters, digits, hyphens); it is ignored.`,
        );
        continue;
      }

      if (segments.length === 0 && SEMANTIC_KEYS.has(key)) {
        warn(
          `${PREFIX}: extend.${key} has the name of a semantic token; '{${key}}' refers to --arn-${kebab(key)}, not to --app-${kebab(key)}.`,
        );
      }

      if (isPlainObject(raw) && !isColorPair(raw)) {
        walk(raw, [...segments, key]);
      } else {
        add(`--app-${[...segments, key].map(kebab).join('-')}`, path, raw, 'extend');
      }
    }
  };

  if (extend) {
    walk(extend, []);
  }

  return entries;
}

/** The parts of a raw value to resolve one by one: one string, or the two halves of a pair. */
function parts(entry: Entry): readonly string[] | string {
  const { raw, kind } = entry;

  if (typeof raw === 'number') {
    if (kind === 'integer') {
      return Number.isInteger(raw) ? [String(raw)] : 'the value must be an integer';
    }

    return (kind === 'weight' || kind === 'extend') && Number.isFinite(raw)
      ? [String(raw)]
      : 'the value must be a string';
  }

  if (kind === 'integer') {
    return 'the value must be an integer';
  }

  if (typeof raw === 'string') {
    return [raw];
  }

  if ((kind === 'color' || kind === 'extend') && isColorPair(raw)) {
    return [raw.light, raw.dark];
  }

  return kind === 'color' || kind === 'extend'
    ? 'the value must be a string or { light, dark }'
    : 'the value must be a string';
}

/** Replaces each '{name}' with its var(); semantic names first, then the leaves of extend. */
function resolve(value: string, names: ReadonlySet<string>): string | { error: string } {
  const state: { error: string | null } = { error: null };
  const resolved = value.replace(/\{([^{}]*)\}/g, (match, reference: string) => {
    const ref = reference.trim();

    if (SEMANTIC_KEYS.has(ref)) {
      return `var(--arn-${kebab(ref)})`;
    }

    const segments = ref.split('.');
    const name = `--app-${segments.map(kebab).join('-')}`;

    if (segments.every(isValidSegment) && names.has(name)) {
      return `var(${name})`;
    }

    state.error ??= `it refers to ${match}, which is neither a semantic token nor a leaf of extend`;

    return match;
  });

  return state.error === null ? resolved : { error: state.error };
}

/** The custom properties a value reads with var(), fallbacks included; VAR() is var() too. */
function references(value: string): string[] {
  return Array.from(value.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)/gi), (match) => match[1] ?? '');
}

/** Strongly connected components (Tarjan): each member of one with a cycle is in a loop. */
function loops(edges: ReadonlyMap<string, readonly string[]>): string[][] {
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const found: string[][] = [];
  let counter = 0;

  const visit = (node: string): void => {
    index.set(node, counter);
    low.set(node, counter);
    counter++;
    stack.push(node);
    onStack.add(node);

    for (const next of edges.get(node) ?? []) {
      if (!edges.has(next)) {
        continue;
      }

      if (!index.has(next)) {
        visit(next);
        low.set(node, Math.min(low.get(node) ?? 0, low.get(next) ?? 0));
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node) ?? 0, index.get(next) ?? 0));
      }
    }

    if (low.get(node) === index.get(node)) {
      const members: string[] = [];
      let member: string | undefined;

      do {
        member = stack.pop();

        if (member !== undefined) {
          onStack.delete(member);
          members.push(member);
        }
      } while (member !== undefined && member !== node);

      if (members.length > 1 || (edges.get(node) ?? []).includes(node)) {
        found.push(members.reverse());
      }
    }
  };

  for (const node of edges.keys()) {
    if (!index.has(node)) {
      visit(node);
    }
  }

  return found;
}

/** One loop through `start` inside `members`, for the warning: a → b → a. */
function chain(
  start: string,
  members: ReadonlySet<string>,
  edges: ReadonlyMap<string, readonly string[]>,
): string[] {
  const parent = new Map<string, string>();
  const queue = [start];

  while (queue.length > 0) {
    const node = queue.shift() ?? start;

    for (const next of edges.get(node) ?? []) {
      if (next === start) {
        const path = [start];

        for (
          let at: string | undefined = node;
          at !== undefined && at !== start;
          at = parent.get(at)
        ) {
          path.splice(1, 0, at);
        }

        return [...path, start];
      }

      if (members.has(next) && !parent.has(next)) {
        parent.set(next, node);
        queue.push(next);
      }
    }
  }

  return [start, start];
}

/**
 * The CSS of a preset: one `@layer arn.preset { :root { … } }` block. A value that cannot be
 * written drops its own token only (warned in development); so does a loop of references, and a
 * token that refers to a dropped `--app-*` token. A reference to a dropped `--arn-*` token stays:
 * the library value is there.
 */
export function presetToCss(preset: ArnPreset, warn: (message: string) => void = devWarn): string {
  const entries = collect(preset, warn);
  const extendNames = new Set([...entries.keys()].filter((name) => name.startsWith('--app-')));
  const values = new Map<string, string>();
  const dropped = new Set<string>();

  const drop = (name: string, reason: string): void => {
    dropped.add(name);
    values.delete(name);
    warn(`${PREFIX}: ${name} (${entries.get(name)?.path ?? name}) is not written: ${reason}.`);
  };

  for (const entry of entries.values()) {
    const split = parts(entry);

    if (typeof split === 'string') {
      drop(entry.name, split);
      continue;
    }

    const resolved: string[] = [];
    let reason: string | null = null;

    for (const part of split) {
      const result = resolve(part, extendNames);
      const problem = typeof result === 'string' ? invalidReason(result) : result.error;

      if (problem !== null) {
        reason = problem;
        break;
      }

      resolved.push(result as string);
    }

    if (reason !== null) {
      drop(entry.name, reason);
    } else {
      values.set(
        entry.name,
        resolved.length === 2 ? `light-dark(${resolved.join(', ')})` : (resolved[0] ?? ''),
      );
    }
  }

  // Edges: the tokens of this preset that a value reads, and the derived tokens of theme.css
  // (--arn-radius-lg reads --arn-radius) that the preset does not set; any other var() is free
  const edges = new Map<string, readonly string[]>();
  const library = Object.entries(LIBRARY_DERIVED).filter(([name]) => !entries.has(name));
  const nodes = new Set([...entries.keys(), ...library.map(([name]) => name)]);

  for (const [name, value] of values) {
    edges.set(
      name,
      references(value).filter((target) => nodes.has(target)),
    );
  }

  for (const [name, reads] of library) {
    edges.set(
      name,
      reads.filter((target) => nodes.has(target)),
    );
  }

  for (const members of loops(edges)) {
    // Only the tokens of the preset are dropped; a derived token of theme.css stays as it is
    const own = members.filter((member) => entries.has(member));
    const first = own[0];

    if (first === undefined) {
      continue;
    }

    const path = chain(first, new Set(members), edges).join(' → ');

    for (const member of own) {
      dropped.add(member);
      values.delete(member);
    }

    warn(
      `${PREFIX}: ${own.join(', ')} ${own.length > 1 ? 'are' : 'is'} not written: a loop of references (${path}); the library value stays.`,
    );
  }

  // A token that reads a dropped --app-* token is dropped too, transitively
  let changed = true;

  while (changed) {
    changed = false;

    for (const name of [...values.keys()]) {
      const target = (edges.get(name) ?? []).find(
        (next) => next.startsWith('--app-') && dropped.has(next),
      );

      if (target) {
        drop(name, `it refers to ${target}, which is not written`);
        changed = true;
      }
    }
  }

  const lines = [...values].map(([name, value]) => `    ${name}: ${value};`);

  return `@layer arn.preset {\n  :root {\n${lines.join('\n')}\n  }\n}\n`;
}

import type {
  ArnBadgeVariant,
  ArnButtonVariant,
  ArnInputVariant,
  ArnSeverity,
} from '../look.types';
import type { ArnComponentDefaults, ArnConfig, ArnDeepPartial, ArnSize } from './config.types';
import { devWarn } from './dev-mode';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeRecords(
  base: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const result = { ...base };

  for (const key of Object.keys(patch)) {
    const value = patch[key];

    // Keep `__proto__` in a config parsed from JSON from changing the prototype
    if (value === undefined || key === '__proto__') {
      continue;
    }

    const current = result[key];
    result[key] =
      isPlainObject(current) && isPlainObject(value) ? mergeRecords(current, value) : value;
  }

  return result;
}

/**
 * Deep-merges `patch` onto `base`. Plain objects merge recursively; arrays and primitives
 * overwrite; `undefined` is skipped. The inputs are not mutated.
 */
export function deepMerge<T extends object>(base: T, patch: ArnDeepPartial<T> | undefined): T {
  if (patch === undefined) {
    return base;
  }

  return mergeRecords(base as Record<string, unknown>, patch as Record<string, unknown>) as T;
}

type Validator = (value: unknown) => boolean;

const oneOf =
  (allowed: readonly unknown[]): Validator =>
  (value: unknown): boolean =>
    allowed.includes(value);

/** Every member of a union as a key: adding a member to the type without adding it here fails. */
const members = <T extends string>(record: Record<T, true>): Validator =>
  oneOf(Object.keys(record));

const formErrorTrigger = oneOf(['touched', 'dirty']);

const size = members<ArnSize>({ xs: true, sm: true, md: true, lg: true, xl: true });

const severity = members<ArnSeverity>({
  primary: true,
  secondary: true,
  success: true,
  info: true,
  warning: true,
  destructive: true,
});

// Thanks to `satisfies`, adding a component or a field to ArnComponentDefaults without adding it
// here fails the build.
const defaultValidators = {
  button: {
    size,
    severity,
    variant: members<ArnButtonVariant>({ solid: true, outline: true, ghost: true, link: true }),
  },
  badge: {
    severity,
    variant: members<ArnBadgeVariant>({ solid: true, soft: true, outline: true }),
  },
  input: { size, variant: members<ArnInputVariant>({ outline: true, filled: true }) },
} satisfies {
  [C in keyof ArnComponentDefaults]-?: Record<
    keyof NonNullable<ArnComponentDefaults[C]>,
    Validator
  >;
};

/** An own key of `table` only: `constructor`, `toString` or `__proto__` never match. */
function lookup<V>(table: Record<string, V>, key: string): V | undefined {
  return Object.hasOwn(table, key) ? table[key] : undefined;
}

// Thanks to `satisfies`, adding a field to ArnConfig without adding it here fails the build.
const validators = {
  size,
  density: oneOf(['comfortable', 'compact']),
  colorScheme: oneOf(['light', 'dark', 'system']),
  direction: oneOf(['ltr', 'rtl', 'auto']),
  ripple: (value) => typeof value === 'boolean',
  locale: (value) => typeof value === 'string',
  messages: isPlainObject,
  forms: (value) =>
    isPlainObject(value) &&
    (value['showErrorsOn'] === undefined || formErrorTrigger(value['showErrorsOn'])),
  // Only the shape here; the leaves are checked one by one in sanitizeDefaults
  defaults: isPlainObject,
} satisfies Record<keyof ArnConfig, Validator>;

function validatorOf(key: string): Validator | undefined {
  return lookup<Validator>(validators, key);
}

/**
 * Keeps the valid leaves of `defaults` and drops the rest one by one, each with a warning: an
 * unknown component or field, a component that is not an object, an invalid value. Valid siblings
 * of a dropped leaf stay.
 */
function sanitizeDefaults(defaults: Record<string, unknown>, source: string): ArnComponentDefaults {
  const result: Record<string, Record<string, unknown>> = {};

  for (const component of Object.keys(defaults)) {
    const fields = defaults[component];
    const path = `defaults.${component}`;
    const table = lookup<Record<string, Validator>>(defaultValidators, component);

    if (fields === undefined) {
      continue;
    }

    if (!table) {
      devWarn(`${source}: unknown config key "${path}" was ignored.`);
      continue;
    }

    if (!isPlainObject(fields)) {
      devWarn(`${source}: invalid value ${JSON.stringify(fields)} for "${path}" was ignored.`);
      continue;
    }

    const kept: Record<string, unknown> = {};

    for (const field of Object.keys(fields)) {
      const value = fields[field];
      const validate = lookup(table, field);

      if (value === undefined) {
        continue;
      }

      if (!validate) {
        devWarn(`${source}: unknown config key "${path}.${field}" was ignored.`);
      } else if (!validate(value)) {
        devWarn(
          `${source}: invalid value ${JSON.stringify(value)} for "${path}.${field}" was ignored.`,
        );
      } else {
        kept[field] = value;
      }
    }

    result[component] = kept;
  }

  return result;
}

/**
 * Drops unknown fields and invalid values that bypassed the type system (JS, JSON, `as`); in
 * development mode it warns for each one. A dropped field resolves from the next lower level.
 */
export function sanitizeConfig(config: ArnConfig, source: string): ArnConfig {
  const input: Record<string, unknown> = { ...config };
  const result: Record<string, unknown> = {};

  for (const key of Object.keys(input)) {
    const value = input[key];
    const validate = validatorOf(key);

    if (value === undefined) {
      continue;
    }

    if (!validate) {
      devWarn(`${source}: unknown config key "${key}" was ignored.`);
    } else if (!validate(value)) {
      devWarn(`${source}: invalid value ${JSON.stringify(value)} for "${key}" was ignored.`);
    } else if (key === 'defaults') {
      result[key] = sanitizeDefaults(value as Record<string, unknown>, source);
    } else {
      result[key] = value;
    }
  }

  return result;
}

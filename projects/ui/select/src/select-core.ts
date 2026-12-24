/*
 * How the options are read. Nothing here knows whether one or several of them can be selected.
 */
import type { OptionText } from './select.types';

/** The name of a field or a function; the types of the inputs have checked it against the option. */
export type Accessor = string | ((option: never) => unknown) | undefined;

/** One option as the panel and the keyboard see it. */
export interface SelectItem {
  /** The option, as it is in `options`. */
  readonly option: unknown;
  readonly value: unknown;
  readonly label: string;
  readonly disabled: boolean;
  /** Its place in the panel, over every group. */
  readonly index: number;
}

export interface SelectGroup {
  /** `null`: the options without a group. */
  readonly label: string | null;
  readonly items: readonly SelectItem[];
}

export interface OptionReaders {
  readonly label: Accessor;
  readonly value: Accessor;
  readonly disabled: Accessor;
  readonly group: Accessor;
}

/** Whether two values are the same; `compareWith` as given: a field, a function or nothing. */
export type Comparator = (a: unknown, b: unknown) => boolean;

/** What `accessor` gives for the option; the option itself without one. */
export function read(option: unknown, accessor: Accessor): unknown {
  if (accessor === undefined) {
    return option;
  }

  return typeof accessor === 'function'
    ? accessor(option as never)
    : (option as Readonly<Record<string, unknown>> | null | undefined)?.[accessor];
}

/** `null` and `undefined` are an empty text. */
export function toText(value: unknown): string {
  return String((value as OptionText) ?? '');
}

export function comparator(
  compareWith: string | ((a: never, b: never) => boolean) | undefined,
): Comparator {
  if (compareWith === undefined) {
    return Object.is;
  }

  return typeof compareWith === 'function'
    ? (a, b) => compareWith(a as never, b as never)
    : (a, b) => Object.is(read(a, compareWith), read(b, compareWith));
}

/**
 * The options by group, each group where its first option is: the options of one group need not be
 * next to each other. The index follows the order in which they are shown.
 */
export function groupOptions(
  options: readonly unknown[],
  readers: OptionReaders,
): readonly SelectGroup[] {
  const groups = new Map<string | null, unknown[]>();

  for (const option of options) {
    const label = readers.group === undefined ? null : toText(read(option, readers.group)) || null;
    const members = groups.get(label);

    if (members) {
      members.push(option);
    } else {
      groups.set(label, [option]);
    }
  }

  let index = 0;

  return Array.from(groups, ([label, members]) => ({
    label,
    items: members.map((option) => ({
      option,
      value: read(option, readers.value),
      label: toText(read(option, readers.label)),
      disabled: readers.disabled !== undefined && read(option, readers.disabled) === true,
      index: index++,
    })),
  }));
}

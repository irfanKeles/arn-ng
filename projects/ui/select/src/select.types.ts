/** `true` when `X` is `any`: what the template type checker infers for an input that is not given. */
export type IsAny<X> = 0 extends 1 & X ? true : false;

/** What a label or a group name can be; `null` and `undefined` are an empty text. */
export type OptionText = string | number | null | undefined;

/** The names of the fields of an option `T` whose value is an `R`. */
export type ArnOptionField<T, R> = {
  [P in keyof T & string]: T[P] extends R ? P : never;
}[keyof T & string];

/** How the select reads something from an option: the name of a field, or a function. */
export type ArnOptionAccessor<T, R> = ArnOptionField<T, R> | ((option: T) => R);

/**
 * The value of an `ArnSelect` without its `null`: the type of the `optionValue` field (`K`), what
 * the `optionValue` function returns (`R`), or the option itself (`T`) when it is not given.
 */
export type ArnSelectValue<T, K, R> = [R] extends [never]
  ? KeyValue<T, K>
  : IsAny<R> extends true
    ? KeyValue<T, K>
    : NoInfer<R>;

type KeyValue<T, K> = IsAny<K> extends true ? T : [K] extends [never] ? T : T[K & keyof T];

/** The context of an `ng-template[arnSelectOption]`. */
export interface ArnSelectOptionContext<T> {
  /** The option, as it is in `options`. */
  readonly $implicit: T;
  readonly selected: boolean;
  readonly disabled: boolean;
}

/** The context of an `ng-template[arnSelectValue]`. */
export interface ArnSelectValueContext<T> {
  /** The selected option, as it is in `options`. */
  readonly $implicit: T;
}

import { Directive, inject, input, TemplateRef } from '@angular/core';
import type { ArnSelectOptionContext, ArnSelectValueContext, IsAny } from './select.types';

/** A template without the type hint has no `any` in it: it has to narrow `unknown`. */
type Hinted<T> = IsAny<T> extends true ? unknown : T;

/**
 * What an option shows in the panel. Bind the options to it for the type of `let-option` (the
 * binding is only a type hint, nothing reads it).
 *
 * @example
 * <arn-select [options]="cities" optionLabel="name">
 *   <ng-template [arnSelectOption]="cities" let-city let-selected="selected">
 *     {{ city.name }} <small>{{ city.region }}</small>
 *   </ng-template>
 * </arn-select>
 */
@Directive({ selector: 'ng-template[arnSelectOption]' })
export class ArnSelectOptionTemplate<T> {
  /** The options, only for the type of the template's variables. */
  readonly options = input<readonly T[] | null | undefined | ''>(undefined, {
    alias: 'arnSelectOption',
  });

  readonly template = inject<TemplateRef<ArnSelectOptionContext<unknown>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: ArnSelectOptionTemplate<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- named by the type predicate
    context: unknown,
  ): context is ArnSelectOptionContext<Hinted<T>> {
    return true;
  }
}

/**
 * What the closed select shows for the selected option. Bind the options to it for the type of
 * `let-option`.
 *
 * @example
 * <ng-template [arnSelectValue]="cities" let-city>{{ city.name }} ({{ city.code }})</ng-template>
 */
@Directive({ selector: 'ng-template[arnSelectValue]' })
export class ArnSelectValueTemplate<T> {
  /** The options, only for the type of the template's variables. */
  readonly options = input<readonly T[] | null | undefined | ''>(undefined, {
    alias: 'arnSelectValue',
  });

  readonly template = inject<TemplateRef<ArnSelectValueContext<unknown>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: ArnSelectValueTemplate<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- named by the type predicate
    context: unknown,
  ): context is ArnSelectValueContext<Hinted<T>> {
    return true;
  }
}

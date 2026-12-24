import type { Directionality } from '@angular/cdk/bidi';
import { computed, isWritableSignal, signal } from '@angular/core';
import { captureWarnings } from '../../../testing/console';
import { SignalDirectionality, type ResolvedDirection } from './direction';

describe('SignalDirectionality', () => {
  // Compile-time test: DI (`useExisting`) does not check that the object fits the token's type
  it("is assignable to CDK's Directionality", () => {
    const accept = (directionality: Directionality): Directionality => directionality;
    const directionality = new SignalDirectionality(signal<ResolvedDirection>('rtl'));

    expect(accept(directionality).value).toBe('rtl');
  });

  it('valueSignal has the writable signal API that CDK declares', () => {
    const { valueSignal } = new SignalDirectionality(computed(() => 'rtl' as const));

    expect(isWritableSignal(valueSignal)).toBe(true);
    expect(valueSignal.asReadonly()()).toBe('rtl');
  });

  it('value, valueSignal and its read-only view follow the source', () => {
    const source = signal<ResolvedDirection>('ltr');
    const directionality = new SignalDirectionality(computed(() => source()));
    const readonly = directionality.valueSignal.asReadonly();
    const derived = computed(() => readonly() + '!');

    expect(derived()).toBe('ltr!');

    source.set('rtl');

    expect(directionality.value).toBe('rtl');
    expect(directionality.valueSignal()).toBe('rtl');
    expect(derived()).toBe('rtl!');
  });

  it('a write from outside is ignored with a warning, and the source is still followed', () => {
    const source = signal<ResolvedDirection>('ltr');
    const directionality = new SignalDirectionality(source);
    const emitted: string[] = [];
    directionality.change.subscribe((direction) => emitted.push(direction));
    directionality.sync();

    const warnings = captureWarnings(() => {
      directionality.valueSignal.set('rtl');
      directionality.valueSignal.update(() => 'rtl');
    });
    directionality.sync();

    expect(directionality.value).toBe('ltr');
    expect(source()).toBe('ltr');
    expect(emitted).toEqual([]);
    expect(warnings.length).toBe(2);
    expect(warnings[0]).toContain('valueSignal');

    source.set('rtl');
    directionality.sync();

    expect(directionality.value).toBe('rtl');
    expect(emitted).toEqual(['rtl']);
  });

  it('completes change when destroyed, as CDK does', () => {
    const directionality = new SignalDirectionality(signal<ResolvedDirection>('ltr'));
    let completed = false;
    directionality.change.subscribe({ complete: () => (completed = true) });

    directionality.ngOnDestroy();

    expect(completed).toBe(true);
  });
});

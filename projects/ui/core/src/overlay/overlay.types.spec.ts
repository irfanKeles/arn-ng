import type { ArnOverlayClosed, ArnOverlayCloseReason } from '../public-api';

/*
 * Compile-time test: each `@ts-expect-error` line expects the expression below it to be a type
 * error. If the type loosens (the error goes away) the unused directive fails the build and the test.
 */
describe('ArnOverlayClosed type', () => {
  const read = (closed: ArnOverlayClosed<string>): string | undefined => {
    if (closed.reason === 'close') {
      // The close branch carries the result type
      const result: string | undefined = closed.result;

      return result;
    }

    // @ts-expect-error every other reason has no result: it cannot be a string
    const result: string = closed.result;

    return result;
  };

  it('the close branch reads the result; the others have none', () => {
    expect(read({ reason: 'close', result: 'saved' })).toBe('saved');
    expect(read({ reason: 'close' })).toBeUndefined();
    expect(read({ reason: 'escape' })).toBeUndefined();
  });

  it('destructuring compiles on every branch', () => {
    const values: ArnOverlayClosed<number>[] = [
      { reason: 'close', result: 1 },
      { reason: 'close' },
      { reason: 'escape' },
      { reason: 'outside' },
      { reason: 'navigation' },
      { reason: 'opener-destroyed' },
      { reason: 'origin-hidden' },
    ];
    const pairs = values.map(({ reason, result }) => [reason, result] as const);

    expect(pairs).toStrictEqual([
      ['close', 1],
      ['close', undefined],
      ['escape', undefined],
      ['outside', undefined],
      ['navigation', undefined],
      ['opener-destroyed', undefined],
      ['origin-hidden', undefined],
    ]);
  });

  it('a result outside the close branch, or an unknown reason, does not compile', () => {
    const rejected: ArnOverlayClosed<string>[] = [
      // @ts-expect-error only reason "close" carries a result
      { reason: 'escape', result: 'x' },
      // @ts-expect-error the result has the overlay's result type
      { reason: 'close', result: 1 },
      // @ts-expect-error there is no such reason
      { reason: 'dismissed' },
    ];
    const reasons: ArnOverlayCloseReason[] = [
      'close',
      'escape',
      'outside',
      'navigation',
      'opener-destroyed',
      'origin-hidden',
    ];

    expect(rejected.length).toBe(3);
    expect(reasons.length).toBe(6);
  });
});

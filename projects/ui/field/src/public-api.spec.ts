import * as field from './public-api';

describe('@arn-ng/ui/field public API', () => {
  // The registry and the id helper stay internal: a part, the control and the field reach each
  // other by DI only (decisions 2026-12, "ArnField uygulaması").
  it('exports the field and its three parts, nothing else', () => {
    expect(Object.keys(field).sort()).toEqual([
      'ArnField',
      'ArnFieldError',
      'ArnFieldHint',
      'ArnFieldLabel',
    ]);
  });
});

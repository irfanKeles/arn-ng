import * as checkbox from './public-api';

describe('@arn-ng/ui/checkbox public API', () => {
  // One class: the native input, its parts and the field link stay internal
  it('exports the checkbox, nothing else', () => {
    expect(Object.keys(checkbox).sort()).toEqual(['ArnCheckbox']);
  });
});

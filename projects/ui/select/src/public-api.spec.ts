import * as select from './public-api';

describe('@arn-ng/ui/select public API', () => {
  // The panel, the keyboard and the option model stay internal
  it('exports the select and its two templates, nothing else', () => {
    expect(Object.keys(select).sort()).toEqual([
      'ArnSelect',
      'ArnSelectOptionTemplate',
      'ArnSelectValueTemplate',
    ]);
  });
});

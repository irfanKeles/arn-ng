import * as theme from './public-api';

describe('@arn-ng/ui/theme public API', () => {
  it('exports the two functions and nothing else at run time', () => {
    expect(Object.keys(theme).sort()).toEqual(['defineArnPreset', 'provideArnTheme']);
  });
});

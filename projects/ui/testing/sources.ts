// Used in specs only; not exported from any entry point. The library's stylesheets as text, as
// they are shipped: specs that check a token name against the CSS read them from here.
import badge from '../badge/src/badge.css?source' with { loader: 'text' };
import button from '../button/src/button.css?source' with { loader: 'text' };
import checkbox from '../checkbox/src/checkbox.css?source' with { loader: 'text' };
import field from '../field/src/field.css?source' with { loader: 'text' };
import inputGroup from '../input-group/src/input-group.css?source' with { loader: 'text' };
import input from '../input/src/input.css?source' with { loader: 'text' };
import select from '../select/src/select.css?source' with { loader: 'text' };
import theme from '../theme.css?source' with { loader: 'text' };

export const THEME_CSS = theme;

/** Every component stylesheet, by file name. */
export const COMPONENT_CSS: Readonly<Record<string, string>> = {
  badge,
  button,
  checkbox,
  field,
  'input-group': inputGroup,
  input,
  select,
};

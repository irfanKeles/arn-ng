# @arn-ng/ui

Angular UI components on Angular CDK, with themeable design tokens, dark mode, density and RTL.
Its visual language follows shadcn/ui.

> **Not published yet.** `@arn-ng/ui` is in early development (0.x) and is not on npm. The steps
> below are for its first release, 0.1.0; they have been run against a local registry.

## Requirements

Peer dependencies:

- `@angular/cdk` `^22.0.0`
- `@angular/common` `^22.3.0`
- `@angular/core` `^22.3.0`
- `@angular/forms` `^22.3.0`

Browsers, from these versions on: Chrome 123, Edge 123, Firefox 121, Safari (macOS and iOS) 17.5.
Older browsers get no fallback.

## Install

```sh
npm install @arn-ng/ui
```

npm installs `@angular/cdk` with it, as a peer dependency, in the version that matches your
Angular. Other package managers have not been tried yet.

## Add the theme

**Using Tailwind CSS, Bootstrap or a CSS reset?** Your order line is different: the reset goes in
a layer before `arn` and the utilities in a layer after it. Take the recipe for yours from
[`projects/docs/src/app/pages/installation/css-layers.data.ts`](https://github.com/irfanKeles/arn-ng/blob/main/projects/docs/src/app/pages/installation/css-layers.data.ts)
(the Installation page of the documentation site, which runs locally with `npm run serve:docs`)
and use it instead of the lines below.

Import the theme once, in the application's global stylesheet. Add these lines to
`src/styles.css`:

```css
/* src/styles.css */
@layer cdk-overlay, arn;
@import '@arn-ng/ui/theme.css';
```

The first line sets the order of the cascade layers. The library's styles are in the `arn` layer,
so any rule of yours outside a layer wins over them. The theme follows the system's light or dark
preference; `.dark` or `.light` on an element forces one.

## Your first component

A standalone component with an input and a button. `provideArn()` is not needed for this; without
it every component uses its defaults.

`src/app/greeting.ts`:

```ts
import { Component, signal } from '@angular/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';

@Component({
  selector: 'app-greeting',
  imports: [ArnButton, ArnInput],
  templateUrl: './greeting.html',
})
export class Greeting {
  protected readonly name = signal('');
  protected readonly message = signal('');

  protected onInput(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected greet(): void {
    this.message.set(`Hello, ${this.name().trim() || 'world'}!`);
  }
}
```

`src/app/greeting.html`:

```html
<label for="greeting-name">Your name</label>
<input arnInput id="greeting-name" autocomplete="name" (input)="onInput($event)" />
<button arnButton type="button" (click)="greet()">Greet</button>
<p role="status">{{ message() }}</p>
```

Then show it in the root component. In `src/app/app.ts`, add this line to the imports at the top:

```ts
import { Greeting } from './greeting';
```

and add `Greeting` to the `imports` line in the `@Component` decorator:

```ts
imports: [RouterOutlet, Greeting],
```

In `src/app/app.html`, put its element where it should appear, for example under the heading:

```html
<!-- src/app/app.html: under <h1>Hello, {{ title() }}</h1> and its paragraph -->
<app-greeting />
```

The `ng new` start page has its own light colors: with a dark system theme, put `class="light"` on
`<html>` or replace the start page.

## Entry points

Everything is imported from a secondary entry point, so an application only pays for what it
uses. Paths inside the package are not part of its API.

| Import | What it has |
| --- | --- |
| `@arn-ng/ui/core` | `provideArn`, the `arnConfig` directive, `ArnConfigService`, `injectArnConfig`, `ArnOverlayService` and their types |
| `@arn-ng/ui/button` | `ArnButton`: `arnButton` on a `<button>` or `<a>` |
| `@arn-ng/ui/badge` | `ArnBadge`: `<arn-badge>`, and `arnBadge` on an `<a>` |
| `@arn-ng/ui/input` | `ArnInput`: `arnInput` on an `<input>` or `<textarea>` |
| `@arn-ng/ui/input-group` | `ArnInputGroup`: `<arn-input-group>`, icons, text or buttons around an input |
| `@arn-ng/ui/field` | `ArnField`, `ArnFieldLabel`, `ArnFieldHint`, `ArnFieldError`: `<arn-field>`, a label, hints and errors linked to one input |
| `@arn-ng/ui/checkbox` | `ArnCheckbox`: `<arn-checkbox>`, a native checkbox with a mixed state |
| `@arn-ng/ui/select` | `ArnSelect`: `<arn-select>`, one value from a list; templates for an option and the value |
| `@arn-ng/ui/ripple` | `ArnRippleDirective`: `arnRipple` |
| `@arn-ng/ui/theme` | `defineArnPreset`, `provideArnTheme`: a theme written in TypeScript, on top of `theme.css` |
| `@arn-ng/ui/locales/tr` | `ARN_MESSAGES_TR`: Turkish texts |
| `@arn-ng/ui/theme.css` | The theme (a stylesheet, not a script) |

`@arn-ng/ui` itself exports nothing.

## Documentation

The documentation site is in the repository, in `projects/docs`. It is not hosted yet: clone the
repository, run `npm install`, then `npm run serve:docs`.

## License

MIT, see `LICENSE`. Values and drawings taken from Tailwind CSS, shadcn/ui and Lucide, and their
licenses, are listed in `THIRD_PARTY_NOTICES.md`. Both files are in the package.

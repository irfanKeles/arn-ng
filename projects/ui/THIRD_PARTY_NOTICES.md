# Third-party notices

`@arn-ng/ui` is released under the MIT License (see `LICENSE`). Some of its values and drawings
come from the projects below. Each entry says what was taken, where it is used, where it was
checked against and the license text as that project ships it.

## In the package

### Tailwind CSS

- **What:** the neutral color scale (`neutral-50` to `neutral-950`), `red-400` and `red-600` (OKLCH
  values), the spacing base (`0.25rem`), the text sizes `xs` to `xl` with their line heights, the
  sans-serif and monospace font stacks, and the `shadow-xs` value.
- **Where:** `theme.css` (`--arn-neutral-*`, `--arn-red-*`, `--arn-spacing`, `--arn-text-*`,
  `--arn-font-*`, `--arn-shadow-xs`).
- **Checked against:** the default theme in `theme.css` of the `tailwindcss` npm package, 4.3.5
  (the sans-serif stack as in 4.0.0 to 4.3.0; 4.3.5 changed it).
- **License:** MIT. Text from `LICENSE` in `tailwindcss@4.3.5`, identical to `LICENSE` in
  github.com/tailwindlabs/tailwindcss (main).

```text
MIT License

Copyright (c) Tailwind Labs, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### shadcn/ui

- **What:** the semantic color tokens of the "neutral" base color (background, foreground, card,
  popover, primary, secondary, muted, accent, destructive, border), the radius base `0.625rem`, the
  variant names and the look of the components. The input border, the focus ring and the text on
  a destructive fill differ, for contrast; `theme.css` says where.
- **Where:** `theme.css` and the components' stylesheets.
- **Checked against:** `colors/neutral.json` of the shadcn/ui registry (ui.shadcn.com/r, identical
  to `apps/v4/public/r/colors/neutral.json` in github.com/shadcn-ui/ui, main).
- **License:** MIT. Text from `LICENSE.md` in `shadcn@4.24.1`, identical to `LICENSE.md` in
  github.com/shadcn-ui/ui (main).

```text
MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Lucide

- **What:** the loading spinner of the badge, adapted from Lucide `loader-circle` (the path's
  numbers rounded to two decimals).
- **Where:** the badge (`@arn-ng/ui/badge`).
- **Checked against:** `icons/loader-circle.svg` in `lucide-static@1.89.0`.
- **License:** ISC, with an MIT section for the icons Lucide took from Feather. Text from `LICENSE`
  in `lucide-static@1.89.0`, identical to `LICENSE` in github.com/lucide-icons/lucide (main).

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## In the repository only

Not in the npm package: these are in the documentation site (`projects/docs`).

### Lucide icons in the documentation examples

- `check` in the badge icons example, as in Lucide (one of the icons Lucide took from Feather, so
  the MIT section of the Lucide license above applies to it too).
- `loader-circle` in the input group loading example, adapted (numbers rounded to one decimal).
- `plus` in four examples: `projects/docs/src/app/pages/button/examples/icons.example.html`,
  `projects/docs/src/app/pages/button/examples/icon-only.example.html`,
  `projects/docs/src/app/pages/configuration/examples/pill.example.html` and
  `projects/docs/src/app/pages/ripple/examples/centered.example.html`. The same geometry as Lucide
  `plus`, with its two strokes written as one path. `plus` is one of the icons Lucide took from
  Feather, so the MIT section of the Lucide license above applies to it too.
- **Checked against:** `icons/check.svg`, `icons/loader-circle.svg` and `icons/plus.svg` in
  `lucide-static@1.89.0`.
- **License:** the Lucide license above.

### Angular CLI favicon

- **What:** `projects/docs/public/favicon.ico`, the favicon `ng new` writes.
- **Checked against:** `application/files/common-files/public/favicon.ico.template` in
  `@schematics/angular@22.2.7` (same SHA-256).
- **License:** MIT. Text from `LICENSE` in `@schematics/angular@22.2.7`.

```text
The MIT License

Copyright (c) 2010-2026 Google LLC. https://angular.dev/license

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

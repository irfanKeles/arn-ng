# arn-ng

An Angular UI component library built on Angular CDK, published as `@arn-ng/ui`. Its visual
language follows shadcn/ui; the styles come from design tokens, with dark mode, two densities and
RTL. It is in early development (0.x) and is not on npm yet; the first release will be 0.1.0.

Using the library: [`projects/ui/README.md`](projects/ui/README.md), the page npm will show.

## Repository

- `projects/ui`: the library, one secondary entry point per folder (`core`, `button`, `badge`,
  `input`, `input-group`, `field`, `checkbox`, `select`, `ripple`, `theme`, `locales/tr`) and `theme.css`
- `projects/docs`: the documentation site, built against the library the way an application uses it
- [`ROADMAP.md`](ROADMAP.md): phases, what is done and what comes next

## Development

Node.js and npm, then `npm install`.

| Command | What it does |
| --- | --- |
| `npm run build:ui` | Builds the library into `dist/ui` (the documentation site and its tests use this build) |
| `npm run serve:docs` | Runs the documentation site locally |
| `npm test` | The library's unit tests, in watch mode (Vitest, Chromium) |
| `npm run test:docs` | The documentation site's tests, in watch mode |
| `npm run test:ci` | Both test projects once, headless, with coverage |
| `npm run test:firefox`, `npm run test:webkit` | The library's tests in Firefox and WebKit |
| `npm run lint` | ESLint and Stylelint |
| `npm run format:check` | Prettier, without writing |

The documentation site is not hosted yet; `npm run serve:docs` is the way to read it.

## License

MIT, see [`LICENSE`](LICENSE). What the library takes from Tailwind CSS, shadcn/ui and Lucide, with
their licenses: [`projects/ui/THIRD_PARTY_NOTICES.md`](projects/ui/THIRD_PARTY_NOTICES.md).

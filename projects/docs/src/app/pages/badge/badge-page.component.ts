import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent } from '../../api/api-table.component';
import type { DocsApiTable } from '../../api/docs-api';
import { DocsTableComponent } from '../../api/docs-table.component';
import { TokenTableComponent } from '../../api/token-table.component';
import { CodeBlockComponent } from '../../code/code-block.component';
import { ExampleComponent } from '../../example/example.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import { ButtonBadgeExampleComponent } from '../button/examples/badge.example';
import buttonBadgeCss from '../button/examples/badge.example.css?source' with { loader: 'text' };
import buttonBadgeHtml from '../button/examples/badge.example.html?source' with { loader: 'text' };
import buttonBadgeTs from '../button/examples/badge.example.ts?source' with { loader: 'text' };
import {
  BADGE_COLOR_TOKENS,
  BADGE_INPUTS,
  BADGE_KEYS,
  BADGE_MOTION_TOKENS,
  BADGE_SIZE_TOKENS,
  BADGE_SEVERITY_TOKENS,
  BADGE_VARIANT_TOKENS,
  BADGE_SLOTS,
  BADGE_WAYS,
} from './badge.api';
import { BadgeCountExampleComponent } from './examples/count.example';
import countCss from './examples/count.example.css?source' with { loader: 'text' };
import countHtml from './examples/count.example.html?source' with { loader: 'text' };
import countTs from './examples/count.example.ts?source' with { loader: 'text' };
import { BadgeDisabledLinkExampleComponent } from './examples/disabled-link.example';
import disabledLinkCss from './examples/disabled-link.example.css?source' with { loader: 'text' };
import disabledLinkHtml from './examples/disabled-link.example.html?source' with { loader: 'text' };
import disabledLinkTs from './examples/disabled-link.example.ts?source' with { loader: 'text' };
import { BadgeDotExampleComponent } from './examples/dot.example';
import dotCss from './examples/dot.example.css?source' with { loader: 'text' };
import dotHtml from './examples/dot.example.html?source' with { loader: 'text' };
import dotTs from './examples/dot.example.ts?source' with { loader: 'text' };
import { BadgeIconsExampleComponent } from './examples/icons.example';
import iconsCss from './examples/icons.example.css?source' with { loader: 'text' };
import iconsHtml from './examples/icons.example.html?source' with { loader: 'text' };
import iconsTs from './examples/icons.example.ts?source' with { loader: 'text' };
import { BadgeIndicatorExampleComponent } from './examples/indicator.example';
import indicatorCss from './examples/indicator.example.css?source' with { loader: 'text' };
import indicatorHtml from './examples/indicator.example.html?source' with { loader: 'text' };
import indicatorTs from './examples/indicator.example.ts?source' with { loader: 'text' };
import { BadgeLinkExampleComponent } from './examples/link.example';
import linkCss from './examples/link.example.css?source' with { loader: 'text' };
import linkHtml from './examples/link.example.html?source' with { loader: 'text' };
import linkTs from './examples/link.example.ts?source' with { loader: 'text' };
import { BadgeLoadingExampleComponent } from './examples/loading.example';
import loadingCss from './examples/loading.example.css?source' with { loader: 'text' };
import loadingHtml from './examples/loading.example.html?source' with { loader: 'text' };
import loadingTs from './examples/loading.example.ts?source' with { loader: 'text' };
import { BadgeSeverityExampleComponent } from './examples/severity.example';
import severityCss from './examples/severity.example.css?source' with { loader: 'text' };
import severityHtml from './examples/severity.example.html?source' with { loader: 'text' };
import severityTs from './examples/severity.example.ts?source' with { loader: 'text' };
import { BadgeLooksExampleComponent } from './examples/looks.example';
import looksCss from './examples/looks.example.css?source' with { loader: 'text' };
import looksHtml from './examples/looks.example.html?source' with { loader: 'text' };
import looksTs from './examples/looks.example.ts?source' with { loader: 'text' };
import { BadgeOwnClassExampleComponent } from './examples/own-class.example';
import ownClassCss from './examples/own-class.example.css?source' with { loader: 'text' };
import ownClassHtml from './examples/own-class.example.html?source' with { loader: 'text' };
import ownClassTs from './examples/own-class.example.ts?source' with { loader: 'text' };
import { BadgeVariantsExampleComponent } from './examples/variants.example';
import variantsCss from './examples/variants.example.css?source' with { loader: 'text' };
import variantsHtml from './examples/variants.example.html?source' with { loader: 'text' };
import variantsTs from './examples/variants.example.ts?source' with { loader: 'text' };

const IMPORT_CODE = `import { ArnBadge } from '@arn-ng/ui/badge';`;

const ANNOUNCE_CODE = `import { LiveAnnouncer } from '@angular/cdk/a11y';

// The badge shows the number; your code says what it means, when it matters
private readonly announcer = inject(LiveAnnouncer);

onNewMessages(unread: number): void {
  this.unread.set(unread);
  void this.announcer.announce(\`\${unread} unread messages\`, 'polite');
}`;

const OVERRIDE_CODE = `/* Every badge in a table */
.data-table {
  --arn-badge-height: 1.25rem;
  --arn-badge-font-size: 0.6875rem;
}

/* Only the solid secondary badges, in the whole app */
:root {
  --arn-badge-secondary-bg: light-dark(oklch(93% 0.04 255deg), oklch(32% 0.07 255deg));
  --arn-badge-secondary-fg: light-dark(oklch(40% 0.14 255deg), oklch(93% 0.03 255deg));
}

/* Every soft badge without a border */
:root {
  --arn-badge-soft-border-color: transparent;
}

/* One combination: there is no token for it, the attributes are the hook */
.arn-badge[data-severity='destructive'][data-variant='outline'] {
  --arn-badge-border-color: var(--arn-destructive);
}`;

const ROOT_CODE = `/* styles.css: every primary badge of the application */
:root {
  --arn-badge-primary-color: light-dark(oklch(48% 0.19 300deg), oklch(80% 0.11 300deg));
  --arn-badge-primary-fg: light-dark(oklch(99% 0 0deg), oklch(22% 0.06 300deg));
}`;

const CLASS_CODE = `/* A class: only the badges that carry it, whatever their severity */
.profile {
  --arn-badge-color: light-dark(oklch(48% 0.19 300deg), oklch(80% 0.11 300deg));
  --arn-badge-fg: light-dark(oklch(99% 0 0deg), oklch(22% 0.06 300deg));
}`;

const PRESET_CODE = `// app.config.ts: the same as :root, in TypeScript
provideArnTheme({
  components: {
    badge: {
      primary: {
        color: { light: 'oklch(48% 0.19 300deg)', dark: 'oklch(80% 0.11 300deg)' },
        fg: { light: 'oklch(99% 0 0deg)', dark: 'oklch(22% 0.06 300deg)' },
      },
    },
  },
});`;

@Component({
  selector: 'docs-badge-page',
  imports: [
    ApiTableComponent,
    BadgeCountExampleComponent,
    BadgeDisabledLinkExampleComponent,
    BadgeDotExampleComponent,
    BadgeIconsExampleComponent,
    BadgeIndicatorExampleComponent,
    BadgeLinkExampleComponent,
    BadgeLoadingExampleComponent,
    BadgeSeverityExampleComponent,
    BadgeLooksExampleComponent,
    BadgeOwnClassExampleComponent,
    BadgeVariantsExampleComponent,
    ButtonBadgeExampleComponent,
    CodeBlockComponent,
    DocsSectionComponent,
    DocsTableComponent,
    ExampleComponent,
    RouterLink,
    TokenTableComponent,
  ],
  templateUrl: './badge-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class BadgePageComponent {
  protected readonly importCode = IMPORT_CODE;
  protected readonly announceCode = ANNOUNCE_CODE;
  protected readonly overrideCode = OVERRIDE_CODE;
  protected readonly rootCode = ROOT_CODE;
  protected readonly classCode = CLASS_CODE;
  protected readonly presetCode = PRESET_CODE;

  protected readonly severity = { html: severityHtml, ts: severityTs, css: severityCss };
  protected readonly looks = { html: looksHtml, ts: looksTs, css: looksCss };
  protected readonly ownClass = { html: ownClassHtml, ts: ownClassTs, css: ownClassCss };
  protected readonly variants = { html: variantsHtml, ts: variantsTs, css: variantsCss };
  protected readonly count = { html: countHtml, ts: countTs, css: countCss };
  protected readonly dot = { html: dotHtml, ts: dotTs, css: dotCss };
  protected readonly indicator = { html: indicatorHtml, ts: indicatorTs, css: indicatorCss };
  protected readonly icons = { html: iconsHtml, ts: iconsTs, css: iconsCss };
  protected readonly loading = { html: loadingHtml, ts: loadingTs, css: loadingCss };
  protected readonly link = { html: linkHtml, ts: linkTs, css: linkCss };
  protected readonly disabledLink = {
    html: disabledLinkHtml,
    ts: disabledLinkTs,
    css: disabledLinkCss,
  };
  protected readonly onAButton = { html: buttonBadgeHtml, ts: buttonBadgeTs, css: buttonBadgeCss };

  protected readonly inputs: DocsApiTable = { kind: 'inputs', rows: BADGE_INPUTS };
  protected readonly slots: DocsApiTable = { kind: 'slots', rows: BADGE_SLOTS };
  protected readonly keys = BADGE_KEYS;
  protected readonly ways = BADGE_WAYS;
  protected readonly sizeTokens = BADGE_SIZE_TOKENS;
  protected readonly colorTokens = BADGE_COLOR_TOKENS;
  protected readonly severityTokens = BADGE_SEVERITY_TOKENS;
  protected readonly variantTokens = BADGE_VARIANT_TOKENS;
  protected readonly motionTokens = BADGE_MOTION_TOKENS;
}

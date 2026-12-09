import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CodeBlockComponent } from '../../code/code-block.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import {
  APP_HTML_CHANGE,
  APP_TS_IMPORT,
  APP_TS_IMPORTS,
  BROWSER_SUPPORT,
  CONFIG_CODE,
  GREETING_HTML,
  GREETING_TS,
  IMPORT_CODE,
  INSTALL_COMMAND,
  LIBRARY_PEERS,
  LOCALE_CODE,
} from './installation.data';
import {
  ANGULAR_JSON_AFTER,
  ANGULAR_JSON_BEFORE,
  BOOTSTRAP_5_RECIPE,
  CSS_RECIPES,
  PANE_CODE,
  PANE_CSS_CODE,
  PLAIN_RECIPE,
} from './css-layers.data';

@Component({
  selector: 'docs-installation-page',
  imports: [CodeBlockComponent, DocsSectionComponent, RouterLink],
  templateUrl: './installation-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class InstallationPageComponent {
  protected readonly peers = LIBRARY_PEERS;
  protected readonly browsers = BROWSER_SUPPORT;
  protected readonly installCommand = INSTALL_COMMAND;
  protected readonly themeCode = PLAIN_RECIPE.code;
  protected readonly greetingTs = GREETING_TS;
  protected readonly greetingHtml = GREETING_HTML;
  protected readonly appTsImport = APP_TS_IMPORT;
  protected readonly appTsImports = APP_TS_IMPORTS;
  protected readonly appHtmlChange = APP_HTML_CHANGE;
  /** The framework and reset recipes; the plain one is the theme step above. */
  protected readonly recipes = CSS_RECIPES.filter((recipe) => recipe !== PLAIN_RECIPE);
  protected readonly paneCode = PANE_CODE;
  protected readonly paneCssCode = PANE_CSS_CODE;
  protected readonly angularJsonBefore = ANGULAR_JSON_BEFORE;
  protected readonly angularJsonAfter = ANGULAR_JSON_AFTER;
  protected readonly bootstrapCode = BOOTSTRAP_5_RECIPE.code;
  protected readonly configCode = CONFIG_CODE;
  protected readonly localeCode = LOCALE_CODE;
  protected readonly importCode = IMPORT_CODE;
}

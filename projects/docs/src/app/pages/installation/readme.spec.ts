import rootReadme from '../../../../../../README.md?source' with { loader: 'text' };
import readme from '../../../../../ui/README.md?source' with { loader: 'text' };
import { PLAIN_RECIPE } from './css-layers.data';
import {
  APP_HTML_CHANGE,
  APP_TS_IMPORT,
  APP_TS_IMPORTS,
  BROWSER_SUPPORT,
  GREETING_HTML,
  GREETING_TS,
  IMPORT_CODE,
  INSTALL_COMMAND,
  LIBRARY_PEERS,
} from './installation.data';

/**
 * projects/ui/README.md is the npm page. Its steps are the Installation page's steps: this spec
 * locks every code block to the source the page renders and greeting.spec.ts compiles.
 */
describe('projects/ui/README.md', () => {
  interface Fence {
    readonly language: string;
    readonly code: string;
  }

  const text = readme.replace(/\r\n/g, '\n');

  function fences(markdown: string): Fence[] {
    return Array.from(markdown.matchAll(/^```(\w*)\n([\s\S]*?)\n```$/gm), (match) => ({
      language: match[1] ?? '',
      code: match[2] ?? '',
    }));
  }

  function section(heading: string): string {
    const start = text.indexOf(`\n## ${heading}\n`);
    const end = text.indexOf('\n## ', start + 1);

    expect(start).toBeGreaterThan(0);

    return text.slice(start, end < 0 ? undefined : end);
  }

  it('says the package is not published yet and names 0.1.0', () => {
    expect(text).toContain('**Not published yet.**');
    expect(text).toContain('0.1.0');
  });

  it('lists the peer dependencies of the library package.json, with their ranges', () => {
    for (const peer of LIBRARY_PEERS) {
      expect(section('Requirements')).toContain(`- \`${peer.name}\` \`${peer.range}\``);
    }
  });

  it('lists the browser baseline of the Installation page', () => {
    const browsers = BROWSER_SUPPORT.map((browser) => `${browser.name} ${browser.version}`);

    expect(section('Requirements')).toContain(
      `Browsers, from these versions on: ${browsers.join(', ')}.`,
    );
  });

  it('has the install command and the theme step of the Installation page', () => {
    const blocks = fences(text);

    expect(blocks).toContainEqual({ language: 'sh', code: INSTALL_COMMAND });
    expect(blocks).toContainEqual({ language: 'css', code: PLAIN_RECIPE.code });
  });

  it('sends Tailwind, Bootstrap and reset users to the recipes before the theme lines', () => {
    const theme = section('Add the theme');

    expect(theme).toContain('**Using Tailwind CSS, Bootstrap or a CSS reset?**');
    expect(theme).toContain('projects/docs/src/app/pages/installation/css-layers.data.ts');
    expect(theme).toContain('`npm run serve:docs`');
    expect(theme.indexOf('Using Tailwind CSS')).toBeLessThan(theme.indexOf('```css'));
  });

  it('shows the first component and the App changes as the Installation page does', () => {
    const blocks = fences(section('Your first component'));

    expect(blocks).toEqual([
      { language: 'ts', code: GREETING_TS },
      { language: 'html', code: GREETING_HTML },
      { language: 'ts', code: APP_TS_IMPORT },
      { language: 'ts', code: APP_TS_IMPORTS },
      { language: 'html', code: APP_HTML_CHANGE },
    ]);
    expect(section('Your first component')).toContain('`provideArn()` is not needed for this');
  });

  it('says what to do about the light start page of ng new, as the Installation page does', () => {
    const first = section('Your first component').replace(/\s+/g, ' ');

    expect(first).toContain(
      'The `ng new` start page has its own light colors: with a dark system theme, put `class="light"` on `<html>` or replace the start page.',
    );
  });

  it('lists exactly the entry points the Installation page imports, and the theme', () => {
    const imported = Array.from(IMPORT_CODE.matchAll(/from '([^']+)'/g), (match) => match[1]);
    const listed = Array.from(
      section('Entry points').matchAll(/^\| `(@arn-ng\/ui[^`]*)` +\|/gm),
      (match) => match[1],
    );

    expect(imported.length).toBe(11);
    expect(listed.sort()).toEqual([...imported, '@arn-ng/ui/theme.css'].sort());
  });

  it('links only to the GitHub repository', () => {
    const urls = Array.from(text.matchAll(/https?:\/\/[^\s)]+/g), (match) => match[0]);

    expect(urls.length).toBeGreaterThan(0);

    for (const url of urls) {
      expect(url.startsWith('https://github.com/irfanKeles/arn-ng/')).toBe(true);
    }
  });

  it('names the license and the third-party notices, both in the package', () => {
    const license = section('License');

    expect(license).toContain('`LICENSE`');
    expect(license).toContain('`THIRD_PARTY_NOTICES.md`');
  });
});

/** The root README.md lists the folders of projects/ui: the same entry points, by folder name. */
describe('README.md (repository root)', () => {
  it('lists, as projects/ui folders, exactly the entry points the Installation page imports', () => {
    const text = rootReadme.replace(/\s+/g, ' ');
    const list = /one secondary entry point per folder \(([^)]*)\)/.exec(text)?.[1] ?? '';
    const folders = Array.from(
      list.matchAll(/`([^`]+)`/g),
      (match) => `@arn-ng/ui/${match[1] ?? ''}`,
    );
    const imported = Array.from(IMPORT_CODE.matchAll(/from '([^']+)'/g), (match) => match[1]);

    expect(folders.length).toBeGreaterThan(0);
    expect(folders.sort()).toEqual(imported.sort());
  });
});

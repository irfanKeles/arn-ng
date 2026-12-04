import { ViewportScroller } from '@angular/common';
import { signal, type WritableSignal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ArnConfigService, provideArn, type ArnConfig } from '@arn-ng/ui/core';
import { expectNoA11yViolations } from '../../../ui/testing/a11y';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { DOCS_STORAGE } from './settings/docs-storage';
import { DOCS_NARROW_VIEWPORT, DOCS_TOC_VIEWPORT } from './shell/viewport';
import { nextTask, query, queryAs, resetDocument, text } from './testing/dom';
import { DOCS_MAIN_END_ID } from './toc/docs-toc.component';
import { expectNoPageOverflow } from './testing/page-overflow';

/** The sidebar; "On this page" is a second navigation landmark. */
const SIDEBAR_NAV = 'nav[aria-label="Documentation"]';

interface Shell {
  fixture: ComponentFixture<AppComponent>;
  element: HTMLElement;
  router: Router;
  narrow: WritableSignal<boolean>;
  toc: WritableSignal<boolean>;
}

describe('AppComponent', () => {
  async function setup(
    options: { narrow?: boolean; toc?: boolean; url?: string } = {},
  ): Promise<Shell> {
    const narrow = signal(options.narrow ?? false);
    const toc = signal(options.toc ?? false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideArn({ applyToDocument: true }),
        { provide: DOCS_NARROW_VIEWPORT, useValue: narrow },
        { provide: DOCS_TOC_VIEWPORT, useValue: toc },
        { provide: DOCS_STORAGE, useValue: null },
      ],
    });

    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);

    await router.navigateByUrl(options.url ?? '/');
    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement, router, narrow, toc };
  }

  function tocList(element: HTMLElement): HTMLElement | null {
    return element.querySelector('docs-toc');
  }

  function columns(element: HTMLElement): number {
    return getComputedStyle(query(element, '.docs-body')).gridTemplateColumns.split(' ').length;
  }

  function toggle(element: HTMLElement): HTMLButtonElement {
    return queryAs(element, '.docs-drawer-toggle', HTMLButtonElement);
  }

  function main(element: HTMLElement): HTMLElement {
    return query(element, 'main');
  }

  async function openDrawer(shell: Shell): Promise<void> {
    toggle(shell.element).click();
    await shell.fixture.whenStable();
  }

  async function pressEscape(shell: Shell): Promise<void> {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await shell.fixture.whenStable();
  }

  async function search(shell: Shell, value: string): Promise<void> {
    const field = queryAs(shell.element, 'docs-sidebar input', HTMLInputElement);

    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await shell.fixture.whenStable();
  }

  afterEach(() => {
    resetDocument(document);
  });

  describe('structure', () => {
    it('renders the header, navigation and main landmarks', async () => {
      const { element } = await setup();

      expect(element.querySelectorAll('header').length).toBe(1);
      expect(element.querySelectorAll('main').length).toBe(1);
      expect(element.querySelectorAll(SIDEBAR_NAV).length).toBe(1);
      expect(query(element, 'header .docs-site-name').textContent).toBe('arn-ng');
      expect(element.querySelectorAll('header select').length).toBe(4);
    });

    it('renders the current page inside main and marks its link', async () => {
      const { element } = await setup();

      expect(query(main(element), 'h1').textContent).toBe('arn-ng');
      expect(query(element, `${SIDEBAR_NAV} a`).getAttribute('aria-current')).toBe('page');
    });

    it('lists every visible page in the sidebar', async () => {
      const { element } = await setup();

      expect(
        Array.from(element.querySelectorAll(`${SIDEBAR_NAV} a`)).map((link) => text(link)),
      ).toEqual([
        'Overview',
        'Installation',
        'Configuration',
        'Theming',
        'Accessibility',
        'Button',
        'Badge',
        'Input',
        'Input group',
        'Ripple',
      ]);
    });

    it('starts with a skip link that moves focus to main', async () => {
      const { element } = await setup();
      const link = queryAs(element, 'a', HTMLAnchorElement);

      expect(element.firstElementChild).toBe(link);
      expect(link.textContent).toBe('Skip to content');
      expect(link.getAttribute('href')).toBe(`#${main(element).id}`);

      link.click();

      expect(document.activeElement).toBe(main(element));
    });

    it('shows the skip link only while it is focused', async () => {
      const { element } = await setup();
      const link = queryAs(element, '.docs-skip-link', HTMLAnchorElement);

      expect(link.getBoundingClientRect().width).toBeLessThanOrEqual(1);

      link.focus();

      expect(link.getBoundingClientRect().width).toBeGreaterThan(1);
    });
  });

  describe('navigation', () => {
    it('does not move focus on the first navigation', async () => {
      const { element } = await setup();

      expect(document.activeElement).not.toBe(main(element));
    });

    it('moves focus to main and updates the title on a page change', async () => {
      const { element, router, fixture } = await setup();

      expect(document.title).toBe('Overview · arn-ng');

      await router.navigateByUrl('/missing');
      await fixture.whenStable();

      expect(document.activeElement).toBe(main(element));
      expect(document.title).toBe('Page not found · arn-ng');
      expect(query(main(element), 'h1').textContent).toBe('Page not found');
      expect(query(element, `${SIDEBAR_NAV} a`).hasAttribute('aria-current')).toBe(false);
    });

    it('moves focus to the section named by the fragment, also after a query', async () => {
      const { element, router, fixture } = await setup();

      await router.navigateByUrl('/theming?x=1#density');
      await fixture.whenStable();

      expect(document.activeElement).toBe(query(element, 'h2#density'));
    });

    it('does not move focus when only the fragment changes', async () => {
      const { element, router, fixture } = await setup();

      await router.navigateByUrl('/#status');
      await fixture.whenStable();

      expect(document.activeElement).not.toBe(main(element));
    });
  });

  describe('wide viewport', () => {
    it('shows the sidebar and has no drawer button', async () => {
      const { element } = await setup();

      expect(element.querySelector('.docs-drawer-toggle')).toBeNull();
      expect(getComputedStyle(query(element, 'docs-sidebar')).display).toBe('block');
      expect(main(element).hasAttribute('inert')).toBe(false);
    });

    it('ignores Escape', async () => {
      const shell = await setup();

      queryAs(shell.element, `${SIDEBAR_NAV} a`, HTMLAnchorElement).focus();
      await pressEscape(shell);

      expect(document.activeElement).toBe(query(shell.element, `${SIDEBAR_NAV} a`));
    });
  });

  describe('on this page', () => {
    it('is a second navigation landmark listing the page sections on a wide viewport', async () => {
      const { element } = await setup({ toc: true });
      const toc = query(element, 'nav[aria-labelledby]');

      expect(element.querySelectorAll('nav').length).toBe(2);
      expect(Array.from(toc.querySelectorAll('a')).map((link) => text(link))).toEqual([
        'Status',
        'What exists today',
        'Try the settings',
      ]);
      expect(queryAs(toc, 'a', HTMLAnchorElement).getAttribute('href')).toBe('/#status');
    });

    it('is not rendered below its breakpoint, and the body keeps two columns', async () => {
      const { element } = await setup();

      expect(tocList(element)).toBeNull();
      expect(columns(element)).toBe(2);
    });

    it('is not rendered on a page with fewer than two sections', async () => {
      const { element } = await setup({ toc: true, url: '/missing' });

      expect(tocList(element)).toBeNull();
      expect(columns(element)).toBe(2);
    });

    it('is never shown together with the drawer', async () => {
      const { element } = await setup({ toc: true, narrow: true });

      expect(tocList(element)).toBeNull();
      expect(columns(element)).toBe(1);
    });

    it('appears and leaves with the viewport', async () => {
      const shell = await setup();

      shell.toc.set(true);
      await shell.fixture.whenStable();

      expect(tocList(shell.element)).not.toBeNull();
      expect(columns(shell.element)).toBe(3);

      shell.toc.set(false);
      await shell.fixture.whenStable();

      expect(tocList(shell.element)).toBeNull();
      expect(columns(shell.element)).toBe(2);
    });

    it('follows the page: the sections of the previous page are gone', async () => {
      const { element, router, fixture } = await setup({ toc: true });

      await router.navigateByUrl('/missing');
      await fixture.whenStable();

      expect(tocList(element)).toBeNull();

      await router.navigateByUrl('/');
      await fixture.whenStable();

      expect(element.querySelectorAll('docs-toc a').length).toBe(3);
    });

    it('moves focus to the section heading, not to main, when a link is used', async () => {
      const { element, router, fixture } = await setup({ toc: true });

      queryAs(element, 'docs-toc a[href="/#what-exists-today"]', HTMLAnchorElement).click();
      await fixture.whenStable();

      expect(router.url).toBe('/#what-exists-today');
      expect(document.activeElement).toBe(query(main(element), '#what-exists-today'));
    });

    it('leaves the scroll of a link to the list: the router does not scroll to the anchor', async () => {
      const { element, fixture } = await setup({ toc: true });
      const anchor = vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToAnchor');

      queryAs(element, 'docs-toc a[href="/#what-exists-today"]', HTMLAnchorElement).click();
      await fixture.whenStable();
      // The router schedules its scroll after a task and a frame.
      await nextTask();
      await new Promise((resolve) => requestAnimationFrame(resolve));

      expect(anchor).not.toHaveBeenCalled();
    });

    it('marks the section being read; the end of the content closes main', async () => {
      const { element } = await setup({ toc: true });

      expect(main(element).lastElementChild?.id).toBe(DOCS_MAIN_END_ID);
      await expect
        .poll(() =>
          Array.from(element.querySelectorAll('docs-toc a[aria-current="location"]')).map((link) =>
            link.getAttribute('href'),
          ),
        )
        .toEqual(['/#status']);
    });

    it('is not there at 320px, and the page does not scroll sideways', async () => {
      const { element, fixture } = await setup({ toc: false, narrow: true });

      expect(tocList(element)).toBeNull();
      await expectNoPageOverflow(element, () => fixture.whenStable());
    });

    it('sits in a third column after main, on the inline-end side', async () => {
      const { element } = await setup({ toc: true });
      const content = main(element).getBoundingClientRect();
      const list = query(element, 'docs-toc').getBoundingClientRect();

      expect(columns(element)).toBe(3);
      expect(list.left).toBeGreaterThanOrEqual(content.right - 1);
    });

    it('moves to the left of main in RTL', async () => {
      const { element, fixture } = await setup({ toc: true });

      TestBed.inject(ArnConfigService).update({ direction: 'rtl' });
      await fixture.whenStable();

      const content = main(element).getBoundingClientRect();
      const list = query(element, 'docs-toc').getBoundingClientRect();

      expect(list.right).toBeLessThanOrEqual(content.left + 1);
    });
  });

  describe('drawer (narrow viewport)', () => {
    it('hides the sidebar behind a labelled button', async () => {
      const { element } = await setup({ narrow: true });
      const button = toggle(element);

      expect(button.getAttribute('type')).toBe('button');
      expect(text(button)).toBe('Navigation');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-controls')).toBe(query(element, 'docs-sidebar').id);
      expect(getComputedStyle(query(element, 'docs-sidebar')).display).toBe('none');
      expect(element.querySelector('.docs-backdrop')).toBeNull();
    });

    it('opens, moves focus to the first link and makes the page inert', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);

      expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('true');
      expect(getComputedStyle(query(shell.element, 'docs-sidebar')).display).toBe('block');
      expect(document.activeElement).toBe(query(shell.element, `${SIDEBAR_NAV} a`));
      expect(main(shell.element).hasAttribute('inert')).toBe(true);
      expect(shell.element.querySelector('.docs-backdrop')).not.toBeNull();
    });

    it('closes with the button and returns focus to it', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      toggle(shell.element).click();
      await shell.fixture.whenStable();

      expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(toggle(shell.element));
      expect(main(shell.element).hasAttribute('inert')).toBe(false);
      expect(getComputedStyle(query(shell.element, 'docs-sidebar')).display).toBe('none');
    });

    it('closes with Escape and returns focus to the button', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      await pressEscape(shell);

      expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(toggle(shell.element));
      expect(shell.element.querySelector('.docs-backdrop')).toBeNull();
    });

    it('closes when the backdrop is clicked', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      query(shell.element, '.docs-backdrop').click();
      await shell.fixture.whenStable();

      expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(toggle(shell.element));
    });

    it('stays open when the sidebar itself is clicked', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      query(shell.element, `${SIDEBAR_NAV} h2`).click();
      await shell.fixture.whenStable();

      expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('true');
    });

    it('does not take focus when Escape is pressed while closed', async () => {
      const shell = await setup({ narrow: true });

      await pressEscape(shell);

      expect(document.activeElement).not.toBe(toggle(shell.element));
    });

    it('closes on navigation and moves focus to main', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      await shell.router.navigateByUrl('/missing');
      await shell.fixture.whenStable();

      expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('false');
      expect(main(shell.element).hasAttribute('inert')).toBe(false);
      expect(document.activeElement).toBe(main(shell.element));
    });

    it('is gone when the viewport becomes wide', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      shell.narrow.set(false);
      await shell.fixture.whenStable();

      expect(shell.element.querySelector('.docs-drawer-toggle')).toBeNull();
      expect(shell.element.querySelector('.docs-backdrop')).toBeNull();
      expect(main(shell.element).hasAttribute('inert')).toBe(false);
      expect(getComputedStyle(query(shell.element, 'docs-sidebar')).display).toBe('block');
    });
  });

  describe('layout', () => {
    function sidebar(element: HTMLElement): HTMLElement {
      return query(element, 'docs-sidebar');
    }

    function expectNear(actual: number, expected: number): void {
      expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);
    }

    it('stretches the body and the divider to the bottom of the shell', async () => {
      // A short page: its content alone would not fill the viewport
      const { element } = await setup({ url: '/missing' });
      const host = element.getBoundingClientRect();
      const body = query(element, '.docs-body').getBoundingClientRect();
      const content = main(element).getBoundingClientRect();
      const side = sidebar(element).getBoundingClientRect();

      expectNear(body.bottom, host.bottom);
      expectNear(content.height, body.height);
      // The sidebar stays as tall as its list and sticks; main stretches to the body's height
      expect(getComputedStyle(sidebar(element)).alignSelf).toBe('start');
      expect(getComputedStyle(sidebar(element)).position).toBe('sticky');
      expectNear(content.left, side.right);
      expect(getComputedStyle(main(element)).borderInlineStartWidth).toBe('1px');
      expect(getComputedStyle(sidebar(element)).borderInlineEndWidth).toBe('0px');
    });

    it('draws the divider on the sidebar side in RTL', async () => {
      const { element, fixture } = await setup();

      TestBed.inject(ArnConfigService).update({ direction: 'rtl' });
      await fixture.whenStable();

      expect(getComputedStyle(main(element)).borderRightWidth).toBe('1px');
      expect(getComputedStyle(main(element)).borderLeftWidth).toBe('0px');
    });

    it('has no divider in a narrow viewport', async () => {
      const { element } = await setup({ narrow: true, url: '/missing' });

      expect(getComputedStyle(main(element)).borderInlineStartWidth).toBe('0px');
      expectNear(
        query(element, '.docs-body').getBoundingClientRect().bottom,
        element.getBoundingClientRect().bottom,
      );
    });

    it('gives the open drawer at least the full height of the body, and an edge', async () => {
      const shell = await setup({ narrow: true, url: '/missing' });

      await openDrawer(shell);

      // Positioned against the body (position: relative) and at least as tall as it; a long list
      // makes it taller than a short page
      const style = getComputedStyle(sidebar(shell.element));

      expect(getComputedStyle(query(shell.element, '.docs-body')).position).toBe('relative');
      expect(style.position).toBe('absolute');
      expect(style.minBlockSize).toBe('100%');
      expect(style.borderInlineEndWidth).toBe('1px');
    });
  });

  describe('search', () => {
    function searchField(element: HTMLElement): HTMLInputElement {
      return queryAs(element, 'docs-sidebar input', HTMLInputElement);
    }

    /** Follows a section link and waits for the router (the target page loads lazily). */
    async function follow(shell: Shell, href: string): Promise<void> {
      const target = href.split('#')[0] ?? href;

      queryAs(shell.element, `${SIDEBAR_NAV} a[href="${href}"]`, HTMLAnchorElement).click();

      for (let tries = 0; tries < 20 && !shell.router.url.startsWith(target); tries++) {
        await nextTask();
      }

      await shell.fixture.whenStable();
    }

    for (const [where, url] of [
      ['on the same page', '/theming'],
      ['on another page', '/installation'],
    ] as const) {
      it(`closes the drawer and focuses the heading of a section ${where}`, async () => {
        const shell = await setup({ narrow: true, url });

        await openDrawer(shell);
        await search(shell, 'density');
        await follow(shell, '/theming#density');

        expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('false');
        expect(main(shell.element).hasAttribute('inert')).toBe(false);
        expect(document.activeElement).toBe(query(shell.element, 'h2#density'));
      });

      it(`focuses the heading of a section ${where} in a wide viewport`, async () => {
        const shell = await setup({ url });

        await search(shell, 'density');
        await follow(shell, '/theming#density');

        expect(document.activeElement).toBe(query(shell.element, 'h2#density'));
      });
    }

    it('keeps the search when the drawer closes, and focuses it when it shows no link', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      await search(shell, 'zzz');
      toggle(shell.element).click();
      await shell.fixture.whenStable();
      await openDrawer(shell);

      expect(searchField(shell.element).value).toBe('zzz');
      expect(document.activeElement).toBe(searchField(shell.element));
    });

    for (const [state, value, init, open] of [
      ['clears a search', 'density', {}, true],
      ['is left to a composing input method', 'density', { isComposing: true }, true],
      ['closes the drawer from an empty search', '', {}, false],
    ] as const) {
      it(`Escape in the search field ${state}`, async () => {
        const shell = await setup({ narrow: true });

        await openDrawer(shell);
        await search(shell, value);
        searchField(shell.element).dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init }),
        );
        await shell.fixture.whenStable();

        expect(toggle(shell.element).getAttribute('aria-expanded')).toBe(String(open));
      });
    }

    it('does not make a 320px page scroll sideways with the drawer open and a search', async () => {
      const shell = await setup({ narrow: true });

      await openDrawer(shell);
      await search(shell, 'density');

      await expectNoPageOverflow(shell.element, () => shell.fixture.whenStable());
    });
  });

  describe('accessibility', () => {
    const modes: readonly { name: string; config: ArnConfig }[] = [
      { name: 'light', config: { colorScheme: 'light' } },
      { name: 'dark', config: { colorScheme: 'dark' } },
      { name: 'RTL', config: { direction: 'rtl' } },
      { name: 'compact', config: { density: 'compact' } },
    ];

    for (const mode of modes) {
      async function setupMode(narrow: boolean): Promise<Shell> {
        const shell = await setup({ narrow });

        TestBed.inject(ArnConfigService).update(mode.config);
        await shell.fixture.whenStable();

        return shell;
      }

      it(`has no violations in ${mode.name} mode`, async () => {
        const { element } = await setupMode(false);

        await expectNoA11yViolations(element);
      });

      it(`has no violations in ${mode.name} mode with "On this page"`, async () => {
        const shell = await setup({ toc: true });

        TestBed.inject(ArnConfigService).update(mode.config);
        await shell.fixture.whenStable();

        expect(tocList(shell.element)).not.toBeNull();
        await expectNoA11yViolations(shell.element);
      });

      it(`has no violations in ${mode.name} mode with the drawer closed`, async () => {
        const { element } = await setupMode(true);

        await expectNoA11yViolations(element);
      });

      it(`has no violations in ${mode.name} mode with the drawer open`, async () => {
        const shell = await setupMode(true);

        await openDrawer(shell);

        await expectNoA11yViolations(shell.element);
      });

      it(`has no violations in ${mode.name} mode with the drawer open and a search`, async () => {
        const shell = await setupMode(true);

        await openDrawer(shell);
        await search(shell, 'density');

        await expectNoA11yViolations(shell.element);
      });
    }

    it('writes the mode to <html>, so the shell follows it', async () => {
      await setup();
      const config = TestBed.inject(ArnConfigService);

      config.update({ colorScheme: 'dark', direction: 'rtl', density: 'compact' });

      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(document.documentElement.getAttribute('dir')).toBe('rtl');
      expect(document.documentElement.getAttribute('data-density')).toBe('compact');
    });

    it('keeps the targets at least as tall as the minimum control size', async () => {
      const shell = await setup({ narrow: true });

      TestBed.inject(ArnConfigService).setDensity('compact');
      await openDrawer(shell);

      const minimum = 24;
      const targets = shell.element.querySelectorAll<HTMLElement>(
        `header a, header button, header select, ${SIDEBAR_NAV} a`,
      );

      expect(targets.length).toBe(16);

      for (const target of Array.from(targets)) {
        expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(minimum);
      }
    });
  });
});

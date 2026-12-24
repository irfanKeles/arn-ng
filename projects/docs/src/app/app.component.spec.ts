import { ViewportScroller } from '@angular/common';
import { ApplicationRef, signal, type WritableSignal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  withDisabledInitialNavigation,
  withInMemoryScrolling,
} from '@angular/router';
import { ArnConfigService, provideArn, type ArnConfig } from '@arn-ng/ui/core';
import { page, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../ui/testing/a11y';
import { luminance } from '../../../ui/testing/contrast';
import { AppComponent } from './app.component';
import { DOCS_ROUTER_SCROLLING } from './app.config';
import { routes } from './app.routes';
import { DOCS_STORAGE } from './settings/docs-storage';
import {
  DOCS_NARROW_QUERY,
  DOCS_NARROW_VIEWPORT,
  DOCS_SMOOTH_SCROLL,
  DOCS_TOC_VIEWPORT,
} from './shell/viewport';
import { nextTask, query, queryAs, resetDocument, text } from './testing/dom';
import { DOCS_MAIN_END_ID } from './toc/docs-toc.component';
import { expectNoPageOverflow } from './testing/page-overflow';

/** The sidebar; "On this page" is a second navigation landmark. */
const SIDEBAR_NAV = 'nav[aria-label="Documentation"]';

/** The test window (`browserViewport` in angular.json); specs that resize it put it back. */
const TEST_WINDOW = [800, 600] as const;

/**
 * Room for a classic vertical scroll bar, which takes width from the page at the same window
 * width. Headless Chromium draws none (measured: 0px, also with ::-webkit-scrollbar); headed
 * Chromium on Windows draws 15px (17px when styled). Firefox, macOS and Linux were not measured.
 */
const SCROLLBAR_ALLOWANCE_PX = 20;

/** The narrow breakpoint, in rem, as `DOCS_NARROW_QUERY` writes it. */
const NARROW_BELOW_REM = Number(/< (\d+)rem/.exec(DOCS_NARROW_QUERY)?.[1]);

/** The used length of a CSS expression in px, measured in the document (tokens resolved). */
function cssLength(expression: string): number {
  const probe = document.createElement('div');

  probe.style.blockSize = expression;
  document.body.append(probe);

  const length = probe.getBoundingClientRect().height;

  probe.remove();

  return length;
}

/** Waits until the router has scrolled: it schedules its scroll after a task and a frame. */
async function routerScrolled(): Promise<void> {
  await nextTask();
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

interface Shell {
  fixture: ComponentFixture<AppComponent>;
  element: HTMLElement;
  router: Router;
  narrow: WritableSignal<boolean>;
  toc: WritableSignal<boolean>;
}

describe('AppComponent', () => {
  async function setup(
    options: {
      narrow?: boolean;
      toc?: boolean;
      url?: string;
      config?: ArnConfig;
    } = {},
  ): Promise<Shell> {
    const narrow = signal(options.narrow ?? false);
    const toc = signal(options.toc ?? false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideArn({ applyToDocument: true, ...options.config }),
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

  /** Scrolls the page down by a screen or more; fails when the page is too short to scroll. */
  function scrollDown(): number {
    window.scrollTo(0, 1000);
    expect(window.scrollY).toBeGreaterThan(window.innerHeight / 2);

    return window.scrollY;
  }

  function header(element: HTMLElement): HTMLElement {
    return query(element, '.docs-header');
  }

  afterEach(() => {
    window.scrollTo(0, 0);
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

    it('lists every visible page in the sidebar, the Components overview at its heading', async () => {
      const { element } = await setup();

      expect(
        Array.from(element.querySelectorAll(`${SIDEBAR_NAV} a`)).map((link) => text(link)),
      ).toEqual([
        'Overview',
        'Installation',
        'Configuration',
        'Theming',
        'Accessibility',
        'Components',
        'Button',
        'Badge',
        'Input',
        'Input group',
        'Field',
        'Checkbox',
        'Select',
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

    it('fixes the open drawer between the header and the bottom of a scrolled page, with an edge', async () => {
      const shell = await setup({ narrow: true, url: '/theming' });
      const scrolled = scrollDown();

      await openDrawer(shell);

      const drawer = sidebar(shell.element);
      const box = drawer.getBoundingClientRect();
      const style = getComputedStyle(drawer);

      // Opening it neither scrolls the page nor leaves the drawer at the top of the document
      expect(window.scrollY).toBe(scrolled);
      expect(style.position).toBe('fixed');
      expectNear(box.top, header(shell.element).getBoundingClientRect().bottom);
      expectNear(box.bottom, window.innerHeight);
      expect(style.borderInlineEndWidth).toBe('1px');
      expect(document.activeElement).toBe(query(shell.element, `${SIDEBAR_NAV} a`));

      // A list longer than the space scrolls inside the drawer, not the page
      expect(style.overflowY).toBe('auto');
      expect(drawer.scrollHeight).toBeGreaterThan(drawer.clientHeight);
      drawer.scrollTop = drawer.scrollHeight;
      expect(drawer.scrollTop).toBeGreaterThan(0);
      expect(window.scrollY).toBe(scrolled);

      // The backdrop starts below the header too: the header stays usable
      expectNear(
        query(shell.element, '.docs-backdrop').getBoundingClientRect().top,
        header(shell.element).getBoundingClientRect().bottom,
      );
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      it(`darkens the page under the open drawer, never lightens it (${colorScheme})`, async () => {
        const shell = await setup({ narrow: true, config: { colorScheme } });

        await openDrawer(shell);

        const page = getComputedStyle(document.body).backgroundColor;
        const backdrop = getComputedStyle(query(shell.element, '.docs-backdrop')).backgroundColor;

        expect(luminance(backdrop, page)).toBeLessThanOrEqual(luminance(page));
        // Visibly darker, not a no-op
        expect(luminance(backdrop, page)).toBeLessThan(luminance(page) * 0.6);
      });
    }

    it('opens the drawer on the right in RTL', async () => {
      const shell = await setup({ narrow: true, config: { direction: 'rtl' } });

      await openDrawer(shell);

      expectNear(
        sidebar(shell.element).getBoundingClientRect().right,
        document.documentElement.clientWidth,
      );
    });

    it('does not make a 320px window scroll sideways with the drawer and its settings open', async () => {
      await page.viewport(320, 600);

      try {
        const shell = await setup({ narrow: true });

        await openDrawer(shell);

        expect(query(shell.element, 'docs-sidebar').querySelector('docs-settings')).not.toBeNull();
        expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
          document.documentElement.clientWidth,
        );

        // The four selects share one width and end together
        const selects = Array.from(sidebar(shell.element).querySelectorAll('select'), (control) =>
          control.getBoundingClientRect(),
        );

        expect(selects.length).toBe(4);

        for (const box of selects) {
          expectNear(box.width, selects[0]?.width ?? 0);
          expectNear(box.right, selects[0]?.right ?? 0);
        }

        // A search with section results stays inside the drawer
        const field = queryAs(shell.element, 'docs-sidebar input', HTMLInputElement);

        field.value = 'the';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        await shell.fixture.whenStable();

        const drawer = sidebar(shell.element);

        expect(drawer.querySelectorAll('.docs-nav-sections a').length).toBeGreaterThan(0);
        expect(drawer.scrollWidth).toBeLessThanOrEqual(drawer.clientWidth);
        expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
          document.documentElement.clientWidth,
        );
      } finally {
        await page.viewport(...TEST_WINDOW);
      }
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

  describe('header', () => {
    for (const density of ['comfortable', 'compact'] as const) {
      it(`is one row, as tall as --docs-header-height, in ${density} mode`, async () => {
        const { element } = await setup({ config: { density } });
        const items = Array.from(
          element.querySelectorAll(
            '.docs-header-inner .docs-site-name, .docs-header-inner .docs-setting',
          ),
          (item) => {
            const box = item.getBoundingClientRect();

            return box.top + box.height / 2;
          },
        );

        expect(items.length).toBe(5);
        expect(Math.max(...items) - Math.min(...items)).toBeLessThanOrEqual(1);
        expect(header(element).getBoundingClientRect().height).toBeCloseTo(
          cssLength('var(--docs-header-height)'),
          1,
        );
      });
    }

    it('sticks to the top of a scrolled page', async () => {
      const { element } = await setup({ url: '/theming' });

      scrollDown();

      expect(getComputedStyle(header(element)).position).toBe('sticky');
      expect(Math.abs(header(element).getBoundingClientRect().top)).toBeLessThanOrEqual(1);
    });

    it('centers the header content and the body at the layout width; the border spans the window', async () => {
      await page.viewport(1600, 900);

      try {
        const { element } = await setup({ toc: true });
        const layout = cssLength('var(--docs-layout-width)');
        const windowWidth = document.documentElement.clientWidth;

        expect(layout).toBe(88 * 16);

        for (const part of [query(element, '.docs-header-inner'), query(element, '.docs-body')]) {
          const box = part.getBoundingClientRect();

          expect(Math.abs(box.width - layout)).toBeLessThanOrEqual(1);
          expect(Math.abs(box.left - (windowWidth - box.right))).toBeLessThanOrEqual(1);
        }

        expect(header(element).getBoundingClientRect().width).toBe(windowWidth);
        expect(getComputedStyle(header(element)).borderBottomWidth).toBe('1px');
        // The content column keeps its width
        expect(query(element, '.docs-page').getBoundingClientRect().width).toBeLessThanOrEqual(
          48 * 16,
        );
      } finally {
        await page.viewport(...TEST_WINDOW);
      }
    });

    it('fits on one row at the narrow breakpoint with room for a scroll bar, in every setting', async () => {
      const { element, fixture } = await setup();
      const config = TestBed.inject(ArnConfigService);
      const inner = query(element, '.docs-header-inner');

      element.style.inlineSize = `calc(${String(NARROW_BELOW_REM)}rem - ${String(SCROLLBAR_ALLOWANCE_PX)}px)`;

      for (const density of ['comfortable', 'compact'] as const) {
        for (const locale of ['en-US', 'tr-TR']) {
          for (const direction of ['ltr', 'rtl'] as const) {
            config.update({ density, locale, direction });
            await fixture.whenStable();

            const centers = Array.from(
              inner.querySelectorAll('.docs-site-name, .docs-setting'),
              (item) => item.getBoundingClientRect().top + item.getBoundingClientRect().height / 2,
            );

            expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
            expect(inner.scrollWidth).toBeLessThanOrEqual(inner.clientWidth);
          }
        }
      }
    });

    it('turns narrow exactly below the breakpoint of the query', async () => {
      const breakpoint = NARROW_BELOW_REM * 16;

      try {
        await page.viewport(breakpoint, 600);
        expect(matchMedia(DOCS_NARROW_QUERY).matches).toBe(false);

        await page.viewport(breakpoint - 1, 600);
        expect(matchMedia(DOCS_NARROW_QUERY).matches).toBe(true);
      } finally {
        await page.viewport(...TEST_WINDOW);
      }
    });

    for (const narrow of [false, true]) {
      it(`renders the settings once, ${narrow ? 'in the drawer above the search' : 'in the header'}, with no duplicate ids`, async () => {
        const shell = await setup({ narrow });

        if (narrow) {
          await openDrawer(shell);
        }

        const settings = shell.element.querySelectorAll('docs-settings');
        const ids = Array.from(shell.element.querySelectorAll('[id]'), (item) => item.id);

        expect(settings.length).toBe(1);
        expect(document.querySelectorAll('#docs-setting-density').length).toBe(1);
        expect(new Set(ids).size).toBe(ids.length);

        if (narrow) {
          expect(header(shell.element).querySelector('select')).toBeNull();
          expect(
            (settings[0]?.compareDocumentPosition(query(shell.element, '[role="search"]')) ?? 0) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          ).toBeTruthy();
        } else {
          expect(header(shell.element).contains(settings[0] ?? null)).toBe(true);
        }
      });
    }
  });

  describe('components page', () => {
    it('lays four cards in a row at 1600px, wider than the other pages, with no list', async () => {
      await page.viewport(1600, 900);

      try {
        const shell = await setup({ toc: true, url: '/components' });
        const cards = Array.from(shell.element.querySelectorAll('.docs-component-card'), (card) =>
          card.getBoundingClientRect(),
        );

        expect(cards.length).toBeGreaterThanOrEqual(5);
        expect(new Set(cards.slice(0, 4).map((card) => Math.round(card.top))).size).toBe(1);
        expect(cards[4]?.top ?? 0).toBeGreaterThan(cards[0]?.bottom ?? 0);
        expect(query(shell.element, '.docs-page').getBoundingClientRect().width).toBeGreaterThan(
          48 * 16,
        );
        // One section only: no "On this page" column
        expect(shell.element.querySelector('docs-toc')).toBeNull();

        await shell.router.navigateByUrl('/button');
        await shell.fixture.whenStable();

        expect(
          query(shell.element, '.docs-page').getBoundingClientRect().width,
        ).toBeLessThanOrEqual(48 * 16);
      } finally {
        await page.viewport(...TEST_WINDOW);
      }
    });

    it('reaches the page from the Components heading in the sidebar', async () => {
      const shell = await setup();
      const link = queryAs(shell.element, `${SIDEBAR_NAV} h2 a`, HTMLAnchorElement);

      expect(text(link)).toBe('Components');

      link.click();
      await shell.fixture.whenStable();

      expect(shell.router.url).toBe('/components');
      expect(link.getAttribute('aria-current')).toBe('page');
      expect(text(query(shell.element, 'h1'))).toBe('Components');
      expect(document.title).toBe('Components · arn-ng');
    });
  });

  describe('sticky columns and the skip link on a scrolled page', () => {
    it('keeps the sidebar and the list below the header and inside the window; the sidebar scrolls on its own', async () => {
      // Short enough that the sidebar list does not fit below the header
      await page.viewport(1280, 360);

      try {
        const { element } = await setup({ toc: true, url: '/theming' });

        scrollDown();

        const headerBottom = header(element).getBoundingClientRect().bottom;
        const side = query(element, 'docs-sidebar');
        const toc = query(element, 'docs-toc');

        for (const column of [side, toc]) {
          const box = column.getBoundingClientRect();

          expect(Math.abs(box.top - headerBottom)).toBeLessThanOrEqual(1);
          expect(box.bottom).toBeLessThanOrEqual(window.innerHeight + 1);
        }

        // The list is longer than the space: it scrolls inside the sidebar, not the page
        const scrolled = window.scrollY;

        expect(side.scrollHeight).toBeGreaterThan(side.clientHeight);
        side.scrollTop = side.scrollHeight;
        expect(side.scrollTop).toBeGreaterThan(0);
        expect(window.scrollY).toBe(scrolled);

        // Its last link is then in view, below the header, and nothing covers it
        const last = Array.from(element.querySelectorAll<HTMLElement>(`${SIDEBAR_NAV} a`)).at(-1);

        if (!last) {
          throw new Error('The sidebar has no links.');
        }

        const link = last.getBoundingClientRect();

        expect(link.top).toBeGreaterThanOrEqual(headerBottom);
        expect(link.bottom).toBeLessThanOrEqual(window.innerHeight);
        expect(
          last.contains(
            document.elementFromPoint(link.left + link.width / 2, link.top + link.height / 2),
          ),
        ).toBe(true);
      } finally {
        await page.viewport(...TEST_WINDOW);
      }
    });

    for (const narrow of [false, true]) {
      it(`shows the focused skip link over the header on a scrolled page (${narrow ? 'narrow' : 'wide'})`, async () => {
        const { element } = await setup({ narrow, url: '/theming' });
        const skip = queryAs(element, '.docs-skip-link', HTMLAnchorElement);

        scrollDown();
        skip.focus();

        const box = skip.getBoundingClientRect();

        expect(box.width).toBeGreaterThan(1);
        expect(box.height).toBeGreaterThan(1);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(header(element).getBoundingClientRect().bottom);
        expect(
          skip.contains(
            document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
          ),
        ).toBe(true);
      });
    }
  });

  describe('scrolling below the sticky header', () => {
    interface BootstrappedShell {
      element: HTMLElement;
      router: Router;
      whenStable: () => Promise<void>;
    }

    let host: HTMLElement | undefined;

    /**
     * Bootstraps the shell as the app does: the router's scroller starts only in the bootstrap
     * listener, which TestBed.createComponent does not run. No initial navigation: the first one
     * is `url`, as when the page is opened with it. Scrolls instantly.
     */
    async function bootstrap(
      url: string,
      config: ArnConfig,
      toc = false,
    ): Promise<BootstrappedShell> {
      TestBed.configureTestingModule({
        providers: [
          provideRouter(
            routes,
            withInMemoryScrolling(DOCS_ROUTER_SCROLLING),
            withDisabledInitialNavigation(),
          ),
          provideArn({ applyToDocument: true, ...config }),
          { provide: DOCS_NARROW_VIEWPORT, useValue: signal(false) },
          { provide: DOCS_TOC_VIEWPORT, useValue: signal(toc) },
          { provide: DOCS_SMOOTH_SCROLL, useValue: signal(false) },
          { provide: DOCS_STORAGE, useValue: null },
        ],
      });

      const app = TestBed.inject(ApplicationRef);
      const router = TestBed.inject(Router);

      host = document.createElement('docs-root');
      document.body.append(host);
      app.bootstrap(AppComponent, host);
      await router.navigateByUrl(url);
      await app.whenStable();
      // The router's own scroll for this navigation comes later; let it land first
      await routerScrolled();

      return { element: host, router, whenStable: () => app.whenStable() };
    }

    /** Where a heading scrolled to the top must stop: below the header, plus a gap. */
    function expectedTop(element: HTMLElement): number {
      return (
        header(element).getBoundingClientRect().bottom + cssLength('calc(var(--arn-spacing) * 4)')
      );
    }

    async function expectHeadingAtTop(shell: BootstrappedShell): Promise<void> {
      await shell.whenStable();
      await routerScrolled();

      const heading = query(shell.element, 'h2#density');

      await expect
        .poll(() => Math.abs(heading.getBoundingClientRect().top - expectedTop(shell.element)))
        .toBeLessThanOrEqual(0.5);
      expect(window.scrollY).toBeGreaterThan(0);
    }

    async function followSection(shell: BootstrappedShell): Promise<void> {
      const field = queryAs(shell.element, 'docs-sidebar input', HTMLInputElement);

      field.value = 'density';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      await shell.whenStable();
      queryAs(
        shell.element,
        `${SIDEBAR_NAV} a[href="/theming#density"]`,
        HTMLAnchorElement,
      ).click();

      for (let tries = 0; tries < 20 && !shell.router.url.startsWith('/theming'); tries++) {
        await nextTask();
      }
    }

    afterEach(() => {
      host?.remove();
      host = undefined;
    });

    for (const density of ['comfortable', 'compact'] as const) {
      const config: ArnConfig = { density };

      it(`stops the heading below the header on a list click (${density}): the reference`, async () => {
        const shell = await bootstrap('/theming', config, true);

        queryAs(shell.element, 'docs-toc a[href="/theming#density"]', HTMLAnchorElement).click();

        await expectHeadingAtTop(shell);
      });

      it(`stops the heading at the same place when the page opens with the fragment (${density})`, async () => {
        const shell = await bootstrap('/theming#density', config);

        await expectHeadingAtTop(shell);
      });

      it(`stops the heading at the same place from a sidebar section link on the page (${density})`, async () => {
        const shell = await bootstrap('/theming', config);

        await followSection(shell);

        await expectHeadingAtTop(shell);
      });

      it(`stops the heading at the same place from a sidebar section link on another page (${density})`, async () => {
        const shell = await bootstrap('/button', config);

        await followSection(shell);

        await expectHeadingAtTop(shell);
      });
    }
  });

  describe('focus and the sticky header', () => {
    it('keeps the page where it is when a header control takes focus (wide)', async () => {
      const { element, fixture } = await setup({ url: '/theming' });
      const skip = queryAs(element, '.docs-skip-link', HTMLAnchorElement);
      const selects = Array.from(element.querySelectorAll('header select'));
      const scrolled = scrollDown();

      skip.focus();
      expect(window.scrollY).toBe(scrolled);

      await userEvent.tab();
      expect(document.activeElement).toBe(query(element, '.docs-site-name'));
      expect(window.scrollY).toBe(scrolled);

      for (const select of selects) {
        await userEvent.tab();
        expect(document.activeElement).toBe(select);
        expect(window.scrollY).toBe(scrolled);
      }

      // Out to the search field and back into the header
      await userEvent.tab();
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(selects.at(-1));
      expect(window.scrollY).toBe(scrolled);

      await userEvent.tab({ shift: true });
      await userEvent.tab({ shift: true });
      await userEvent.tab({ shift: true });
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(query(element, '.docs-site-name'));
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(skip);
      expect(window.scrollY).toBe(scrolled);

      await userEvent.click(queryAs(element, '#docs-setting-density', HTMLSelectElement));
      await userEvent.keyboard('{Escape}');
      await fixture.whenStable();
      expect(window.scrollY).toBe(scrolled);
    });

    it('keeps the page where it is when a header control takes focus (narrow)', async () => {
      const shell = await setup({ narrow: true, url: '/theming' });
      const skip = queryAs(shell.element, '.docs-skip-link', HTMLAnchorElement);
      const scrolled = scrollDown();

      skip.focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(toggle(shell.element));
      await userEvent.tab();
      expect(document.activeElement).toBe(query(shell.element, '.docs-site-name'));
      await userEvent.tab({ shift: true });
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(skip);
      expect(window.scrollY).toBe(scrolled);

      // A focused skip link is drawn over the start of the header: leave it before clicking
      await userEvent.tab();
      await userEvent.click(toggle(shell.element));
      await shell.fixture.whenStable();
      expect(toggle(shell.element).getAttribute('aria-expanded')).toBe('true');
      expect(window.scrollY).toBe(scrolled);
    });

    it('scrolls a control of the page out from under the header when Shift+Tab reaches it', async () => {
      const { element } = await setup({ url: '/input-group' });
      const controls = Array.from(
        main(element).querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, [tabindex="0"]',
        ),
      ).filter((control) => control.getClientRects().length > 0);
      const index = controls.findIndex(
        (control, at) =>
          at > 5 &&
          (controls[at - 1]?.getBoundingClientRect().bottom ?? Infinity) <
            control.getBoundingClientRect().top,
      );
      const previous = controls[index - 1];
      const current = controls[index];

      if (!previous || !current) {
        throw new Error('No two controls on different rows.');
      }

      current.focus();
      // The previous control goes under the header; the current one stays in view
      window.scrollBy(0, previous.getBoundingClientRect().top - 8);
      expect(previous.getBoundingClientRect().top).toBeLessThan(
        header(element).getBoundingClientRect().bottom,
      );

      await userEvent.tab({ shift: true });

      expect(document.activeElement).toBe(previous);
      expect(previous.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        header(element).getBoundingClientRect().bottom,
      );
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
      // The settings are in the drawer on a narrow viewport
      const targets = shell.element.querySelectorAll<HTMLElement>(
        `header a, header button, header select, docs-sidebar select, ${SIDEBAR_NAV} a`,
      );

      // The Components heading is a link too
      expect(targets.length).toBe(20);

      for (const target of Array.from(targets)) {
        expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(minimum);
      }
    });
  });
});

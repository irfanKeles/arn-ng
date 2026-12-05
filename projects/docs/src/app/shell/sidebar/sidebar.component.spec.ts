import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { contrastRatio } from '../../../../../ui/testing/contrast';
import type { DocsNavCategory } from '../../nav/docs-nav';
import { query, queryAs, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { A11Y_MODES } from '../../testing/render-example';
import sidebarCss from './sidebar.component.css?source' with { loader: 'text' };
import { SidebarComponent, type DocsSectionSelection } from './sidebar.component';

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class EmptyPageComponent {}

const load = (): Promise<typeof EmptyPageComponent> => Promise.resolve(EmptyPageComponent);

const FIXTURE: readonly DocsNavCategory[] = [
  {
    id: 'start',
    title: 'Start',
    icon: 'start',
    pages: [
      {
        slug: '',
        title: 'Home',
        sections: [{ id: 'status', heading: 'Status' }],
        loadComponent: load,
      },
      {
        slug: 'install',
        title: 'Install',
        sections: [
          { id: 'theme', heading: 'Add the theme' },
          { id: 'imports', heading: 'Imports' },
        ],
        loadComponent: load,
      },
    ],
  },
  { id: 'empty', title: 'Empty', icon: 'guides', pages: [] },
  {
    id: 'forms',
    title: 'Forms',
    icon: 'guides',
    pages: [
      {
        slug: 'input',
        title: 'Input',
        sections: [{ id: 'sizes', heading: 'Sizes' }],
        loadComponent: load,
      },
    ],
  },
];

/** The fixture with an overview page for Forms: its heading links there. */
const WITH_LANDING: readonly DocsNavCategory[] = FIXTURE.map((category) =>
  category.id === 'forms'
    ? {
        ...category,
        landing: { slug: 'forms', title: 'Forms', sections: [], loadComponent: load },
      }
    : category,
);

/** The shell projects the settings into the drawer this way. */
@Component({
  imports: [SidebarComponent],
  template: `<docs-sidebar [categories]="categories"
    ><p class="projected">Settings</p></docs-sidebar
  >`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ProjectingHostComponent {
  readonly categories = FIXTURE;
}

describe('SidebarComponent', () => {
  let fixture: ComponentFixture<SidebarComponent>;
  let element: HTMLElement;

  async function navigate(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
  }

  function links(): HTMLAnchorElement[] {
    return Array.from(element.querySelectorAll('a'));
  }

  function input(): HTMLInputElement {
    return queryAs(element, 'input', HTMLInputElement);
  }

  function status(): string {
    return text(query(element, '[role="status"]'));
  }

  function clearButton(): HTMLButtonElement | null {
    return element.querySelector('button');
  }

  async function search(value: string): Promise<void> {
    input().value = value;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  /** Presses Escape in the search field; whether the event reached the document. */
  async function pressEscape(init: KeyboardEventInit = {}): Promise<boolean> {
    let reached = false;
    const listener = (): void => {
      reached = true;
    };

    document.addEventListener('keydown', listener);
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init }),
    );
    document.removeEventListener('keydown', listener);
    await fixture.whenStable();

    return reached;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: EmptyPageComponent },
          { path: 'install', component: EmptyPageComponent },
          { path: 'input', component: EmptyPageComponent },
          { path: 'forms', component: EmptyPageComponent },
        ]),
        provideArn({ applyToDocument: true }),
      ],
    });

    fixture = TestBed.createComponent(SidebarComponent);
    fixture.componentRef.setInput('categories', FIXTURE);
    element = fixture.nativeElement as HTMLElement;
    await navigate('/');
  });

  afterEach(() => {
    resetDocument(document);
  });

  describe('list', () => {
    it('renders a labelled navigation landmark', () => {
      expect(query(element, 'nav').getAttribute('aria-label')).toBe('Documentation');
    });

    it('renders the pages under their category headings, without sections', () => {
      const headings = Array.from(element.querySelectorAll('h2'));
      const lists = Array.from(element.querySelectorAll('nav > ul'));

      expect(headings.map((heading) => text(heading))).toEqual(['Start', 'Forms']);
      expect(links().map((link) => text(link))).toEqual(['Home', 'Install', 'Input']);
      expect(links().map((link) => link.getAttribute('href'))).toEqual(['/', '/install', '/input']);
      expect(lists.map((list) => list.getAttribute('aria-labelledby'))).toEqual(
        headings.map((heading) => heading.id),
      );
    });

    it('does not render the heading of an empty category', () => {
      expect(element.textContent).not.toContain('Empty');
    });

    it('marks only the current page with aria-current', async () => {
      expect(links().map((link) => link.getAttribute('aria-current'))).toEqual([
        'page',
        null,
        null,
      ]);

      await navigate('/install');

      expect(links().map((link) => link.getAttribute('aria-current'))).toEqual([
        null,
        'page',
        null,
      ]);
    });

    it('follows a change of the categories', async () => {
      fixture.componentRef.setInput('categories', FIXTURE.slice(2));
      await fixture.whenStable();

      expect(links().map((link) => text(link))).toEqual(['Input']);
    });

    it('moves focus to the first link', () => {
      fixture.componentInstance.focusFirstLink();

      expect(document.activeElement).toBe(links()[0] ?? null);
    });

    it('puts projected content (the settings, in the drawer) above the search', async () => {
      const host = TestBed.createComponent(ProjectingHostComponent);

      await host.whenStable();

      const root = host.nativeElement as HTMLElement;
      const projected = query(root, 'docs-sidebar > .projected');

      expect(text(projected)).toBe('Settings');
      expect(
        projected.compareDocumentPosition(query(root, '[role="search"]')) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  describe('category icons', () => {
    function icons(): SVGElement[] {
      return Array.from(element.querySelectorAll<SVGElement>('nav h2 svg'));
    }

    function boxes(): HTMLElement[] {
      return Array.from(element.querySelectorAll<HTMLElement>('nav h2 .docs-nav-icon-box'));
    }

    /** A CSS expression as the document computes it, in px or as a color. */
    function resolve(expression: string, property: 'blockSize' | 'color'): string {
      const probe = document.createElement('div');

      probe.style[property] = expression;
      element.append(probe);

      const value =
        property === 'color'
          ? getComputedStyle(probe).color
          : String(probe.getBoundingClientRect().height);

      probe.remove();

      return value;
    }

    it('draws the icon each category names, in a box before its title, hidden from assistive technology', () => {
      const headings = Array.from(element.querySelectorAll('nav h2'));

      expect(icons().map((icon) => icon.getAttribute('data-icon'))).toEqual(['start', 'guides']);
      expect(boxes().length).toBe(2);

      for (const [index, icon] of icons().entries()) {
        expect(icon.parentElement).toBe(boxes()[index]);
        expect(boxes()[index]?.parentElement).toBe(headings[index]);
        expect(boxes()[index]?.getAttribute('aria-hidden')).toBe('true');
        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(icon.getAttribute('focusable')).toBe('false');
        expect(icon.getAttribute('stroke')).toBe('currentColor');
        expect(icon.querySelector('path')?.getAttribute('d')).toBeTruthy();
      }

      // One drawing per icon
      expect(icons()[0]?.querySelector('path')?.getAttribute('d')).not.toBe(
        icons()[1]?.querySelector('path')?.getAttribute('d'),
      );
      // Not on the page links
      expect(element.querySelectorAll('nav a svg').length).toBe(0);
    });

    it('puts the icon in a 1.625rem square box: muted fill, border, a smaller radius', () => {
      const size = 1.625 * parseFloat(getComputedStyle(document.documentElement).fontSize);

      for (const box of boxes()) {
        const rect = box.getBoundingClientRect();
        const style = getComputedStyle(box);
        const icon = box.querySelector('svg')?.getBoundingClientRect();

        expect(rect.width).toBeCloseTo(size, 1);
        expect(rect.height).toBeCloseTo(size, 1);
        expect(style.backgroundColor).toBe(resolve('var(--arn-muted)', 'color'));
        expect(style.borderTopColor).toBe(resolve('var(--arn-border)', 'color'));
        expect(style.borderTopWidth).toBe('1px');
        expect(parseFloat(style.borderTopLeftRadius)).toBeCloseTo(
          Number(resolve('calc(var(--arn-radius) * 0.7)', 'blockSize')),
          1,
        );
        // The icon is centered in it
        expect(
          Math.abs((icon?.left ?? 0) + (icon?.width ?? 0) / 2 - (rect.left + rect.width / 2)),
        ).toBeLessThanOrEqual(0.5);
      }
    });

    for (const scheme of ['light', 'dark'] as const) {
      it(`keeps the icons at 3:1 against their box in the ${scheme} scheme`, async () => {
        TestBed.inject(ArnConfigService).update({ colorScheme: scheme });
        await fixture.whenStable();

        for (const box of boxes()) {
          const icon = box.querySelector('svg');

          expect(icon).not.toBeNull();
          expect(
            contrastRatio(
              getComputedStyle(icon ?? box).color,
              getComputedStyle(box).backgroundColor,
            ),
          ).toBeGreaterThanOrEqual(3);
        }
      });
    }

    for (const direction of ['ltr', 'rtl'] as const) {
      it(`indents the page list under a line from the middle of the icon box (${direction})`, async () => {
        TestBed.inject(ArnConfigService).update({ direction });
        await fixture.whenStable();

        const lists = Array.from(element.querySelectorAll<HTMLElement>('nav > ul'));

        expect(lists.length).toBe(boxes().length);

        for (const [index, list] of lists.entries()) {
          const style = getComputedStyle(list);
          const rect = list.getBoundingClientRect();
          const box = boxes()[index]?.getBoundingClientRect();
          const line = direction === 'ltr' ? rect.left + 0.5 : rect.right - 0.5;
          const links = Array.from(list.querySelectorAll(':scope > li > a'), (link) =>
            link.getBoundingClientRect(),
          );

          expect(style.borderInlineStartWidth).toBe('1px');
          expect(style.borderInlineStartColor).toBe(resolve('var(--arn-border)', 'color'));
          expect(Math.abs(line - ((box?.left ?? 0) + (box?.width ?? 0) / 2))).toBeLessThanOrEqual(
            1,
          );

          // The links start past the line
          for (const link of links) {
            if (direction === 'ltr') {
              expect(link.left).toBeGreaterThan(line);
            } else {
              expect(link.right).toBeLessThan(line);
            }
          }
        }
      });
    }

    it('keeps a search with section results readable in a 224px sidebar, with no overflow', async () => {
      element.style.inlineSize = '224px';
      await search('the');

      const sections = element.querySelectorAll<HTMLElement>('.docs-nav-sections a');
      const background = getComputedStyle(document.body).backgroundColor;
      const minimum = parseFloat(resolve('var(--arn-text-sm)', 'blockSize'));

      expect(sections.length).toBeGreaterThan(0);
      expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);

      for (const item of element.querySelectorAll<HTMLElement>('nav a, nav .docs-nav-label')) {
        expect(item.scrollWidth).toBeLessThanOrEqual(item.clientWidth);
        expect(item.getBoundingClientRect().right).toBeLessThanOrEqual(
          element.getBoundingClientRect().right,
        );
      }

      for (const link of sections) {
        const style = getComputedStyle(link);

        expect(parseFloat(style.fontSize)).toBeGreaterThanOrEqual(minimum);
        expect(contrastRatio(style.color, background)).toBeGreaterThanOrEqual(4.5);
        // Room for a word or two per line, not a letter
        expect(link.getBoundingClientRect().width).toBeGreaterThanOrEqual(8 * 16);
      }
    });
  });

  describe('category heading link', () => {
    function headingLink(): HTMLAnchorElement | null {
      return element.querySelector<HTMLAnchorElement>('#docs-nav-forms a');
    }

    function resolveColor(expression: string): string {
      const probe = document.createElement('div');

      probe.style.color = expression;
      element.append(probe);

      const value = getComputedStyle(probe).color;

      probe.remove();

      return value;
    }

    beforeEach(async () => {
      fixture.componentRef.setInput('categories', WITH_LANDING);
      await fixture.whenStable();
    });

    it('makes the icon box and the title of a category with an overview page one link', () => {
      const heading = query(element, '#docs-nav-forms');
      const link = headingLink();

      expect(link?.getAttribute('href')).toBe('/forms');
      expect(link?.parentElement).toBe(heading);
      expect(link?.querySelector('.docs-nav-icon-box')).not.toBeNull();
      expect(text(link ?? heading)).toBe('Forms');
      // The list is still named by the heading; a category without one has no link
      expect(
        query(element, 'ul[aria-labelledby="docs-nav-forms"]').getAttribute('aria-labelledby'),
      ).toBe(heading.id);
      expect(query(element, '#docs-nav-start').querySelector('a')).toBeNull();
    });

    it('marks the overview page as the current page, keeping the heading weight', async () => {
      const heading = query(element, '#docs-nav-forms');

      await navigate('/forms');

      const link = headingLink();

      expect(link?.getAttribute('aria-current')).toBe('page');
      expect(link?.classList.contains('docs-nav-link-active')).toBe(true);
      expect(getComputedStyle(link ?? heading).backgroundColor).toBe(
        resolveColor('var(--arn-accent)'),
      );
      expect(getComputedStyle(link ?? heading).fontWeight).toBe(
        getComputedStyle(heading).fontWeight,
      );

      await navigate('/input');

      expect(headingLink()?.hasAttribute('aria-current')).toBe(false);
    });

    it('shows a hover background and the focus ring on the whole link', async () => {
      const link = headingLink();
      const previous = Array.from(element.querySelectorAll<HTMLElement>('nav a')).at(-3);

      if (!link || !previous) {
        throw new Error('Expected the heading link and the link before it.');
      }

      await userEvent.hover(link);

      // The pointer goes back out even if an assertion fails: the next test starts without hover
      try {
        expect(getComputedStyle(link).backgroundColor).toBe(resolveColor('var(--arn-accent)'));
      } finally {
        await userEvent.unhover(link);
      }

      previous.focus();
      await userEvent.tab();

      const box = link.getBoundingClientRect();
      const iconBox = query(link, '.docs-nav-icon-box').getBoundingClientRect();

      expect(document.activeElement).toBe(link);
      expect(getComputedStyle(link).outlineStyle).toBe('solid');
      expect(parseFloat(getComputedStyle(link).outlineWidth)).toBeGreaterThan(0);
      // The ring goes around the icon box too
      expect(box.left).toBeLessThan(iconBox.left);
      expect(box.right).toBeGreaterThan(iconBox.right);
    });

    it('is plain text while searching: the results are pages and sections only', async () => {
      await search('input');

      expect(query(element, '#docs-nav-forms').querySelector('a')).toBeNull();
      expect(status()).toBe(`${String(links().length)} result${links().length === 1 ? '' : 's'}`);

      await search('');

      expect(headingLink()).not.toBeNull();
    });

    for (const direction of ['ltr', 'rtl'] as const) {
      it(`keeps the icon box, and the line under it, where an unlinked heading has them (${direction})`, async () => {
        TestBed.inject(ArnConfigService).update({ direction });
        await fixture.whenStable();

        const linked = query(element, '#docs-nav-forms .docs-nav-icon-box').getBoundingClientRect();
        const plain = query(element, '#docs-nav-start .docs-nav-icon-box').getBoundingClientRect();
        const list = query(element, 'ul[aria-labelledby="docs-nav-forms"]').getBoundingClientRect();
        const line = direction === 'ltr' ? list.left + 0.5 : list.right - 0.5;

        expect(Math.abs(linked.left - plain.left)).toBeLessThanOrEqual(1);
        expect(Math.abs(line - (linked.left + linked.width / 2))).toBeLessThanOrEqual(1);
      });
    }

    for (const mode of A11Y_MODES) {
      it(`has no violations with the linked heading in ${mode.name} mode`, async () => {
        TestBed.inject(ArnConfigService).update(mode.config);
        await navigate('/forms');

        await expectNoA11yViolations(element);
      });
    }
  });

  describe('search field', () => {
    it('is a labelled search landmark above the navigation, not inside it', () => {
      const landmark = query(element, '[role="search"]');
      const label = query(landmark, 'label');

      expect(landmark.parentElement).toBe(element);
      expect(landmark.nextElementSibling).toBe(query(element, 'nav'));
      expect(query(element, 'nav').querySelector('[role="search"], input')).toBeNull();
      expect(input().type).toBe('search');
      expect(label.getAttribute('for')).toBe(input().id);
      expect(text(label)).toBe('Search the documentation');
    });

    it('has no link of its own, so the first link is still the first page', () => {
      expect(query(element, '[role="search"]').querySelector('a')).toBeNull();
    });

    it('is an arnInput (sm) as tall as the links, with the --arn-input border of at least 3:1', async () => {
      const field = input();
      const link = getComputedStyle(query(element, '.docs-nav-link'));
      /** A color expression resolved where the field is. */
      const resolve = (expression: string): string => {
        const probe = document.createElement('span');

        probe.style.color = expression;
        field.parentElement?.appendChild(probe);

        const color = getComputedStyle(probe).color;

        probe.remove();

        return color;
      };

      expect(field.classList.contains('arn-input')).toBe(true);
      expect(field.getAttribute('data-size')).toBe('sm');
      expect(getComputedStyle(field).boxSizing).toBe('border-box');
      expect(field.getBoundingClientRect().height).toBe(parseFloat(link.minBlockSize));

      for (const colorScheme of ['light', 'dark'] as const) {
        TestBed.inject(ArnConfigService).update({ colorScheme });
        await fixture.whenStable();

        const border = getComputedStyle(field).borderTopColor;
        const ratio = contrastRatio(border, resolve('var(--arn-background)'));

        expect(border).toBe(resolve('var(--arn-input)'));
        expect(`${colorScheme}: ${String(ratio >= 3)}`).toBe(`${colorScheme}: true`);
      }
    });

    it('hides the browser clear button: there is one, ours', () => {
      // getComputedStyle cannot read this pseudo-element (it returns the input's own style), so
      // the rule is checked in the stylesheet.
      const rule =
        /\.docs-search-input::-webkit-search-cancel-button\s*\{\s*appearance:\s*none;\s*\}/;

      expect(rule.test(sidebarCss)).toBe(true);
    });
  });

  describe('filtering', () => {
    it('keeps a page whose title matches as a link', async () => {
      await search('inst');

      expect(links().map((link) => [text(link), link.getAttribute('href')])).toEqual([
        ['Install', '/install'],
      ]);
      expect(Array.from(element.querySelectorAll('h2')).map((heading) => text(heading))).toEqual([
        'Start',
      ]);
    });

    it('lists matching sections under their page, linking to the fragment', async () => {
      await search('the');

      expect(links().map((link) => link.getAttribute('href'))).toEqual(['/install#theme']);
      expect(query(element, '.docs-nav-sections').closest('li')?.textContent).toContain('Install');
    });

    it('shows a page found only for its sections as a label, not a link', async () => {
      await search('sizes');

      const label = query(element, '.docs-nav-label');

      expect(label.tagName).toBe('SPAN');
      expect(label.closest('a')).toBeNull();
      expect(text(label)).toBe('Input');
      expect(getComputedStyle(label).cursor).toBe('auto');
      expect(links().map((link) => link.getAttribute('href'))).toEqual(['/input#sizes']);
    });

    it('keeps aria-current on the label of the current page', async () => {
      await navigate('/input');
      await search('sizes');

      expect(query(element, '.docs-nav-label').getAttribute('aria-current')).toBe('page');

      await navigate('/install');

      expect(query(element, '.docs-nav-label').hasAttribute('aria-current')).toBe(false);
    });

    it('announces exactly as many results as it shows links', async () => {
      for (const [value, announced, shown] of [
        ['inst', '1 result', 1],
        ['s', '4 results', 4],
        ['the', '1 result', 1],
      ] as const) {
        await search(value);

        expect(`${value}: ${status()}`).toBe(`${value}: ${announced}`);
        expect(`${value}: ${String(links().length)}`).toBe(`${value}: ${String(shown)}`);
      }
    });

    it('says so when nothing matches, and shows no link', async () => {
      await search('  zzz ');

      expect(status()).toBe('No pages or sections match “zzz”.');
      expect(links().length).toBe(0);
      expect(element.querySelectorAll('h2').length).toBe(0);
    });

    it('keeps the status region in the DOM, empty without a query', async () => {
      expect(status()).toBe('');

      await search('inst');
      await search('');

      expect(status()).toBe('');
      expect(links().length).toBe(3);
    });

    it('links only to pages of the navigation', async () => {
      await search('s');

      expect(unknownInternalLinks(element, FIXTURE)).toEqual([]);
    });
  });

  describe('clearing', () => {
    it('shows the clear button only while there is a query', async () => {
      expect(clearButton()).toBeNull();

      await search('inst');

      expect(clearButton()?.getAttribute('aria-label')).toBe('Clear search');
      expect(clearButton()?.type).toBe('button');
    });

    it('clears, shows the whole list and returns focus to the field', async () => {
      await search('inst');
      clearButton()?.click();
      await fixture.whenStable();

      expect(input().value).toBe('');
      expect(clearButton()).toBeNull();
      expect(links().length).toBe(3);
      expect(document.activeElement).toBe(input());
    });

    it('clears with Escape, which then goes no further', async () => {
      await search('inst');

      expect(await pressEscape()).toBe(false);
      expect(input().value).toBe('');
      expect(links().length).toBe(3);
    });

    it('lets Escape through with an empty field (the shell closes the drawer)', async () => {
      expect(await pressEscape()).toBe(true);
    });

    it('leaves Escape to an input method that is composing, and stops it there', async () => {
      await search('inst');

      expect(await pressEscape({ isComposing: true })).toBe(false);
      expect(input().value).toBe('inst');
      expect(links().length).toBe(1);
    });
  });

  describe('section links', () => {
    async function click(link: HTMLAnchorElement, init: MouseEventInit = {}): Promise<void> {
      // A modified click is the browser's: keep the test page where it is.
      const stay = (event: Event): void => {
        event.preventDefault();
      };

      document.addEventListener('click', stay);
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
      document.removeEventListener('click', stay);
      await fixture.whenStable();
    }

    function selections(): DocsSectionSelection[] {
      const selected: DocsSectionSelection[] = [];

      fixture.componentInstance.sectionSelected.subscribe((selection) => {
        selected.push(selection);
      });

      return selected;
    }

    it('reports a plain click with the page path and the section id', async () => {
      const selected = selections();

      await search('the');
      await click(queryAs(element, 'a', HTMLAnchorElement));

      expect(selected).toEqual([{ path: '/install', id: 'theme' }]);
    });

    it('does not report a modified click', async () => {
      const selected = selections();

      await search('the');
      await click(queryAs(element, 'a', HTMLAnchorElement), { ctrlKey: true });

      expect(selected).toEqual([]);
    });
  });

  describe('focus', () => {
    it('moves focus to the search field when the search shows no link', async () => {
      await search('zzz');
      fixture.componentInstance.focusFirstLink();

      expect(document.activeElement).toBe(input());
    });
  });

  describe('accessibility', () => {
    for (const mode of A11Y_MODES) {
      for (const [state, value] of [
        ['without a query', ''],
        ['with results', 's'],
        ['without results', 'zzz'],
      ] as const) {
        it(`has no violations in ${mode.name} mode ${state}`, async () => {
          TestBed.inject(ArnConfigService).update(mode.config);
          await search(value);

          await expectNoA11yViolations(element);
        });
      }
    }
  });
});

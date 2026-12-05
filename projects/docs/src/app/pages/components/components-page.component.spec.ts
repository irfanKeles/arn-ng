import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { contrastRatio } from '../../../../../ui/testing/contrast';
import { DOCS_NAV } from '../../nav/docs-nav';
import { query, queryAs, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import { DocsTocService } from '../../toc/docs-toc.service';
import { ComponentsPageComponent } from './components-page.component';

/** The pages that get a card: every page of the Components and Directives categories. */
const CARD_PAGES = DOCS_NAV.filter((category) =>
  ['components', 'directives'].includes(category.id),
).flatMap((category) => category.pages);

describe('ComponentsPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<ComponentsPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideArn({ applyToDocument: true }),
      ],
    });

    const fixture = TestBed.createComponent(ComponentsPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function cards(root: ParentNode): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('.docs-component-card'));
  }

  function link(card: HTMLElement): HTMLAnchorElement {
    return queryAs(card, 'h3 > a', HTMLAnchorElement);
  }

  /** A color expression as the document computes it. */
  function resolve(root: HTMLElement, expression: string): string {
    const probe = document.createElement('div');

    probe.style.color = expression;
    root.append(probe);

    const value = getComputedStyle(probe).color;

    probe.remove();

    return value;
  }

  afterEach(() => {
    resetDocument(document);
  });

  describe('data', () => {
    for (const page of CARD_PAGES) {
      it(`has a one-sentence description for /${page.slug}`, () => {
        const description = page.description ?? '';

        expect(description).toMatch(/^[A-Z].*\.$/);
        // One sentence: no full stop before the last character
        expect(description.slice(0, -1)).not.toMatch(/\.\s/);
      });
    }
  });

  describe('cards', () => {
    it('shows every component once, then Ripple under Directives', async () => {
      const { element } = await render();
      const components = DOCS_NAV.find((category) => category.id === 'components')?.pages ?? [];
      const directives = query(element, 'docs-section:has(#directives)');

      expect(cards(element).map((card) => text(link(card)))).toEqual(
        CARD_PAGES.map((page) => page.title),
      );
      expect(cards(directives).map((card) => text(link(card)))).toEqual(['Ripple']);
      expect(
        cards(element)
          .filter((card) => !directives.contains(card))
          .map((card) => text(link(card))),
      ).toEqual(components.map((page) => page.title));
    });

    it('gives each card its link, its description and a live preview of the component', async () => {
      const { element } = await render();

      for (const [index, card] of cards(element).entries()) {
        const page = CARD_PAGES[index];

        expect(link(card).getAttribute('href')).toBe(`/${page?.slug ?? ''}`);
        expect(text(query(card, '.docs-component-description'))).toBe(page?.description);
        // The template picks the preview by slug: a page without a case gets an empty box
        expect(query(card, '.docs-component-preview').children.length, page?.slug).toBe(1);
      }

      expect(element.querySelector('.docs-component-preview button.arn-button')).not.toBeNull();
      expect(element.querySelector('.docs-component-preview arn-badge')).not.toBeNull();
      expect(element.querySelector('.docs-component-preview input.arn-input')).not.toBeNull();
      expect(element.querySelector('.docs-component-preview arn-input-group')).not.toBeNull();
    });

    it('keeps the previews inert and hidden: the link is the only stop of a card', async () => {
      const { element } = await render();

      for (const card of cards(element)) {
        const preview = query(card, '.docs-component-preview');
        const focusable = Array.from(
          card.querySelectorAll<HTMLElement>('a[href], button, input, [tabindex]'),
        ).filter((candidate) => !candidate.closest('[inert]'));

        expect(preview.hasAttribute('inert')).toBe(true);
        expect(preview.getAttribute('aria-hidden')).toBe('true');
        expect(focusable).toEqual([link(card)]);
      }
    });

    it('lets the whole card follow its link, the preview included', async () => {
      const { element, fixture } = await render();
      const router = TestBed.inject(Router);
      const card = cards(element)[0];

      if (!card) {
        throw new Error('No card.');
      }

      card.scrollIntoView();

      // Whatever is pressed in the card, the preview and the description included, is the link
      const hit = (selector: string): Element | null => {
        const box = query(card, selector).getBoundingClientRect();

        return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      };

      expect(hit('.docs-component-preview')).toBe(link(card));
      expect(hit('.docs-component-description')).toBe(link(card));

      const target = hit('.docs-component-description');

      if (!(target instanceof HTMLElement)) {
        throw new Error('Nothing under the description.');
      }

      target.click();
      await fixture.whenStable();

      expect(router.url).toBe(`/${CARD_PAGES[0]?.slug ?? ''}`);
    });

    it('draws the focus ring around the card, not the link alone', async () => {
      const { element } = await render();
      const card = cards(element)[1];

      if (!card) {
        throw new Error('No card.');
      }

      link(cards(element)[0] ?? card).focus();
      await userEvent.tab();

      expect(document.activeElement).toBe(link(card));
      expect(getComputedStyle(card).outlineStyle).toBe('solid');
      expect(parseFloat(getComputedStyle(card).outlineWidth)).toBeGreaterThan(0);
      expect(getComputedStyle(link(card)).outlineStyle).toBe('none');
      expect(getComputedStyle(cards(element)[0] ?? card).outlineStyle).toBe('none');
    });

    it('shows the pointer over a card with its border', async () => {
      const { element } = await render();
      const card = cards(element)[0];

      if (!card) {
        throw new Error('No card.');
      }

      const before = getComputedStyle(card).borderTopColor;

      await userEvent.hover(card);

      // The pointer goes back out even if an assertion fails: the next test starts without hover
      try {
        expect(getComputedStyle(card).borderTopColor).toBe(resolve(element, 'var(--arn-ring)'));
        expect(getComputedStyle(card).borderTopColor).not.toBe(before);
        expect(getComputedStyle(link(card)).textDecorationLine).toBe('underline');
      } finally {
        await userEvent.unhover(card);
      }
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      it(`colors the card, the preview box and the description (${colorScheme})`, async () => {
        const { element, fixture } = await render();

        TestBed.inject(ArnConfigService).update({ colorScheme });
        await fixture.whenStable();

        for (const card of cards(element)) {
          const background = getComputedStyle(card).backgroundColor;
          const description = query(card, '.docs-component-description');

          expect(background).toBe(
            resolve(element, colorScheme === 'light' ? 'var(--arn-muted)' : 'var(--arn-card)'),
          );
          expect(getComputedStyle(query(card, '.docs-component-preview')).backgroundColor).toBe(
            resolve(element, 'var(--arn-background)'),
          );
          expect(
            contrastRatio(getComputedStyle(description).color, background),
          ).toBeGreaterThanOrEqual(4.5);
          expect(
            contrastRatio(getComputedStyle(link(card)).color, background),
          ).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  });

  describe('headings', () => {
    it('names the cards with a hidden h2, outside "On this page"; the cards are h3', async () => {
      const { element } = await render();
      const headings = Array.from(element.querySelectorAll('h1, h2, h3'), (heading) => ({
        level: heading.tagName,
        text: text(heading),
      }));
      const hidden = query(element, 'h2.docs-visually-hidden');

      expect(headings[0]).toEqual({ level: 'H1', text: 'Components' });
      expect(headings[1]).toEqual({ level: 'H2', text: 'All components' });
      expect(headings.filter((heading) => heading.level === 'H2').map((h) => h.text)).toEqual([
        'All components',
        'Directives',
      ]);
      expect(headings.filter((heading) => heading.level === 'H3').length).toBe(CARD_PAGES.length);
      expect(hidden.closest('docs-section')).toBeNull();
      expect(hidden.getBoundingClientRect().width).toBeLessThanOrEqual(1);
      expect(
        TestBed.inject(DocsTocService)
          .sections()
          .map((section) => section.id()),
      ).toEqual(['directives']);
    });
  });

  describe('layout', () => {
    it('uses the width of its container, past the 48rem of the other pages', async () => {
      const { element, fixture } = await render();
      const wide = document.createElement('div');

      wide.style.inlineSize = '1100px';
      element.before(wide);
      wide.append(element);
      await fixture.whenStable();

      expect(element.getBoundingClientRect().width).toBe(1100);

      wide.remove();
    });

    for (const width of [1100, 320]) {
      it(`keeps every preview inside its box in a ${String(width)}px page`, async () => {
        const { element, fixture } = await render();
        const container = document.createElement('div');

        container.style.inlineSize = `${String(width)}px`;
        element.before(container);
        container.append(element);
        await fixture.whenStable();

        for (const card of cards(element)) {
          const box = query(card, '.docs-component-preview');
          const inner = box.getBoundingClientRect();

          // The box clips: what does not fit would be cut, so nothing may stick out of it
          expect(box.scrollWidth, text(link(card))).toBeLessThanOrEqual(box.clientWidth);

          for (const child of Array.from(box.querySelectorAll('*'))) {
            const rect = child.getBoundingClientRect();

            expect(rect.left, text(link(card))).toBeGreaterThanOrEqual(inner.left);
            expect(rect.right, text(link(card))).toBeLessThanOrEqual(inner.right);
          }
        }

        container.remove();
      });
    }

    it('puts one card per row in a 320px page, without sideways scrolling', async () => {
      const { element, fixture } = await render();
      const settle = (): Promise<void> => fixture.whenStable();
      const narrow = document.createElement('div');

      narrow.style.inlineSize = '320px';
      element.before(narrow);
      narrow.append(element);
      await settle();

      const lefts = new Set(cards(element).map((card) => card.getBoundingClientRect().left));

      expect(lefts.size).toBe(1);

      element.remove();
      narrow.remove();
      document.body.append(element);
      await expectNoPageOverflow(element, settle);
    });
  });

  it('links only to pages that exist', async () => {
    const { element } = await render();

    expect(unknownInternalLinks(element)).toEqual([]);
  });

  describe('accessibility', () => {
    for (const mode of A11Y_MODES) {
      it(`has no violations in ${mode.name} mode`, async () => {
        const { element, fixture } = await render();

        TestBed.inject(ArnConfigService).update(mode.config);
        await fixture.whenStable();

        await expectNoA11yViolations(element);
      });
    }
  });
});

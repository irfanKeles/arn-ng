import { routes } from '../app.routes';
import {
  buildRoutes,
  DOCS_NAV,
  pageTitle,
  routedPages,
  visibleCategories,
  type DocsNavCategory,
} from './docs-nav';

class FirstPage {
  readonly name = 'first';
}
class SecondPage {
  readonly name = 'second';
}

const FIXTURE: readonly DocsNavCategory[] = [
  {
    id: 'guides',
    title: 'Guides',
    icon: 'guides',
    pages: [
      {
        slug: 'first',
        title: 'First',
        sections: [],
        loadComponent: () => Promise.resolve(FirstPage),
      },
      {
        slug: 'second',
        title: 'Second',
        sections: [],
        loadComponent: () => Promise.resolve(SecondPage),
      },
    ],
  },
  { id: 'empty', title: 'Empty', icon: 'guides', pages: [] },
];

describe('docs nav', () => {
  // Every page with a route: the landing pages too
  const pages = routedPages(DOCS_NAV);

  it('has unique slugs', () => {
    const slugs = pages.map((page) => page.slug);

    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('has unique category ids', () => {
    const ids = DOCS_NAV.map((category) => category.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has exactly one route for every slug', () => {
    for (const page of pages) {
      expect(routes.filter((route) => route.path === page.slug).length).toBe(1);
    }
  });

  it('resolves the component of every page', async () => {
    for (const page of pages) {
      expect(typeof (await page.loadComponent())).toBe('function');
    }
  });

  it('lists no empty category', () => {
    expect(DOCS_NAV.length).toBeGreaterThan(0);
    expect(visibleCategories(DOCS_NAV)).toEqual(DOCS_NAV);
  });

  it('ends with the not-found route', () => {
    expect(routes.at(-1)?.path).toBe('**');
    expect(routes.at(-1)?.title).toBe(pageTitle('Page not found'));
  });

  it('drops a category that has no pages', () => {
    expect(visibleCategories(FIXTURE).map((category) => category.id)).toEqual(['guides']);
  });

  it('builds one lazy route per page', async () => {
    const built = buildRoutes(FIXTURE);

    expect(built.map((route) => route.path)).toEqual(['first', 'second']);
    expect(built.map((route) => route.title)).toEqual(['First · arn-ng', 'Second · arn-ng']);
    expect(built.every((route) => route.pathMatch === 'full')).toBe(true);
    expect(await built[1]?.loadComponent?.()).toBe(SecondPage);
  });

  it('routes a landing page before the pages of its category', () => {
    const landing = {
      slug: 'guides',
      title: 'Guides',
      sections: [],
      loadComponent: () => Promise.resolve(FirstPage),
    };
    const nav = [{ ...FIXTURE[0], landing } as DocsNavCategory];

    expect(routedPages(nav).map((page) => page.slug)).toEqual(['guides', 'first', 'second']);
    expect(buildRoutes(nav).map((route) => route.title)).toEqual([
      'Guides · arn-ng',
      'First · arn-ng',
      'Second · arn-ng',
    ]);
  });

  it('gives Components a landing page at /components, its pages a description each', () => {
    const components = DOCS_NAV.find((category) => category.id === 'components');

    expect(components?.landing?.slug).toBe('components');
    expect(DOCS_NAV.filter((category) => category.landing).length).toBe(1);

    for (const page of components?.pages ?? []) {
      expect(page.description?.length ?? 0).toBeGreaterThan(0);
    }
  });
});

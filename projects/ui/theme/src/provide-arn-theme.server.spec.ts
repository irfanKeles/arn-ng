import {
  CSP_NONCE,
  DOCUMENT,
  Injector,
  PLATFORM_ID,
  provideZonelessChangeDetection,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ArnPreset } from './preset.types';
import { provideArnTheme, THEME_ATTRIBUTE } from './provide-arn-theme';

/*
 * A stand-in for server rendering: @angular/platform-server is not installed, so the provider runs
 * against a separate Document with PLATFORM_ID 'server', and its serialized HTML is then parsed
 * into a new Document for the browser run (what hydration finds). A real SSR run is open (ROADMAP,
 * 0.1.0 SSR item).
 */
describe('provideArnTheme: server and browser (simulated)', () => {
  const preset: ArnPreset = {
    semantic: { primary: 'rgb(255, 0, 0)' },
    extend: { x: '</style><script>alert(1)</script>' },
  };

  function run(doc: Document, platform: 'server' | 'browser', nonce: string | null): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideArnTheme(preset),
        { provide: DOCUMENT, useValue: doc },
        { provide: PLATFORM_ID, useValue: platform },
        { provide: CSP_NONCE, useValue: nonce },
      ],
    });
    TestBed.inject(Injector);
  }

  const styles = (doc: Document): Element[] =>
    Array.from(doc.head.querySelectorAll(`style[${THEME_ATTRIBUTE}]`));

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('the server output has the element with its nonce, and no </style> from a value', () => {
    const server = document.implementation.createHTMLDocument('ssr');

    run(server, 'server', 'n0nce');

    const html = server.documentElement.outerHTML;

    expect(html).toContain(`<style ${THEME_ATTRIBUTE}="" nonce="n0nce">`);
    expect(html.match(/<\/style>/g)?.length).toBe(1);
    expect(html).not.toContain('<script');
    expect(html).toContain('--arn-primary: rgb(255, 0, 0);');
  });

  it('the browser reuses the element the server wrote; it adds no second one', () => {
    const server = document.implementation.createHTMLDocument('ssr');

    run(server, 'server', 'n0nce');

    const browser = new DOMParser().parseFromString(
      `<!doctype html>${server.documentElement.outerHTML}`,
      'text/html',
    );
    const [rendered] = styles(browser);

    run(browser, 'browser', 'n0nce');

    expect(styles(browser).length).toBe(1);
    expect(styles(browser)[0]).toBe(rendered);
    expect(rendered?.getAttribute('nonce')).toBe('n0nce');
  });

  it('the element leaves the document when the application is destroyed', () => {
    const server = document.implementation.createHTMLDocument('ssr');

    run(server, 'server', null);
    expect(styles(server).length).toBe(1);

    TestBed.resetTestingModule();

    expect(styles(server)).toEqual([]);
  });
});

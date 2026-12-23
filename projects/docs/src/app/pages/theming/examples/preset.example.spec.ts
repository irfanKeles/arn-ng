import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resolveColor } from '../../../../../../ui/testing/pixel';
import { query, queryAs, resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { ThemingPresetExampleComponent } from './preset.example';

@Component({ template: '<p>Another page</p>', changeDetection: ChangeDetectionStrategy.OnPush })
class OtherPage {}

describe('ThemingPresetExampleComponent', () => {
  const styles = (): Element[] => Array.from(document.querySelectorAll('style[data-arn-theme]'));
  const primary = (): string => resolveColor('var(--arn-primary)', document.body);
  const toggle = (element: HTMLElement): HTMLButtonElement =>
    queryAs(element, 'button[aria-pressed]', HTMLButtonElement);

  afterEach(() => {
    resetDocument(document);
  });

  async function click(
    fixture: { whenStable: () => Promise<unknown> },
    element: HTMLElement,
  ): Promise<void> {
    toggle(element).click();
    await fixture.whenStable();
  }

  it('changes nothing until the preset is applied', async () => {
    const before = primary();
    const { element } = await renderExample(ThemingPresetExampleComponent);

    expect(styles()).toEqual([]);
    expect(primary()).toBe(before);
    expect(toggle(element).getAttribute('aria-pressed')).toBe('false');
    expect(query(element, 'output').textContent.trim()).toBe('1000');
  });

  it('applies the brand, the extend token and the z-index, then removes them', async () => {
    const before = primary();
    const { fixture, element } = await renderExample(ThemingPresetExampleComponent, {
      colorScheme: 'light',
    });

    await click(fixture, element);

    expect(styles().length).toBe(1);
    expect(toggle(element).getAttribute('aria-pressed')).toBe('true');
    expect(primary()).toBe(resolveColor('oklch(48% 0.2 265deg)', document.body));
    expect(getComputedStyle(query(element, 'arn-badge')).backgroundColor).toBe(
      resolveColor('oklch(50% 0.17 40deg)', document.body),
    );
    expect(query(element, 'output').textContent.trim()).toBe('1200');

    await click(fixture, element);

    expect(styles()).toEqual([]);
    expect(primary()).toBe(before);
    expect(query(element, 'output').textContent.trim()).toBe('1000');
  });

  it('apply, remove, apply: one element', async () => {
    const { fixture, element } = await renderExample(ThemingPresetExampleComponent);

    await click(fixture, element);
    await click(fixture, element);
    await click(fixture, element);

    expect(styles().length).toBe(1);
  });

  it('removes the preset when the example is destroyed', async () => {
    const before = primary();
    const { fixture, element } = await renderExample(ThemingPresetExampleComponent);

    await click(fixture, element);
    fixture.destroy();

    expect(styles()).toEqual([]);
    expect(primary()).toBe(before);
  });

  it('removes the preset when the reader leaves the page', async () => {
    const before = primary();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'theming', component: ThemingPresetExampleComponent },
          { path: 'other', component: OtherPage },
        ]),
      ],
    });

    const harness = await RouterTestingHarness.create('/theming');

    await click(harness.fixture, harness.routeNativeElement ?? document.body);
    expect(styles().length).toBe(1);

    await harness.navigateByUrl('/other');

    expect(styles()).toEqual([]);
    expect(primary()).toBe(before);
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode, with the preset applied`, async () => {
      const { fixture, element } = await renderExample(ThemingPresetExampleComponent, mode.config);

      await click(fixture, element);
      await expectNoA11yViolations(element);
    });
  }
});

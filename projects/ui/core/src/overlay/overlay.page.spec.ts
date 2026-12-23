import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { defineArnPreset, provideArnTheme } from '@arn-ng/ui/theme';
import {
  at,
  NestedContent,
  overlayBackdrops,
  overlayContainer,
  overlayHosts,
  overlayProbes,
  OverlayTrigger,
  resetOverlayProbes,
  settle,
} from '../../../testing/overlay';

@Component({
  imports: [OverlayTrigger],
  template: '<arn-overlay-trigger />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly trigger = viewChild.required(OverlayTrigger);
}

/*
 * The overlays against the page: --arn-z-overlay on the CDK overlay container (decisions 2026-12,
 * "TypeScript tema preset"). A fixed header at 1100 sits above the default container (1000).
 */
describe('ArnOverlayService: against the page (--arn-z-overlay)', () => {
  let fixture: ComponentFixture<Host>;
  let header: HTMLElement;

  function render(): OverlayTrigger {
    resetOverlayProbes();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    return fixture.componentInstance.trigger();
  }

  beforeEach(() => {
    header = document.createElement('header');
    header.style.cssText =
      'position: fixed; inset-block-start: 0; inset-inline: 0; block-size: 80px; z-index: 1100;';
    document.body.append(header);
  });

  afterEach(() => {
    fixture.destroy();
    header.remove();
    expect(overlayContainer().childElementCount).toBe(0);
  });

  /** What is on top at a point of the header. */
  const topAt = (): Element | null => document.elementFromPoint(40, 40);

  it('by default the container is at 1000 and a modal stays under the fixed header', () => {
    render().open('modal');

    expect(getComputedStyle(overlayContainer()).zIndex).toBe('1000');
    expect(topAt()).toBe(header);
  });

  it('with zIndex.overlay 1200 the modal backdrop is above the fixed header', () => {
    TestBed.configureTestingModule({
      providers: [provideArnTheme(defineArnPreset({ zIndex: { overlay: 1200 } }))],
    });
    render().open('modal');

    expect(getComputedStyle(overlayContainer()).zIndex).toBe('1200');
    expect(topAt()).toBe(at(overlayBackdrops(), 0));
  });

  it('with zIndex.overlay 1200 a dropdown opened inside a modal is still raised to the modal', async () => {
    TestBed.configureTestingModule({
      providers: [provideArnTheme(defineArnPreset({ zIndex: { overlay: 1200 } }))],
    });

    const trigger = render();

    trigger.open('modal', {}, NestedContent);
    await settle(fixture);

    const inner = overlayProbes.triggers.at(-1);

    if (!inner || inner === trigger) {
      throw new Error('No trigger inside the modal');
    }

    inner.open('dropdown');

    const [modal, dropdown] = [at(overlayHosts(), 0), at(overlayHosts(), 1)];

    expect(getComputedStyle(modal).zIndex).toBe('1200');
    expect(getComputedStyle(dropdown).zIndex).toBe('1200');
    expect(modal.compareDocumentPosition(dropdown)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});

describe('ArnOverlayService: the container rule against other stylesheets', () => {
  let fixture: ComponentFixture<Host>;
  const added: HTMLStyleElement[] = [];

  function addStyle(css: string): void {
    const style = document.createElement('style');

    style.textContent = css;
    document.head.append(style);
    added.push(style);
  }

  beforeEach(() => {
    resetOverlayProbes();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    // The first open adds the CDK styles (@layer cdk-overlay, z-index 1000)
    fixture.componentInstance.trigger().open('modal');
  });

  afterEach(() => {
    fixture.destroy();
    added.splice(0).forEach((style) => {
      style.remove();
    });
    document.documentElement.style.removeProperty('--arn-z-overlay');
  });

  const zIndex = (): string => getComputedStyle(overlayContainer()).zIndex;

  it("the unlayered :where() rule wins over CDK's layered z-index and follows the token", () => {
    document.documentElement.style.setProperty('--arn-z-overlay', '1500');

    expect(zIndex()).toBe('1500');
  });

  it('an unlayered .cdk-overlay-container rule of the application wins over the token', () => {
    document.documentElement.style.setProperty('--arn-z-overlay', '1500');
    addStyle('.cdk-overlay-container { z-index: 3000; }');

    expect(zIndex()).toBe('3000');
  });

  it('known limit: overlay-prebuilt.css (unlayered, one class) wins too, so the token has no effect', () => {
    document.documentElement.style.setProperty('--arn-z-overlay', '1500');
    // The rule as overlay-prebuilt.css writes it
    addStyle('.cdk-overlay-container { position: fixed; z-index: 1000; }');

    expect(zIndex()).toBe('1000');
  });
});

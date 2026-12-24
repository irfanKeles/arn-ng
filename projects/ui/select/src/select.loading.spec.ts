import { TestBed } from '@angular/core/testing';
import { ARN_MESSAGES_TR } from '@arn-ng/ui/locales/tr';
import { provideArn } from '@arn-ng/ui/core';
import { expectNoA11yViolations } from '../../testing/a11y';
import { emulateReducedMotion } from '../../testing/browser';
import { contrastRatio } from '../../testing/contrast';
import { resolveColor } from '../../testing/pixel';
import { COMPONENT_CSS, THEME_CSS } from '../../testing/sources';
import { runPreset } from '../../theme/src/preset.testing';
import {
  active,
  cleanup,
  click,
  css,
  el,
  field,
  find,
  type Fixture,
  FRUITS,
  get,
  labels,
  make,
  openByKey,
  page,
  panel,
  press,
  settle,
  text,
  textOf,
  trigger,
} from './select.testing';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const CLOSED = '.arn-select-trigger .arn-select-spinner';
const OPEN = '.arn-select-status .arn-select-spinner';
const ARROW = '.arn-select-trigger .arn-select-icon';

/** The layout box: getBoundingClientRect() of a turning element is that of its rotated corners. */
function place(selector: string): number[] {
  const element = get(selector);

  element.style.animation = 'none';

  const { left, top, width, height } = element.getBoundingClientRect();

  element.style.animation = '';

  return [left, top, width, height];
}

async function setLoading(fixture: Fixture, loading: boolean): Promise<void> {
  fixture.componentInstance.loading.set(loading);
  await settle(fixture);
}

describe('ArnSelect loading', () => {
  beforeEach(() => {
    css(THEME_CSS);
  });

  afterEach(cleanup);

  describe('closed', () => {
    for (const direction of ['ltr', 'rtl']) {
      it(`${direction}: the spinner is where the arrow was, in every size; nothing moves`, async () => {
        const fixture = await make(
          `<div dir="${direction}" style="inline-size: 200px">${el(
            '[(value)]="value" clearable [size]="size()"',
          )}</div>`,
          (host) => {
            host.value.set('b');
          },
        );

        for (const size of SIZES) {
          fixture.componentInstance.size.set(size);
          await setLoading(fixture, false);

          const parts = ['.arn-select-trigger', '.arn-select-value', '.arn-select-clear'];
          const before = [...parts, ARROW].map(place);

          expect(find(CLOSED)).toBeNull();
          await setLoading(fixture, true);
          expect(find(ARROW)).toBeNull();
          expect([...parts, CLOSED].map(place)).toEqual(before);

          const spinner = get(CLOSED).getBoundingClientRect();
          const clear = get('.arn-select-clear svg').getBoundingClientRect();
          const gap = direction === 'ltr' ? spinner.left - clear.right : clear.left - spinner.right;

          expect(gap).toBeGreaterThanOrEqual(0);
          await setLoading(fixture, false);
          expect(find(CLOSED)).toBeNull();
          expect([...parts, ARROW].map(place)).toEqual(before);
        }
      });
    }

    it('disabled and read-only show it too', async () => {
      await make(el('disabled') + el('readonly variant="filled"'), (host) => {
        host.loading.set(true);
      });
      expect(page().querySelectorAll(CLOSED)).toHaveLength(2);
      expect(find(ARROW)).toBeNull();
    });
  });

  describe('panel', () => {
    for (const direction of ['ltr', 'rtl']) {
      it(`${direction}: the same spinner before the text`, async () => {
        const fixture = await make(
          `<div arnConfig direction="${direction}">${el()}</div>`,
          (host) => {
            host.options.set([]);
            host.loading.set(true);
          },
        );

        await click(fixture, trigger());
        expect(textOf(get('.arn-select-status'))).toBe('Loading…');

        const spinner = get(OPEN).getBoundingClientRect();
        const label = get('.arn-select-status span').getBoundingClientRect();

        expect(get(OPEN).innerHTML).toBe(get(CLOSED).innerHTML);
        expect(direction === 'ltr' ? spinner.right : label.right).toBeLessThan(
          direction === 'ltr' ? label.left : spinner.left,
        );
        expect(place(OPEN).slice(2)).toEqual([16, 16]);
      });
    }

    it('none next to "No options", and it is gone with the loading', async () => {
      const fixture = await make(el(), (host) => {
        host.options.set([]);
        host.loading.set(true);
      });

      await click(fixture, trigger());
      expect(find(OPEN)).not.toBeNull();
      await setLoading(fixture, false);
      expect(textOf(get('.arn-select-status'))).toBe('No options');
      expect(find('.arn-select-spinner')).toBeNull();
    });
  });

  it('the drawing and the motion of the badge: 1s a turn, 3s under reduced motion', async () => {
    const fixture = await make(el(), (host) => {
      host.loading.set(true);
    });

    await click(fixture, trigger());

    const motion = (): string[] =>
      [CLOSED, OPEN].map((selector) => {
        const style = getComputedStyle(get(selector));

        return `${style.animationName} ${style.animationDuration} ${style.animationTimingFunction} ${style.animationIterationCount}`;
      });
    const turning = (duration: string): string[] =>
      Array.from({ length: 2 }, () => `arn-select-spin ${duration} linear infinite`);

    expect(get(`${CLOSED} path`).getAttribute('d')).toBe('M21 12a9 9 0 1 1-6.22-8.56');
    expect(motion()).toEqual(turning('1s'));
    await emulateReducedMotion(true);

    try {
      expect(motion()).toEqual(turning('3s'));
      css(':root { --arn-select-spinner-duration: 2s }');
      expect(motion()).toEqual(turning('6s'));
    } finally {
      await emulateReducedMotion(false);
    }

    expect(motion()).toEqual(turning('2s'));
    expect(COMPONENT_CSS['select']).toContain('@keyframes arn-select-spin');
  });

  it('a preset writes the duration', () => {
    const { tokens, warnings } = runPreset({ components: { select: { spinnerDuration: '2s' } } });

    expect(warnings).toEqual([]);
    expect(Object.fromEntries(tokens)).toEqual({ '--arn-select-spinner-duration': '2s' });
  });

  describe('for a screen reader', () => {
    it('the trigger has the loading text, hidden from view; the spinners are aria-hidden', async () => {
      const fixture = await make(
        `<arn-field><label arnFieldLabel>Fruit</label>${el()}</arn-field>`,
        (host) => {
          host.value.set('b');
        },
      );

      expect(textOf(trigger())).toBe('Banana');
      await setLoading(fixture, true);

      const hidden = get('.arn-select-trigger .arn-select-loading');
      const { width, height } = hidden.getBoundingClientRect();

      expect(text()).toBe('Banana');
      expect(textOf(hidden)).toBe('Loading…');
      expect([width, height, getComputedStyle(hidden).clipPath]).toEqual([1, 1, 'inset(50%)']);
      // Not aria-busy (ignored, or hides the content), not aria-describedby (the arn-field's)
      expect(trigger().hasAttribute('aria-busy')).toBe(false);
      expect(trigger().hasAttribute('aria-describedby')).toBe(false);
      await click(fixture, trigger());
      expect(
        Array.from(page().querySelectorAll('.arn-select-spinner'), (spinner) =>
          spinner.getAttribute('aria-hidden'),
        ),
      ).toEqual(['true', 'true']);
      await setLoading(fixture, false);
      expect(find('.arn-select-loading')).toBeNull();
    });

    it('in the language of the messages', async () => {
      TestBed.configureTestingModule({
        providers: [provideArn({ locale: 'tr-TR', messages: ARN_MESSAGES_TR })],
      });
      await make(el(), (host) => {
        host.loading.set(true);
      });
      expect(textOf(get('.arn-select-loading'))).toBe('Yükleniyor…');
    });

    it('axe: closed and open, with a value and without', async () => {
      const fixture = await make(field(el('[(value)]="value" clearable')), (host) => {
        host.loading.set(true);
      });
      const clean = (): Promise<void> =>
        expectNoA11yViolations(page().body, {
          rules: {
            'page-has-heading-one': { enabled: false },
            'landmark-one-main': { enabled: false },
          },
        });

      await clean();
      fixture.componentInstance.value.set('b');
      await settle(fixture);
      await clean();
      await click(fixture, trigger());
      expect(panel()).not.toBeNull();
      await clean();
    });
  });

  it('opens, keeps the value and works with the keyboard as without it', async () => {
    const fixture = await make(el(), (host) => {
      host.value.set('b');
      host.loading.set(true);
    });

    await openByKey(fixture);
    expect(labels()).toHaveLength(FRUITS.length);
    expect(active()).toBe('Banana');
    await press(fixture, '{Escape}');
    expect(text()).toBe('Banana');
    await press(fixture, 'c{Enter}');
    expect(fixture.componentInstance.value()).toBe('c');
    expect(text()).toBe('Cherry');
  });

  for (const scheme of ['light', 'dark']) {
    it(`contrast, ${scheme}: 3:1 or more on the outline, filled, read-only and panel fill`, async () => {
      const fixture = await make(
        `<div class="${scheme}" style="background: var(--arn-background)">${[
          'class="plain"',
          'variant="filled"',
          'readonly',
        ]
          .map((attributes) => el(attributes))
          .join('')}</div>`,
        (host) => {
          host.loading.set(true);
        },
      );
      const section = get(`.${scheme}`);
      const surfaces = ['var(--arn-background)', 'var(--arn-muted)', 'var(--arn-muted)'];
      const strokes = Array.from(
        page().querySelectorAll(CLOSED),
        (spinner) => getComputedStyle(spinner).stroke,
      );

      expect(strokes).toHaveLength(3);
      strokes.forEach((stroke, index) => {
        const ratio = contrastRatio(stroke, resolveColor(surfaces[index] ?? '', section));

        expect(ratio).toBeGreaterThanOrEqual(3);
      });
      await click(fixture, trigger());
      expect(
        contrastRatio(
          getComputedStyle(get(OPEN)).stroke,
          getComputedStyle(get('.arn-select-panel')).backgroundColor,
        ),
      ).toBeGreaterThanOrEqual(3);
    });
  }
});

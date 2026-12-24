import {
  ChangeDetectionStrategy,
  Component,
  createEnvironmentInjector,
  DestroyRef,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  signal,
} from '@angular/core';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnButton } from '@arn-ng/ui/button';
import { defineArnPreset, provideArnTheme, type ArnPreset } from '@arn-ng/ui/theme';

/** The brand: one color per scheme, the ring follows it. */
const brand: ArnPreset = {
  semantic: {
    primary: { light: 'oklch(48% 0.2 265deg)', dark: 'oklch(75% 0.14 265deg)' },
    primaryForeground: { light: 'var(--arn-white)', dark: 'var(--arn-neutral-950)' },
    ring: '{primary}',
  },
};

/** A token of the application, --app-brand-accent, and a badge that uses it. */
const accent: ArnPreset = {
  extend: {
    brand: { accent: { light: 'oklch(50% 0.17 40deg)', dark: 'oklch(80% 0.13 60deg)' } },
  },
  components: {
    badge: {
      primary: {
        color: '{brand.accent}',
        fg: { light: 'var(--arn-white)', dark: 'var(--arn-neutral-950)' },
      },
    },
  },
};

/** The overlays above a fixed header at 1100. */
const layers: ArnPreset = { zIndex: { overlay: 1200 } };

export const PRESET = defineArnPreset(brand, accent, layers);

@Component({
  selector: 'docs-theming-preset-example',
  imports: [ArnBadge, ArnButton],
  templateUrl: './preset.example.html',
  styleUrl: './preset.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemingPresetExampleComponent {
  private readonly parent = inject(EnvironmentInjector);
  private readonly doc = inject(DOCUMENT);
  // An application calls provideArnTheme once in app.config.ts. Here it lives in an injector of
  // its own, so the page can turn it on and off; leaving the page removes it too.
  private theme: EnvironmentInjector | null = null;

  protected readonly applied = signal(false);
  protected readonly overlayZ = signal(this.readOverlayZ());

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.theme?.destroy();
    });
  }

  protected toggle(): void {
    if (this.theme) {
      this.theme.destroy();
      this.theme = null;
    } else {
      this.theme = createEnvironmentInjector([provideArnTheme(PRESET)], this.parent);
    }

    this.applied.set(this.theme !== null);
    this.overlayZ.set(this.readOverlayZ());
  }

  private readOverlayZ(): string {
    const view = this.doc.defaultView;

    return view
      ? view.getComputedStyle(this.doc.documentElement).getPropertyValue('--arn-z-overlay').trim()
      : '';
  }
}

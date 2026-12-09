import { ChangeDetectionStrategy, Component, input, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnConfigDirective } from './config.directive';
import { ArnConfigService } from './config.service';
import type {
  ArnButtonVariant,
  ArnComponentDefaults,
  ArnRootConfig,
  ArnSize,
} from './config.types';
import { injectArnConfig, injectArnDefault } from './inject-arn-config';
import { provideArn } from './provide-arn';

/**
 * Mimics ArnButton: its own `size` and `variant` inputs, read through the component defaults.
 * The values used below differ from the library default (md, default) and from the global size.
 */
@Component({
  selector: 'arn-defaults-probe',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Probe {
  readonly size = input<ArnSize>();
  readonly variant = input<ArnButtonVariant>();
  readonly config = injectArnConfig();
  readonly resolvedSize = injectArnDefault('button', 'size', this.size);
  readonly resolvedVariant = injectArnDefault('button', 'variant', this.variant);
}

@Component({
  imports: [ArnConfigDirective, Probe],
  templateUrl: './config.defaults.spec.host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly outerSize = signal<ArnSize | undefined>(undefined);
  readonly outerDefaults = signal<ArnComponentDefaults | undefined>(undefined);
  readonly innerSize = signal<ArnSize | undefined>(undefined);
  readonly innerDefaults = signal<ArnComponentDefaults | undefined>(undefined);
  readonly ownSize = signal<ArnSize | undefined>(undefined);
  readonly ownVariant = signal<ArnButtonVariant | undefined>(undefined);

  readonly rootProbe = viewChild.required<Probe>('rootProbe');
  readonly outerProbe = viewChild.required<Probe>('outerProbe');
  readonly innerProbe = viewChild.required<Probe>('innerProbe');
}

describe('Component defaults (scope and arnConfig)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  function setup(config?: ArnRootConfig): void {
    if (config) {
      TestBed.configureTestingModule({ providers: [provideArn(config)] });
    }
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  }

  function look(probe: Probe): [ArnSize, ArnButtonVariant] {
    return [probe.resolvedSize(), probe.resolvedVariant()];
  }

  describe('precedence at the root', () => {
    it('control: without any config, the library default', () => {
      setup();

      expect(look(host.rootProbe())).toEqual(['md', 'default']);
    });

    it('the global size applies where no component default is given', () => {
      setup({ size: 'lg' });

      expect(look(host.rootProbe())).toEqual(['lg', 'default']);
    });

    it('the component default wins over the global size', () => {
      setup({ size: 'lg', defaults: { button: { size: 'xs', variant: 'ghost' } } });

      expect(look(host.rootProbe())).toEqual(['xs', 'ghost']);
    });

    it('the component input wins over the component default', () => {
      setup({ size: 'lg', defaults: { button: { size: 'xs', variant: 'ghost' } } });
      host.ownSize.set('xl');
      host.ownVariant.set('outline');
      fixture.detectChanges();

      expect(look(host.innerProbe())).toEqual(['xl', 'outline']);
    });

    it('a default of another component does not apply', () => {
      setup({ size: 'lg', defaults: { input: { size: 'xs' } } });

      expect(look(host.rootProbe())).toEqual(['lg', 'default']);
      expect(host.rootProbe().config.defaults().input.size).toBe('xs');
    });
  });

  describe('precedence in an arnConfig section', () => {
    it('the section default wins over the section size and over provideArn', () => {
      setup({ size: 'lg', defaults: { button: { variant: 'secondary' } } });
      host.outerSize.set('sm');
      host.outerDefaults.set({ button: { size: 'xs', variant: 'ghost' } });
      fixture.detectChanges();

      expect(look(host.outerProbe())).toEqual(['xs', 'ghost']);
      // the root is not affected by the section
      expect(look(host.rootProbe())).toEqual(['lg', 'secondary']);
    });

    it('the section size applies where no level gives a component default', () => {
      setup({ size: 'lg' });
      host.outerSize.set('sm');
      fixture.detectChanges();

      expect(look(host.outerProbe())).toEqual(['sm', 'default']);
    });

    it('a field the section does not give comes from the upper level (deep merge)', () => {
      setup({ defaults: { button: { size: 'xs' } } });
      host.outerDefaults.set({ button: { variant: 'ghost' } });
      fixture.detectChanges();

      expect(look(host.outerProbe())).toEqual(['xs', 'ghost']);
    });
  });

  describe('nested scopes', () => {
    it('a component default at the root wins over a size given in a nearer section', () => {
      setup({ defaults: { button: { size: 'sm' } } });
      host.innerSize.set('lg');
      fixture.detectChanges();

      expect(host.innerProbe().config.size()).toBe('lg');
      expect(look(host.innerProbe())).toEqual(['sm', 'default']);
    });

    it('a section that only changes size is not held at the size of its parent', () => {
      setup({ size: 'xs' });
      host.outerSize.set('sm');
      host.innerSize.set('xl');
      fixture.detectChanges();

      expect(look(host.outerProbe())).toEqual(['sm', 'default']);
      expect(look(host.innerProbe())).toEqual(['xl', 'default']);
    });

    it('the nearest section default wins over the upper ones', () => {
      setup({ defaults: { button: { size: 'xs' } } });
      host.outerDefaults.set({ button: { size: 'sm' } });
      host.innerDefaults.set({ button: { size: 'xl' } });
      fixture.detectChanges();

      expect(look(host.outerProbe())[0]).toBe('sm');
      expect(look(host.innerProbe())[0]).toBe('xl');
    });
  });

  describe('runtime changes', () => {
    it('follows ArnConfigService.setDefaults', () => {
      setup({ size: 'lg' });
      const service = TestBed.inject(ArnConfigService);

      service.setDefaults({ button: { size: 'xs', variant: 'destructive' } });

      expect(look(host.rootProbe())).toEqual(['xs', 'destructive']);
      expect(look(host.innerProbe())).toEqual(['xs', 'destructive']);
    });

    it('follows a section input and falls back when it becomes undefined', () => {
      setup({ size: 'lg' });
      host.outerDefaults.set({ button: { size: 'xs' } });
      fixture.detectChanges();
      expect(look(host.innerProbe())[0]).toBe('xs');

      host.outerDefaults.set(undefined);
      fixture.detectChanges();

      expect(look(host.innerProbe())[0]).toBe('lg');
    });

    it('follows a change of the global size where no default is given', () => {
      setup({ size: 'lg' });
      const service = TestBed.inject(ArnConfigService);

      service.setSize('xs');

      expect(look(host.innerProbe())).toEqual(['xs', 'default']);
    });
  });
});

describe('injectArnDefault', () => {
  it('throws outside an injection context', () => {
    expect(() => injectArnDefault('button', 'size', () => undefined)).toThrow(/injectArnDefault/);
  });
});

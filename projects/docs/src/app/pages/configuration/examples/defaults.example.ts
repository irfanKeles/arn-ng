import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnButton } from '@arn-ng/ui/button';
import { type ArnComponentDefaults, ArnConfigDirective } from '@arn-ng/ui/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';

/** The same object works in provideArn({ defaults }) for the whole application. */
export const EXAMPLE_DEFAULTS: ArnComponentDefaults = {
  button: { size: 'sm', severity: 'secondary', variant: 'outline' },
  badge: { severity: 'secondary' },
  input: { size: 'sm', variant: 'filled' },
};

@Component({
  selector: 'docs-configuration-defaults-example',
  imports: [ArnBadge, ArnButton, ArnConfigDirective, ArnInput, ArnInputGroup],
  templateUrl: './defaults.example.html',
  styleUrl: './defaults.example.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationDefaultsExampleComponent {
  protected readonly defaults = EXAMPLE_DEFAULTS;
}

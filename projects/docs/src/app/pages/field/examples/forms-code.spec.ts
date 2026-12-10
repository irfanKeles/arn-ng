import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { ArnField, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';
import { resetDocument } from '../../../testing/dom';
import { FORMS_CODE } from '../field-page.component';

/** The snippets of the Forms code block, split at their comments, by the comment's first word. */
function snippets(): Map<string, string> {
  const parts = FORMS_CODE.split(/^(?=<!-- )/m).map((part) => part.trim());

  return new Map(parts.map((part) => [/^<!-- (\w+)/.exec(part)?.[1] ?? '', part]));
}

const IMPORTS = [ArnField, ArnFieldLabel, ArnInput];

/** A stand-in that uses the imports; each test puts the snippet in its place (overrideTemplate). */
function standIn(control: string): string {
  return `<arn-field><label arnFieldLabel>Email</label><input arnInput ${control} /></arn-field>`;
}

@Component({
  selector: 'docs-forms-code-signal',
  imports: [...IMPORTS, FormField],
  template: standIn('[formField]="profile.email"'),
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class SignalHost {
  private readonly model = signal({ email: '' });

  protected readonly profile = form(this.model, (path) => {
    required(path.email);
  });
}

@Component({
  selector: 'docs-forms-code-reactive',
  imports: [...IMPORTS, ReactiveFormsModule],
  template: standIn('[formControl]="email"'),
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ReactiveHost {
  protected readonly email = new FormControl('', { nonNullable: true });
}

@Component({
  selector: 'docs-forms-code-ng-model',
  imports: [...IMPORTS, FormsModule],
  template: standIn('name="email" [(ngModel)]="contactEmail"'),
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class NgModelHost {
  protected readonly contactEmail = signal('');
}

describe('Field page: the Forms code block', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('has the three snippets, in the order signal forms, reactive forms, ngModel', () => {
    expect([...snippets().keys()]).toEqual(['Signal', 'Reactive', 'ngModel']);
  });

  const cases: readonly [name: string, host: Type<unknown>][] = [
    ['Signal', SignalHost],
    ['Reactive', ReactiveHost],
    ['ngModel', NgModelHost],
  ];

  for (const [name, host] of cases) {
    it(`${name}: renders as written; aria-invalid is "false", then "true" once the empty field is left`, async () => {
      const template = snippets().get(name);

      expect(template).toBeDefined();

      TestBed.overrideTemplate(host, template ?? '');

      const fixture = TestBed.createComponent(host);

      await fixture.whenStable();

      const root = fixture.nativeElement as HTMLElement;
      const input = root.querySelector('input');

      expect(input).not.toBeNull();
      expect(input?.required).toBe(true);
      expect(input?.getAttribute('aria-invalid')).toBe('false');

      input?.focus();
      input?.blur();
      await fixture.whenStable();

      expect(input?.getAttribute('aria-invalid')).toBe('true');
      expect(root.querySelector('arn-field')?.hasAttribute('data-invalid')).toBe(true);

      fixture.destroy();
    });
  }
});

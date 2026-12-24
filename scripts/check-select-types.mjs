// Checks what the compiler says about templates with <arn-select>: a wrong field name or value type
// must be an error, a right one must compile. A spec cannot test that. Run after `npm run build:ui`:
//
//   node scripts/check-select-types.mjs
//
// Writes one component per case next to dist/ui, compiles them with ngc (strictTemplates) and
// compares. Exits with 1 and a list when a case is not as expected.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import console from 'node:console';
import process from 'node:process';

const NAMED = '[options]="cities" optionLabel="name"';
const KEYED = `${NAMED} optionValue="id"`;
const select = (attributes, content = '') => `<arn-select ${attributes}>${content}</arn-select>`;

/** Templates that must compile. */
const RIGHT = {
  'key, two-way': select(`${KEYED} [(value)]="id"`),
  'key, [formField]': select(`${KEYED} [formField]="f.id"`),
  'key, (valueChange)': select(`${KEYED} (valueChange)="takesId($event)"`),
  'whole option, two-way': select(`${NAMED} [(value)]="city"`),
  'whole option, [formField]': select(`${NAMED} [formField]="f.city"`),
  'list of strings': select('[options]="words" [(value)]="word"'),
  'list of numbers': select('[options]="numbers" [(value)]="id"'),
  'list of literals': select('[options]="sizes" [(value)]="size"'),
  'options still undefined': select('[options]="later" optionLabel="name" [(value)]="city"'),
  'optional and nullable label': select('[options]="loose" optionLabel="name" optionValue="id"'),
  'disabled and group fields': select(`${NAMED} optionDisabled="closed" optionGroup="region"`),
  'function of the class': select(
    '[options]="cities" [optionLabel]="fullName" [optionValue]="getId" [(value)]="id"',
  ),
  'compareWith: field': select(`${NAMED} compareWith="id" [(value)]="city"`),
  'compareWith: function': select(`${NAMED} [compareWith]="sameId" [(value)]="city"`),
  '(optionSelect): the option or null': select(`${KEYED} (optionSelect)="takesCity($event)"`),
  'typed option template': select(
    NAMED,
    '<ng-template [arnSelectOption]="cities" let-c let-on="selected">{{ c.name }}{{ on }}</ng-template>',
  ),
  'typed value template': select(
    NAMED,
    '<ng-template [arnSelectValue]="cities" let-c>{{ c.name }}</ng-template>',
  ),
  // Angular gives these directives no value type: documented, not checked
  '[formControl] of another type': select(`${KEYED} [formControl]="text"`),
  '[ngModel] of another type': select(`${KEYED} [ngModel]="'x'"`),
};

/** Templates that must be an error. */
const WRONG = {
  'optionLabel: typo': select('[options]="cities" optionLabel="nme"'),
  'optionLabel: an object field': select('[options]="cities" optionLabel="geo"'),
  'optionValue: typo': select(`${NAMED} optionValue="idd"`),
  'optionValue: typo, with [formField]': select(`${NAMED} optionValue="idd" [formField]="f.id"`),
  'optionDisabled: a string field': select(`${NAMED} optionDisabled="name"`),
  'optionGroup: typo': select(`${NAMED} optionGroup="regio"`),
  'compareWith: typo': select(`${NAMED} compareWith="idd" [(value)]="city"`),
  'key of another type, two-way': select(`${NAMED} optionValue="name" [(value)]="id"`),
  'key of another type, [formField]': select(`${NAMED} optionValue="name" [formField]="f.id"`),
  'key of another type, (valueChange)': select(`${KEYED} (valueChange)="takesWord($event)"`),
  'whole option into a key, two-way': select(`${NAMED} [(value)]="id"`),
  'whole option into a key, [formField]': select(`${NAMED} [formField]="f.id"`),
  'strings into a number': select('[options]="words" [(value)]="id"'),
  'function of another type': select(`${NAMED} [optionValue]="getId" [(value)]="word"`),
  '(optionSelect) takes the key': select(`${KEYED} (optionSelect)="takesId($event)"`),
  'typo in an option template': select(
    NAMED,
    '<ng-template [arnSelectOption]="cities" let-c>{{ c.nme }}</ng-template>',
  ),
  'typo in a value template': select(
    NAMED,
    '<ng-template [arnSelectValue]="cities" let-c>{{ c.nme }}</ng-template>',
  ),
};

const cases = [
  ...Object.entries(RIGHT).map(([name, template]) => ({ name, template, wrong: false })),
  ...Object.entries(WRONG).map(([name, template]) => ({ name, template, wrong: true })),
];

const HEAD = `import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { ArnSelect, ArnSelectOptionTemplate, ArnSelectValueTemplate } from '@arn-ng/ui/select';

interface City { id: number; name: string; region: string; closed?: boolean; geo: { lat: number } }
const IMPORTS = [ArnSelect, ArnSelectOptionTemplate, ArnSelectValueTemplate, FormField, FormsModule, ReactiveFormsModule];

class Base {
  cities: City[] = [];
  later: City[] | undefined;
  loose: { id: number; name?: string | null }[] = [];
  words = ['a', 'b'];
  numbers = [1, 2];
  sizes = ['S', 'M'] as const;
  id = signal<number | null>(null);
  word = signal<string | null>(null);
  size = signal<'S' | 'M' | null>(null);
  city = signal<City | null>(null);
  f = form(signal({ id: null as number | null, city: null as City | null }));
  text = new FormControl<string | null>(null);
  fullName = (city: City): string => city.name + city.region;
  getId = (city: City): number => city.id;
  sameId = (a: City, b: City): boolean => a.id === b.id;
  takesId(_: number | null): void {}
  takesWord(_: string | null): void {}
  takesCity(_: City | null): void {}
}
`;

const lines = HEAD.split('\n');
const firstLine = lines.length;

for (const [index, { template }] of cases.entries()) {
  lines[firstLine - 1 + index] =
    `@Component({ selector: 'x-${index}', imports: IMPORTS, template: ${JSON.stringify(template)} }) export class C${index} extends Base {}`;
}

const require = createRequire(import.meta.url);
const ngc = join(
  dirname(require.resolve('@angular/compiler-cli/package.json')),
  'bundles/src/bin/ngc.js',
);
// Inside the repo, so that node_modules is found
const folder = mkdtempSync(resolve('dist', 'select-types-'));
let output;

try {
  writeFileSync(join(folder, 'cases.ts'), lines.join('\n'));
  writeFileSync(
    join(folder, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        skipLibCheck: true,
        experimentalDecorators: true,
        moduleResolution: 'bundler',
        target: 'ES2022',
        module: 'ES2022',
        noEmit: true,
        types: [],
        paths: { '@arn-ng/ui/*': [`${resolve('dist/ui').replaceAll('\\', '/')}/*`] },
      },
      angularCompilerOptions: { strictTemplates: true },
      files: ['cases.ts'],
    }),
  );

  const run = spawnSync(process.execPath, [ngc, '-p', join(folder, 'tsconfig.json')], {
    encoding: 'utf8',
  });

  // eslint-disable-next-line no-control-regex
  output = `${run.stdout}${run.stderr}`.replace(/\u001b\[[0-9;]*m/g, '');
} finally {
  rmSync(folder, { recursive: true, force: true });
}

const found = new Map();
const problems = [];

for (const match of output.matchAll(/^(\S*):(\d+):\d+ - (error .*)$/gm)) {
  const index = Number(match[2]) - firstLine;

  if (match[1].endsWith('cases.ts') && cases[index]) {
    found.set(index, match[3]);
  } else {
    problems.push(`outside the cases: ${match[0]}`);
  }
}

// ngc that did not run must not pass for "every right case compiles"
if (found.size === 0) {
  problems.push(`no error at all from ngc: ${output.trim() || 'no output'}`);
}

for (const [index, { name, template, wrong }] of cases.entries()) {
  const error = found.get(index);

  if (wrong && !error) {
    problems.push(`compiles, must not: ${name}\n    ${template}`);
  } else if (!wrong && error) {
    problems.push(`must compile: ${name}\n    ${template}\n    ${error}`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log(
  `arn-select types: ${Object.keys(RIGHT).length} templates compile, ${Object.keys(WRONG).length} are errors, as expected.`,
);

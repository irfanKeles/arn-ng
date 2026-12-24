import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DOCS_NAV, type DocsNavPage } from '../../nav/docs-nav';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import {
  BadgePreviewComponent,
  ButtonPreviewComponent,
  CheckboxPreviewComponent,
  FieldPreviewComponent,
  InputGroupPreviewComponent,
  InputPreviewComponent,
  RipplePreviewComponent,
  SelectPreviewComponent,
} from './component-previews';

/** A card: the page; the template picks its live preview by slug and shows its description. */
export interface ComponentCard {
  readonly page: DocsNavPage;
}

function cards(categoryId: string): readonly ComponentCard[] {
  const category = DOCS_NAV.find((candidate) => candidate.id === categoryId);

  return (category?.pages ?? []).map((page) => ({ page }));
}

/**
 * The landing page of the Components category (its sidebar heading links here): one card per
 * component, then the directives in a section of their own. Wider than the other pages: the
 * cards use the width of the main column. The previews are chosen with `@switch`, not
 * `NgComponentOutlet`: the sidebar's `NgTemplateOutlet` puts that part of `@angular/common` in the
 * initial bundle, and the outlet would have come with it (2.44 kB raw, measured).
 */
@Component({
  selector: 'docs-components-page',
  imports: [
    BadgePreviewComponent,
    ButtonPreviewComponent,
    CheckboxPreviewComponent,
    DocsSectionComponent,
    FieldPreviewComponent,
    InputGroupPreviewComponent,
    InputPreviewComponent,
    NgTemplateOutlet,
    RipplePreviewComponent,
    RouterLink,
    SelectPreviewComponent,
  ],
  templateUrl: './components-page.component.html',
  styleUrl: './components-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page docs-page-wide' },
})
export class ComponentsPageComponent {
  protected readonly components = cards('components');
  protected readonly directives = cards('directives');
}

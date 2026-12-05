import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { renderRichMathHtml } from '../../utils/math-latex.util';

@Component({
  selector: 'app-math-display',
  template: `
    <div
      class="math-katex-block overflow-x-auto overflow-y-hidden"
      [class.math-katex-hero]="hero()"
      [innerHTML]="renderedHtml()"
    ></div>
  `,
})
export class MathDisplayComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input<string>('');
  readonly displayStyle = input<boolean>(true);
  readonly hero = input<boolean>(false);

  readonly renderedHtml = computed<SafeHtml>(() => {
    const raw = this.content();
    if (!raw) return '';
    return this.sanitizer.bypassSecurityTrustHtml(renderRichMathHtml(raw, this.displayStyle()));
  });
}


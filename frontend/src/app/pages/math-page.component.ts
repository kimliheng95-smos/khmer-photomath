import { Component, inject, signal } from '@angular/core';
import { MathKeyboardComponent } from '../components/math-keyboard/math-keyboard.component';
import { ScannerPanelComponent } from '../components/scanner-panel/scanner-panel.component';
import { SolutionViewerComponent } from '../components/solution-viewer/solution-viewer.component';
import { I18nService } from '../services/i18n.service';

@Component({
  selector: 'app-math-page',
  imports: [ScannerPanelComponent, MathKeyboardComponent, SolutionViewerComponent],
  template: `
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <!-- Smaller Left Column (5 cols, non-sticky): Scanner / Upload + Optional Keyboard -->
      <div class="space-y-3 lg:col-span-5">
        <div class="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2 shadow-2xs">
          <span class="truncate text-xs font-bold text-angkor-950">
            {{ i18n.lang() === 'km' ? 'គណិតវិទ្យាថ្នាក់ទី១២' : 'Grade 12 Math' }}
          </span>
          <div class="inline-flex shrink-0 rounded-xl bg-slate-100 p-0.5">
            <button
              type="button"
              (click)="mode.set('scan')"
              [class]="
                mode() === 'scan'
                  ? 'rounded-lg bg-angkor-800 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition'
                  : 'rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-angkor-900'
              "
            >
              {{ i18n.t('navScan') }}
            </button>
            <button
              type="button"
              (click)="mode.set('keyboard')"
              [class]="
                mode() === 'keyboard'
                  ? 'rounded-lg bg-angkor-800 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition'
                  : 'rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-angkor-900'
              "
            >
              {{ i18n.t('navKeyboard') }}
            </button>
          </div>
        </div>

        @if (mode() === 'scan') {
          <app-scanner-panel />
        } @else {
          <app-math-keyboard />
        }
      </div>

      <!-- Wider Right Column (7 cols) with dedicated scroll for Math Result -->
      <div class="result-scroll lg:col-span-7 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-1.5">
        <app-solution-viewer />
      </div>
    </div>
  `,
})
export class MathPageComponent {
  readonly i18n = inject(I18nService);
  readonly mode = signal<'scan' | 'keyboard'>('scan');
}

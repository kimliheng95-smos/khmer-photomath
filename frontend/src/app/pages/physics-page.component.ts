import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PhysicsScannerComponent } from '../components/physics-scanner/physics-scanner.component';
import { I18nService } from '../services/i18n.service';
import { renderRichMathHtml } from '../utils/math-latex.util';
import {
  PHYSICS_CHAPTERS,
  PHYSICS_FORMULAS,
  PhysicsAiResult,
  PhysicsChapter,
  PhysicsFormula,
  PhysicsSolution,
  PhysicsSolverService,
} from '../services/physics-solver.service';

@Component({
  selector: 'app-physics-page',
  imports: [FormsModule, PhysicsScannerComponent],
  template: `
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <!-- Left Column (6 cols): Scanner + Sample Cards + Manual Formula Input -->
      <div class="space-y-6 lg:col-span-6">
        <app-physics-scanner
          (problemDetected)="onProblemDetected($event)"
          (aiSolutionDetected)="onAiSolutionDetected($event)"
          (subjectRejected)="onSubjectRejected($event)"
        />

        <!-- Manual Formula Calculator Card -->
        <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-angkor-950">
                {{ i18n.lang() === 'km' ? 'គណនាដោយផ្ទាល់តាមរូបមន្ត' : 'Manual Formula Calculator' }}
              </h3>
              <p class="text-xs text-slate-500">
                {{
                  i18n.lang() === 'km'
                    ? 'ជ្រើសជំពូក និងបញ្ចូលតម្លៃដោយដៃ'
                    : 'Pick any chapter formula and enter values manually'
                }}
              </p>
            </div>
          </div>

          <!-- Chapter Filter Pills -->
          <div class="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              (click)="selectChapter('ALL')"
              [class]="
                selectedChapter() === 'ALL'
                  ? 'rounded-lg bg-angkor-800 px-2.5 py-1 text-xs font-bold text-white shadow-2xs'
                  : 'rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100'
              "
            >
              {{ i18n.lang() === 'km' ? 'ទាំងអស់' : 'All' }}
            </button>
            @for (ch of chapters; track ch.id) {
              <button
                type="button"
                (click)="selectChapter(ch.id)"
                [class]="
                  selectedChapter() === ch.id
                    ? 'rounded-lg bg-angkor-800 px-2.5 py-1 text-xs font-bold text-white shadow-2xs'
                    : 'rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100'
                "
              >
                {{ i18n.lang() === 'km' ? ch.labelKm : ch.labelEn }}
              </button>
            }
          </div>

          <!-- Formula Picker -->
          <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            @for (formula of filteredFormulas(); track formula.id) {
              <button
                type="button"
                (click)="selectFormula(formula)"
                [class]="
                  selectedFormula().id === formula.id
                    ? 'rounded-xl border border-angkor-500 bg-angkor-50/70 px-3 py-2 text-left ring-1 ring-angkor-500/30 transition'
                    : 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-angkor-300 hover:bg-slate-50'
                "
              >
                <div class="truncate text-xs font-bold text-angkor-950">
                  {{ i18n.lang() === 'km' ? formula.titleKm : formula.titleEn }}
                </div>
                <div class="mt-0.5 truncate font-math text-[11px] font-semibold text-angkor-700">
                  {{ formula.equation }}
                </div>
              </button>
            }
          </div>

          <!-- Dynamic Input Fields -->
          <form (ngSubmit)="solve()" class="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              @for (field of selectedFormula().fields; track field.key) {
                <div>
                  <label class="block text-xs font-semibold text-slate-700">
                    {{ i18n.lang() === 'km' ? field.labelKm : field.labelEn }}
                  </label>
                  <div class="mt-1 flex items-center rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-angkor-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-angkor-500/20">
                    <input
                      type="number"
                      step="any"
                      [name]="field.key"
                      [ngModel]="inputValues()[field.key]"
                      (ngModelChange)="updateInput(field.key, $event)"
                      [placeholder]="field.placeholder"
                      class="w-full bg-transparent px-3 py-1.5 font-math text-sm font-semibold text-slate-900 outline-none"
                    />
                    <span class="shrink-0 border-l border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-500">
                      {{ field.unit }}
                    </span>
                  </div>
                </div>
              }
            </div>

            @if (errorMessage()) {
              <div class="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {{ errorMessage() }}
              </div>
            }

            <div class="flex gap-2">
              <button
                type="submit"
                class="flex-1 rounded-xl bg-angkor-800 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-angkor-900"
              >
                {{ i18n.lang() === 'km' ? 'គណនាឥឡូវនេះ' : 'Calculate Solution' }}
              </button>
              <button
                type="button"
                (click)="loadSample()"
                class="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {{ i18n.lang() === 'km' ? 'លេខគំរូ' : 'Sample' }}
              </button>
            </div>
          </form>
        </section>
      </div>

      <!-- Right Column (6 cols): Solution Viewer matching Math Scan Page -->
      <div class="space-y-4 lg:col-span-6">
        @if (subjectAlertKm() || subjectAlertEn()) {
          <div
            role="alert"
            class="rounded-2xl border-2 border-rose-300 bg-rose-50/95 p-4 text-sm text-rose-950 shadow-xs"
          >
            <div class="flex items-start gap-3">
              <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-200 font-extrabold text-rose-800">
                !
              </div>
              <div class="min-w-0 flex-1">
                <p class="font-bold text-rose-950">
                  {{ i18n.lang() === 'km' ? 'នេះមិនមែនជាលំហាត់រូបវិទ្យាទេ!' : "This isn't a Physics problem!" }}
                </p>
                <p class="mt-1 text-xs leading-relaxed text-rose-900">
                  {{ i18n.lang() === 'km' ? subjectAlertKm() : subjectAlertEn() }}
                </p>
              </div>
            </div>
          </div>
        }
        <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          @if (solution(); as sol) {
            <!-- Dark Angkor Blue Header -->
            <div class="bg-gradient-to-br from-angkor-950 via-angkor-900 to-angkor-800 p-5 text-white">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded-full bg-gold-400/20 px-2.5 py-0.5 text-[11px] font-bold text-gold-300 ring-1 ring-inset ring-gold-300/35">
                    {{ i18n.lang() === 'km' ? chapterLabelKm(sol.chapter) : chapterLabelEn(sol.chapter) }}
                  </span>
                  <span class="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white/90">
                    {{ sourceLabel() }}
                  </span>
                  @if (scanConfidence(); as conf) {
                    <span class="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200 ring-1 ring-inset ring-emerald-300/30">
                      OCR {{ i18n.formatDigits(conf) }}%
                    </span>
                  }
                </div>

                <button
                  type="button"
                  (click)="copyAnswer(sol)"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  {{ copied() ? i18n.t('copied') : i18n.t('copyAnswer') }}
                </button>
              </div>

              <div class="mt-3 text-xs text-angkor-200">
                {{ i18n.lang() === 'km' ? 'ដំណោះស្រាយមេរៀនរូបវិទ្យាថ្នាក់ទី១២' : 'Grade 12 Physics Solution' }}
              </div>
              <div
                class="mt-1 font-math text-lg font-bold text-white"
                [innerHTML]="formatPhysicsHtml(activeProblemDisplay() || sol.equation)"
              ></div>

              <!-- Final Answer Box inside Dark Header -->
              <div class="mt-4 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-gold-300">
                    {{ i18n.t('finalAnswer') }}
                  </span>
                  <span class="text-[11px] text-angkor-200">
                    {{ i18n.lang() === 'km' ? sol.titleKm : sol.titleEn }}
                  </span>
                </div>
                <div class="mt-1.5 whitespace-pre-line font-math text-xl font-extrabold leading-relaxed text-white">
                  <span [innerHTML]="formatPhysicsHtml(i18n.formatDigits(sol.finalValue))"></span>
                  @if (sol.unit) {
                    <span
                      class="ml-1 text-base font-bold text-gold-300"
                      [innerHTML]="formatPhysicsHtml(sol.unit)"
                    ></span>
                  }
                </div>
              </div>
            </div>

            <!-- White Body: Step-by-Step Accordion -->
            <div class="p-5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <h3 class="text-sm font-bold text-angkor-950">
                    {{ i18n.t('stepsTitle') }}
                  </h3>
                  <span class="rounded-full bg-angkor-50 px-2.5 py-0.5 text-[11px] font-bold text-angkor-800">
                    {{ i18n.formatDigits(sol.steps.length) }} {{ i18n.t('stepsCountLabel') }}
                  </span>
                </div>

                <button
                  type="button"
                  (click)="toggleAllSteps(sol.steps.length)"
                  class="text-xs font-semibold text-angkor-700 hover:text-angkor-950"
                >
                  {{ allExpanded() ? i18n.t('collapseAll') : i18n.t('expandAll') }}
                </button>
              </div>

              <div class="mt-3 space-y-3">
                @for (step of sol.steps; track $index) {
                  <div class="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                    <button
                      type="button"
                      (click)="toggleStep($index)"
                      class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50/70"
                    >
                      <div class="flex items-center gap-3">
                        <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-angkor-800 text-xs font-bold text-white">
                          {{ i18n.formatDigits($index + 1) }}
                        </span>
                        <div>
                          <div class="text-[11px] font-bold text-gold-600">
                            {{ i18n.t('stepPrefix') }} {{ i18n.formatDigits($index + 1) }}
                          </div>
                          <div
                            class="text-xs font-bold text-angkor-950"
                            [innerHTML]="formatPhysicsHtml(i18n.lang() === 'km' ? step.titleKm : step.titleEn)"
                          ></div>
                        </div>
                      </div>
                      <span class="text-xs text-slate-400">
                        {{ isStepExpanded($index) ? '▲' : '▼' }}
                      </span>
                    </button>

                    @if (isStepExpanded($index)) {
                      <div class="border-t border-slate-100 bg-slate-50/40 px-4 py-3">
                        <p
                          class="whitespace-pre-line text-xs leading-relaxed text-slate-600"
                          [innerHTML]="formatPhysicsHtml(i18n.lang() === 'km' ? step.explanationKm : step.explanationEn)"
                        ></p>
                        <div
                          class="mt-2 whitespace-pre-line rounded-lg bg-white px-3.5 py-2.5 font-math text-sm font-semibold leading-8 text-angkor-900 ring-1 ring-slate-200/70"
                          [innerHTML]="formatPhysicsHtml(i18n.formatDigits(step.expression))"
                        ></div>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          } @else {
            <div class="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
              <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-angkor-50 text-2xl text-angkor-700 ring-1 ring-angkor-200">
                ⚡
              </div>
              <h3 class="mt-4 text-base font-bold text-angkor-950">
                {{ i18n.lang() === 'km' ? 'ត្រៀមខ្លួនដោះស្រាយរូបវិទ្យា' : 'Ready to Solve Physics' }}
              </h3>
              <p class="mt-1.5 max-w-sm text-xs text-slate-500">
                {{
                  i18n.lang() === 'km'
                    ? 'ថតរូប ផ្ទុករូបភាព ឬ ជ្រើសលំហាត់គំរូនៅខាងឆ្វេង ដើម្បីមើលជំហានដោះស្រាយលម្អិត។'
                    : 'Scan a photo, upload an image, or pick a sample problem on the left to view step-by-step workings.'
                }}
              </p>
            </div>
          }
        </section>
      </div>
    </div>
  `,
})
export class PhysicsPageComponent {
  readonly i18n = inject(I18nService);
  private readonly solver = inject(PhysicsSolverService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly chapters = PHYSICS_CHAPTERS;
  readonly selectedChapter = signal<PhysicsChapter | 'ALL'>('ALL');
  readonly selectedFormula = signal<PhysicsFormula>(PHYSICS_FORMULAS[0]);
  readonly inputValues = signal<Record<string, number>>(this.buildDefaults(PHYSICS_FORMULAS[0]));
  readonly solution = signal<PhysicsSolution | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly subjectAlertKm = signal<string | null>(null);
  readonly subjectAlertEn = signal<string | null>(null);
  readonly copied = signal(false);

  readonly activeProblemDisplay = signal<string>('');
  readonly scanConfidence = signal<number | null>(97);
  readonly detectedSource = signal<'CAMERA' | 'UPLOAD' | 'SAMPLE' | 'MANUAL'>('SAMPLE');
  readonly expandedSteps = signal<Set<number>>(new Set([0, 1, 2]));

  readonly filteredFormulas = computed(() =>
    this.solver.getFormulasByChapter(this.selectedChapter()),
  );

  constructor() {
    this.activeProblemDisplay.set('n = 2 mol, T = 300 K, V = 0.05 m3');
    this.solve();
  }

  selectChapter(chapter: PhysicsChapter | 'ALL'): void {
    this.selectedChapter.set(chapter);
    const list = this.filteredFormulas();
    if (list.length > 0 && !list.some((f) => f.id === this.selectedFormula().id)) {
      this.selectFormula(list[0]);
    }
  }

  selectFormula(formula: PhysicsFormula): void {
    this.selectedFormula.set(formula);
    this.inputValues.set(this.buildDefaults(formula));
    this.activeProblemDisplay.set(formula.equation);
    this.detectedSource.set('MANUAL');
    this.scanConfidence.set(null);
    this.errorMessage.set(null);
    this.solve();
  }

  updateInput(key: string, value: number | string): void {
    const num = typeof value === 'number' ? value : Number(value);
    this.inputValues.update((prev) => ({ ...prev, [key]: num }));
    this.detectedSource.set('MANUAL');
    this.scanConfidence.set(null);
  }

  loadSample(): void {
    this.inputValues.set(this.buildDefaults(this.selectedFormula()));
    this.errorMessage.set(null);
    this.solve();
  }

  onSubjectRejected(event: { messageKm: string; messageEn: string }): void {
    this.subjectAlertKm.set(event.messageKm);
    this.subjectAlertEn.set(event.messageEn);
    this.errorMessage.set(null);
  }

  onAiSolutionDetected(event: {
    result: PhysicsAiResult;
    source: 'CAMERA' | 'UPLOAD';
  }): void {
    this.subjectAlertKm.set(null);
    this.subjectAlertEn.set(null);
    const { result, source } = event;
    this.activeProblemDisplay.set(result.problemText || result.equation);
    this.detectedSource.set(source);
    this.scanConfidence.set(result.confidence || 95);
    this.errorMessage.set(null);

    const sol: PhysicsSolution = {
      formulaId: 'ai-vision',
      chapter: result.chapter || 'MECHANICS',
      titleKm: result.titleKm,
      titleEn: result.titleEn,
      equation: result.equation,
      finalValue: result.finalValue,
      unit: result.unit || '',
      steps: result.steps || [],
    };
    this.solution.set(sol);
    this.expandedSteps.set(new Set(sol.steps.map((_, idx) => idx)));
  }

  onProblemDetected(event: {
    text: string;
    source: 'CAMERA' | 'UPLOAD' | 'SAMPLE';
    confidence: number;
  }): void {
    this.activeProblemDisplay.set(event.text);
    this.detectedSource.set(event.source);
    this.scanConfidence.set(event.confidence);

    const parsed = this.solver.parseProblemText(event.text);
    if (!parsed) {
      this.errorMessage.set(
        this.i18n.lang() === 'km'
          ? 'មិនទាន់ស្គាល់ប្រធាននេះទេ។ សូមសរសេរជាទម្រង់ ឧ. V = 220, R = 44 ឬជ្រើសរូបមន្តខាងក្រោម។'
          : 'Could not auto-match a formula. Try format like "V = 220, R = 44" or pick a formula below.',
      );
      return;
    }

    this.selectedChapter.set(parsed.formula.chapter);
    this.selectedFormula.set(parsed.formula);
    this.inputValues.set(parsed.inputs);
    this.errorMessage.set(null);
    this.solve();
  }

  solve(): void {
    this.errorMessage.set(null);
    const formula = this.selectedFormula();
    const values = this.inputValues();

    for (const field of formula.fields) {
      const val = values[field.key];
      if (val === undefined || val === null || Number.isNaN(val)) {
        this.errorMessage.set(
          this.i18n.lang() === 'km'
            ? `សូមបញ្ចូលតម្លៃលេខត្រឹមត្រូវសម្រាប់ ${field.labelKm}`
            : `Please enter a valid number for ${field.labelEn}`,
        );
        return;
      }
    }

    try {
      const result = formula.solve(values);
      this.solution.set(result);
      this.expandedSteps.set(new Set(result.steps.map((_, idx) => idx)));
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Calculation error');
    }
  }

  isStepExpanded(index: number): boolean {
    return this.expandedSteps().has(index);
  }

  toggleStep(index: number): void {
    this.expandedSteps.update((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  allExpanded(): boolean {
    const total = this.solution()?.steps.length ?? 0;
    return total > 0 && this.expandedSteps().size === total;
  }

  toggleAllSteps(total: number): void {
    if (this.allExpanded()) {
      this.expandedSteps.set(new Set());
    } else {
      this.expandedSteps.set(new Set(Array.from({ length: total }, (_, i) => i)));
    }
  }

  sourceLabel(): string {
    const src = this.detectedSource();
    if (this.i18n.lang() === 'km') {
      if (src === 'CAMERA') return 'កាមេរ៉ា';
      if (src === 'UPLOAD' || src === 'SAMPLE') return 'រូបភាព';
      return 'បញ្ចូលដោយដៃ';
    }
    if (src === 'CAMERA') return 'Camera';
    if (src === 'UPLOAD' || src === 'SAMPLE') return 'Photo';
    return 'Manual';
  }

  async copyAnswer(sol: PhysicsSolution): Promise<void> {
    const text = sol.unit ? `${sol.finalValue} ${sol.unit}` : sol.finalValue;
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      // Clipboard API may be unavailable in non-secure contexts
    }
  }

  chapterLabelKm(chapter: PhysicsChapter): string {
    return this.chapters.find((c) => c.id === chapter)?.labelKm ?? chapter;
  }

  chapterLabelEn(chapter: PhysicsChapter): string {
    return this.chapters.find((c) => c.id === chapter)?.labelEn ?? chapter;
  }

  formatPhysicsHtml(raw: string): SafeHtml {
    if (!raw) return '';

    // If the text contains LaTeX delimiters ($...$) or commands (\frac, \lim, \sqrt, etc.), render via KaTeX
    if (
      /\$[\s\S]+?\$|\\\([\s\S]+?\\\)|\\(?:frac|lim|int|sqrt|sin|cos|tan|cdot|times|pi|Delta|Omega|lambda|omega|mu|rho|tau|phi|Phi|theta|left|right)\b/.test(
        raw,
      )
    ) {
      return this.sanitizer.bypassSecurityTrustHtml(renderRichMathHtml(raw, true));
    }

    let html = raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    // Normalize common LaTeX Greek/symbol escapes if AI emits them
    html = html
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\Phi/g, 'Φ')
      .replace(/\\phi/g, 'φ')
      .replace(/\\Omega/g, 'Ω')
      .replace(/\\omega/g, 'ω')
      .replace(/\\lambda/g, 'λ')
      .replace(/\\mu/g, 'μ')
      .replace(/\\rho/g, 'ρ')
      .replace(/\\tau/g, 'τ')
      .replace(/\\theta/g, 'θ')
      .replace(/\\pi/g, 'π');

    // Replace combining right arrow U+20D7 or \vec{x} with CSS over-arrow
    html = html
      .replace(/\\vec\{([a-zA-Z])\}/g, '<span class="phys-vec">$1</span>')
      .replace(/([a-zA-Z])\u20D7/g, '<span class="phys-vec">$1</span>');

    // Replace Unicode & caret superscripts with <sup>
    html = html
      .replace(/⁰/g, '<sup>0</sup>')
      .replace(/¹/g, '<sup>1</sup>')
      .replace(/²/g, '<sup>2</sup>')
      .replace(/³/g, '<sup>3</sup>')
      .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
      .replace(/\^(-?[0-9a-zA-Z]+)/g, '<sup>$1</sup>');

    // Replace Unicode & underscore subscripts (including Grade 12 Physics subscripts) with <sub>
    html = html
      .replace(/₀/g, '<sub>0</sub>')
      .replace(/₁/g, '<sub>1</sub>')
      .replace(/₂/g, '<sub>2</sub>')
      .replace(/₃/g, '<sub>3</sub>')
      .replace(/ᵢ/g, '<sub>i</sub>')
      .replace(/ₖ/g, '<sub>k</sub>')
      .replace(/ₒ/g, '<sub>o</sub>')
      .replace(/ₘ/g, '<sub>m</sub>')
      .replace(/ₙ/g, '<sub>n</sub>')
      .replace(/ₚ/g, '<sub>p</sub>')
      .replace(/ᵣ/g, '<sub>r</sub>')
      .replace(/ₜ/g, '<sub>t</sub>')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
      .replace(/_(avg|rms|av|e1|e2|Lm|Cm|LC|[0-9]+|[a-zA-Z]{1,2})\b/g, '<sub>$1</sub>');

    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  private buildDefaults(formula: PhysicsFormula): Record<string, number> {
    const defaults: Record<string, number> = {};
    for (const field of formula.fields) {
      defaults[field.key] = field.defaultValue;
    }
    return defaults;
  }
}

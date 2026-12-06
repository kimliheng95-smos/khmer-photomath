import {
  Component,
  ElementRef,
  inject,
  OnDestroy,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { I18nService } from '../../services/i18n.service';
import {
  PHYSICS_CHAPTERS,
  PhysicsAiResult,
  PhysicsChapter,
  PhysicsSolverService,
  SamplePhysicsProblem,
} from '../../services/physics-solver.service';

@Component({
  selector: 'app-physics-scanner',
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <!-- Card 1: Camera Scan & Upload -->
      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-angkor-950">
              {{
                i18n.lang() === 'km'
                  ? 'ស្កេនកាមេរ៉ា ឬ ផ្ទុករូបភាពលំហាត់រូបវិទ្យាថ្នាក់ទី១២'
                  : 'Grade 12 Physics Camera Scan & Upload'
              }}
            </h2>
            <p class="mt-0.5 text-xs text-slate-500">
              {{
                i18n.lang() === 'km'
                  ? 'ថតរូបលំហាត់ ឬ ជ្រើសកាតលំហាត់គំរូរូបវិទ្យាខាងក្រោម'
                  : 'Capture from camera, upload a worksheet, or pick any Grade 12 physics sample below'
              }}
            </p>
          </div>

          <!-- Tab Switcher matching Math Scan Page -->
          <div class="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              (click)="switchTab('upload')"
              [class]="
                activeTab() === 'upload'
                  ? 'rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-angkor-900 shadow-2xs'
                  : 'rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-angkor-900'
              "
            >
              {{ i18n.t('tabUpload') }}
            </button>
            <button
              type="button"
              (click)="switchTab('camera')"
              [class]="
                activeTab() === 'camera'
                  ? 'rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-angkor-900 shadow-2xs'
                  : 'rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-angkor-900'
              "
            >
              {{ i18n.t('tabCamera') }}
            </button>
          </div>
        </div>

        <!-- Upload or Camera Box -->
        <div class="mt-4">
          @if (activeTab() === 'camera') {
            <div class="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
              @if (cameraActive()) {
                <video
                  #videoElement
                  autoplay
                  playsinline
                  muted
                  class="h-full w-full object-cover"
                ></video>
                <div class="pointer-events-none absolute inset-4 rounded-xl border-2 border-dashed border-gold-300/80"></div>
              } @else {
                <div class="p-6 text-center text-slate-300">
                  <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl">
                    📷
                  </div>
                  <p class="mt-2 text-xs text-slate-300">
                    {{
                      cameraError() ||
                        (i18n.lang() === 'km'
                          ? 'ចុច «បើកកាមេរ៉ា» ដើម្បីថតប្រធានលំហាត់រូបវិទ្យា'
                          : 'Click Open Camera to scan a physics problem')
                    }}
                  </p>
                </div>
              }
            </div>

            <div class="mt-3 flex flex-wrap gap-2">
              @if (!cameraActive()) {
                <button
                  type="button"
                  (click)="startCamera()"
                  class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-angkor-800 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-angkor-900"
                >
                  {{ i18n.t('startCamera') }}
                </button>
              } @else {
                <button
                  type="button"
                  (click)="captureCameraFrame()"
                  class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gold-500 px-4 py-2.5 text-xs font-bold text-angkor-950 shadow-xs transition hover:bg-gold-400"
                >
                  {{ i18n.t('captureAndSolve') }}
                </button>
                <button
                  type="button"
                  (click)="stopCamera()"
                  class="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {{ i18n.t('stopCamera') }}
                </button>
              }
            </div>
          } @else {
            <label
              (dragover)="onDragOver($event)"
              (dragleave)="onDragLeave($event)"
              (drop)="onDrop($event)"
              [class]="
                isDragging()
                  ? 'relative flex min-h-[240px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-angkor-500 bg-angkor-50/70 p-6 text-center transition'
                  : 'relative flex min-h-[240px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/40 p-6 text-center transition hover:border-angkor-400 hover:bg-slate-50'
              "
            >
              <input
                type="file"
                accept="image/*"
                capture="environment"
                class="hidden"
                (change)="onFileSelected($event)"
              />

              @if (previewImageUrl(); as imgUrl) {
                <button
                  type="button"
                  (click)="cancelScan($event)"
                  [title]="i18n.lang() === 'km' ? 'បោះបង់ / លុបរូបភាព' : 'Cancel / Remove image'"
                  class="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-base font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  ×
                </button>
                <img
                  [src]="imgUrl"
                  alt="Scanned physics problem"
                  class="max-h-52 w-auto rounded-xl object-contain shadow-xs"
                />
                @if (scanning()) {
                  <div class="absolute inset-0 z-10 flex flex-col items-center justify-center bg-angkor-950/70 text-white backdrop-blur-xs">
                    <div class="h-7 w-7 animate-spin rounded-full border-2 border-gold-300 border-t-transparent"></div>
                    <span class="mt-2 text-xs font-bold">
                      {{ i18n.lang() === 'km' ? 'កំពុងវិភាគលំហាត់រូបវិទ្យា...' : 'Analyzing physics problem...' }}
                    </span>
                    <button
                      type="button"
                      (click)="cancelScan($event)"
                      class="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-white ring-1 ring-white/30 transition hover:bg-rose-500/80"
                    >
                      <span>×</span>
                      <span>{{ i18n.lang() === 'km' ? 'បោះបង់ការស្កេន' : 'Cancel Scan' }}</span>
                    </button>
                  </div>
                }
                <div class="mt-3 flex items-center gap-2">
                  <span class="rounded-xl bg-angkor-800 px-4 py-2 text-xs font-bold text-white shadow-xs">
                    {{ i18n.t('changeImage') }}
                  </span>
                  <button
                    type="button"
                    (click)="cancelScan($event)"
                    class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-2xs transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    × {{ i18n.t('cancel') }}
                  </button>
                </div>
              } @else {
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-angkor-50 text-angkor-700 ring-1 ring-angkor-200/70">
                  <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke-linecap="round" stroke-linejoin="round" />
                    <polyline points="17 8 12 3 7 8" stroke-linecap="round" stroke-linejoin="round" />
                    <line x1="12" y1="3" x2="12" y2="15" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </div>
                <p class="mt-3 text-sm font-bold text-angkor-950">
                  {{
                    i18n.lang() === 'km'
                      ? 'អូសរូបភាពលំហាត់រូបវិទ្យាថ្នាក់ទី១២ ដាក់ទីនេះ ឬ ចុចជ្រើសឯកសារ'
                      : 'Drop a Grade 12 physics photo here or click to browse'
                  }}
                </p>
                <p class="mt-1 text-xs text-slate-500">
                  {{ i18n.t('dropPhotoSubtitle') }}
                </p>
                <span class="mt-4 inline-flex items-center justify-center rounded-xl bg-angkor-800 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-angkor-900">
                  {{ i18n.t('chooseImage') }}
                </span>
              }
            </label>
          }
        </div>

        <!-- OCR Review Bar (shown when scanned/detected) -->
        @if (detectedText() || detectedConfidence() !== null) {
          <div class="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-angkor-950">
                {{ i18n.t('detectedExpression') }}
              </span>
              @if (detectedConfidence(); as conf) {
                <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  OCR {{ i18n.formatDigits(conf) }}%
                </span>
              }
            </div>
            <div class="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                [ngModel]="detectedText()"
                (ngModelChange)="detectedText.set($event)"
                class="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-math text-xs font-semibold text-slate-900 outline-none focus:border-angkor-500 focus:ring-2 focus:ring-angkor-500/20"
              />
              <button
                type="button"
                (click)="applyDetectedText()"
                class="shrink-0 rounded-xl bg-angkor-800 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-angkor-900"
              >
                {{ i18n.t('solveDetected') }}
              </button>
            </div>
          </div>
        }

        @if (aiError()) {
          <div class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
            {{ aiError() }}
          </div>
        }
      </section>

      <!-- Card 2: Sample Physics Problems (matching Math Sample Photos Card) -->
      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="text-base font-bold text-angkor-950">
              {{
                i18n.lang() === 'km'
                  ? 'លំហាត់គំរូរូបវិទ្យាថ្នាក់ទី១២ ទាំង ៤ ជំពូក'
                  : 'Grade 12 Physics Sample Photos (4 Chapters)'
              }}
            </h3>
            <p class="mt-0.5 text-xs text-slate-500">
              {{ i18n.t('samplePhotosHint') }}
            </p>
          </div>
          <span class="shrink-0 rounded-full bg-gold-100 px-2.5 py-1 text-[11px] font-bold text-gold-800 ring-1 ring-inset ring-gold-300">
            OCR Demo
          </span>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          @for (sample of solver.sampleProblems; track sample.id) {
            <button
              type="button"
              (click)="pickSample(sample)"
              [class]="
                activeSampleId() === sample.id
                  ? 'rounded-2xl border border-angkor-500 bg-angkor-50/50 p-3.5 text-left ring-1 ring-angkor-500/30 transition'
                  : 'rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-angkor-300 hover:bg-slate-50/70'
              "
            >
              <div class="flex items-center justify-between gap-2">
                <span class="rounded-md bg-angkor-50 px-2 py-0.5 text-[11px] font-bold text-angkor-800">
                  {{ chapterLabel(sample.chapter) }}
                </span>
                <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {{ i18n.formatDigits(sample.confidence) }}%
                </span>
              </div>
              <div class="mt-2.5 font-math text-sm font-bold text-angkor-950">
                {{ sample.problemText }}
              </div>
              <div class="mt-1 text-xs text-slate-500">
                {{ i18n.lang() === 'km' ? sample.titleKm : sample.titleEn }}
              </div>
            </button>
          }
        </div>
      </section>
    </div>
  `,
})
export class PhysicsScannerComponent implements OnDestroy {
  readonly i18n = inject(I18nService);
  readonly solver = inject(PhysicsSolverService);

  readonly problemDetected = output<{
    text: string;
    source: 'CAMERA' | 'UPLOAD' | 'SAMPLE';
    confidence: number;
  }>();

  readonly aiSolutionDetected = output<{
    result: PhysicsAiResult;
    source: 'CAMERA' | 'UPLOAD';
  }>();

  readonly subjectRejected = output<{
    messageKm: string;
    messageEn: string;
  }>();

  @ViewChild('videoElement') videoElement?: ElementRef<HTMLVideoElement>;

  readonly activeTab = signal<'upload' | 'camera'>('upload');
  readonly isDragging = signal(false);
  readonly scanning = signal(false);
  readonly cameraActive = signal(false);
  readonly cameraError = signal<string | null>(null);
  readonly aiError = signal<string | null>(null);

  readonly previewImageUrl = signal<string | null>(null);
  readonly activeSampleId = signal<string | null>(null);
  readonly detectedText = signal<string>('');
  readonly detectedConfidence = signal<number | null>(null);
  readonly detectedSource = signal<'CAMERA' | 'UPLOAD' | 'SAMPLE'>('UPLOAD');

  private mediaStream: MediaStream | null = null;
  private scanTimer: ReturnType<typeof setTimeout> | null = null;
  private scanSub: Subscription | null = null;

  ngOnDestroy(): void {
    this.stopCamera();
    this.scanSub?.unsubscribe();
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
    }
  }

  cancelScan(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.scanSub?.unsubscribe();
    this.scanSub = null;
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }
    this.scanning.set(false);
    this.previewImageUrl.set(null);
    this.activeSampleId.set(null);
    this.detectedText.set('');
    this.detectedConfidence.set(null);
    this.aiError.set(null);
  }

  switchTab(tab: 'upload' | 'camera'): void {
    this.activeTab.set(tab);
    this.cameraError.set(null);
    if (tab !== 'camera') {
      this.stopCamera();
    }
  }

  async startCamera(): Promise<void> {
    this.cameraError.set(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.cameraError.set(this.i18n.t('cameraUnavailable'));
      return;
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      this.cameraActive.set(true);
      setTimeout(() => {
        const video = this.videoElement?.nativeElement;
        if (video && this.mediaStream) {
          video.srcObject = this.mediaStream;
          video.play().catch(() => {});
        }
      }, 0);
    } catch {
      this.cameraError.set(this.i18n.t('cameraUnavailable'));
      this.cameraActive.set(false);
    }
  }

  stopCamera(): void {
    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        track.stop();
      }
      this.mediaStream = null;
    }
    this.cameraActive.set(false);
  }

  captureCameraFrame(): void {
    const video = this.videoElement?.nativeElement;
    let capturedDataUrl: string | null = null;
    if (video && video.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        capturedDataUrl = canvas.toDataURL('image/png');
        this.previewImageUrl.set(capturedDataUrl);
      }
    }
    this.stopCamera();
    this.activeTab.set('upload');
    this.activeSampleId.set(null);
    if (capturedDataUrl) {
      this.analyzeWithAi(capturedDataUrl, 'CAMERA');
    } else {
      this.simulateScan('V = 220 V, R = 44 ohm', 'CAMERA', 96);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.handleImageFile(file);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleImageFile(file);
    }
  }

  pickSample(sample: SamplePhysicsProblem): void {
    this.previewImageUrl.set(null);
    this.activeSampleId.set(sample.id);
    this.simulateScan(sample.problemText, 'SAMPLE', sample.confidence);
  }

  applyDetectedText(): void {
    const text = this.detectedText().trim();
    if (text) {
      this.problemDetected.emit({
        text,
        source: this.detectedSource(),
        confidence: this.detectedConfidence() ?? 95,
      });
    }
  }

  chapterLabel(chapter: PhysicsChapter): string {
    const found = PHYSICS_CHAPTERS.find((c) => c.id === chapter);
    if (!found) return chapter;
    return this.i18n.lang() === 'km' ? found.labelKm : found.labelEn;
  }

  private handleImageFile(file: File): void {
    this.activeSampleId.set(null);
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result);
      this.previewImageUrl.set(rawDataUrl);
      this.compressImageDataUrl(rawDataUrl, 1400, 0.85).then((optimized) => {
        this.analyzeWithAi(optimized, 'UPLOAD');
      });
    };
    reader.readAsDataURL(file);
  }

  private compressImageDataUrl(
    dataUrl: string,
    maxDimension: number,
    quality: number,
  ): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDimension && height <= maxDimension && dataUrl.length < 350_000) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  private analyzeWithAi(dataUrl: string, source: 'CAMERA' | 'UPLOAD'): void {
    this.scanSub?.unsubscribe();
    this.aiError.set(null);
    this.scanning.set(true);
    this.detectedSource.set(source);

    this.scanSub = this.solver.analyzeImage(dataUrl, this.i18n.lang()).subscribe({
      next: (result) => {
        this.scanning.set(false);
        this.scanSub = null;
        if (result.physics === false) {
          this.detectedText.set('');
          this.detectedConfidence.set(null);
          const msgKm =
            result.scopeMessageKm ||
            'នេះមិនមែនជាលំហាត់រូបវិទ្យាទេ! សូមផ្ទុករូបភាពលំហាត់រូបវិទ្យាប៉ុណ្ណោះ។';
          const msgEn =
            result.scopeMessageEn ||
            "This isn't a Physics problem! Please upload a Physics problem only.";
          this.aiError.set(this.i18n.lang() === 'km' ? msgKm : msgEn);
          this.subjectRejected.emit({ messageKm: msgKm, messageEn: msgEn });
          return;
        }
        this.detectedText.set(result.problemText || result.equation);
        this.detectedConfidence.set(result.confidence || 95);
        this.aiSolutionDetected.emit({ result, source });
      },
      error: (err) => {
        this.scanning.set(false);
        this.scanSub = null;
        const msg =
          err?.error?.message ||
          (this.i18n.lang() === 'km'
            ? 'មិនអាចភ្ជាប់ទៅ AI រូបវិទ្យាបានទេ។ សូមពិនិត្យថា Backend កំពុងដំណើរការ និងបានដាក់ PHYSICS_GEMINI_API_KEY ក្នុង .env.local។'
            : 'Could not reach Physics AI. Make sure the backend is running and PHYSICS_GEMINI_API_KEY is set in .env.local.');
        this.aiError.set(msg);
      },
    });
  }

  private inferFromFilename(filename: string): string {
    const lower = filename.toLowerCase();
    if (lower.includes('gas') || lower.includes('thermo')) {
      return 'n = 2 mol, T = 300 K, V = 0.05 m3';
    }
    if (lower.includes('wave') || lower.includes('optic')) {
      return 'lambda = 0.25 m, f = 60 Hz';
    }
    if (lower.includes('pendulum') || lower.includes('mech')) {
      return 'L = 1.0 m, g = 9.81 m/s2';
    }
    return 'V = 220 V, R = 44 ohm';
  }

  private simulateScan(
    text: string,
    source: 'CAMERA' | 'UPLOAD' | 'SAMPLE',
    confidence: number,
  ): void {
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
    }
    this.scanning.set(true);
    this.detectedText.set(text);
    this.detectedSource.set(source);
    this.detectedConfidence.set(confidence);

    this.scanTimer = setTimeout(() => {
      this.scanning.set(false);
      this.problemDetected.emit({ text, source, confidence });
    }, 350);
  }
}

import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputSource } from '../../models/math.model';
import { I18nService } from '../../services/i18n.service';
import { MathHistoryService } from '../../services/math-history.service';
import { latexToReadableMath } from '../../utils/math-latex.util';
import { MathDisplayComponent } from '../math-display/math-display.component';

@Component({
  selector: 'app-scanner-panel',
  imports: [CommonModule, FormsModule, MathDisplayComponent],
  templateUrl: './scanner-panel.component.html',
})
export class ScannerPanelComponent implements OnDestroy {
  readonly i18n = inject(I18nService);
  readonly history = inject(MathHistoryService);

  @ViewChild('videoElement') videoElement?: ElementRef<HTMLVideoElement>;

  readonly activeTab = signal<'upload' | 'camera'>('upload');
  readonly isDragging = signal<boolean>(false);
  readonly scanning = signal<boolean>(false);
  readonly cameraActive = signal<boolean>(false);
  readonly cameraError = signal<string | null>(null);
  readonly aiNotice = signal<string | null>(null);

  readonly previewImageUrl = signal<string | null>(null);
  readonly detectedExpression = signal<string>('');
  readonly detectedPreviewLatex = signal<string>('');
  readonly detectedConfidence = signal<number | null>(null);
  readonly detectedSource = signal<InputSource>('UPLOAD');

  private mediaStream: MediaStream | null = null;
  private scanTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    this.stopCamera();
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
    }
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
    if (capturedDataUrl) {
      this.analyzePhotoWithAi(capturedDataUrl, 'CAMERA', 'lim(x->2)(x^2 - 4)/(x - 2)');
    } else {
      this.simulateScan('lim(x->2)(x^2 - 4)/(x - 2)', 'CAMERA', 96);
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
      input.value = '';
    }
  }

  onDetectedInputChange(value: string): void {
    this.detectedExpression.set(value);
    this.detectedPreviewLatex.set(value);
  }

  solveDetected(): void {
    const expr = this.detectedExpression().trim();
    if (!expr) return;
    this.aiNotice.set(null);
    this.history.solveAndSave(expr, this.detectedSource(), this.detectedConfidence()).subscribe();
  }

  solveDetectedWithAi(): void {
    const imgUrl = this.previewImageUrl();
    const expr = this.detectedExpression().trim();
    if (!imgUrl && !expr) return;
    this.aiNotice.set(null);

    if (imgUrl) {
      const source = this.detectedSource() === 'CAMERA' ? 'CAMERA' : 'UPLOAD';
      this.analyzePhotoWithAi(imgUrl, source, expr);
      return;
    }

    this.scanning.set(true);
    this.history.solveWithAiText(expr, this.detectedSource(), this.i18n.lang()).subscribe((result) => {
      this.scanning.set(false);
      if (result) {
        this.detectedPreviewLatex.set(result.expression);
        this.detectedExpression.set(latexToReadableMath(result.expression));
        this.detectedConfidence.set(result.confidence ?? 96);
      }
    });
  }

  clearPreview(): void {
    this.previewImageUrl.set(null);
    this.detectedExpression.set('');
    this.detectedPreviewLatex.set('');
    this.detectedConfidence.set(null);
    this.aiNotice.set(null);
    this.scanning.set(false);
  }

  private handleImageFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      this.previewImageUrl.set(dataUrl);
      const inferred = this.inferExpressionFromFilename(file.name);
      this.analyzePhotoWithAi(dataUrl, 'UPLOAD', inferred);
    };
    reader.readAsDataURL(file);
  }

  private analyzePhotoWithAi(
    dataUrl: string,
    source: 'CAMERA' | 'UPLOAD',
    fallbackExpression: string,
  ): void {
    this.aiNotice.set(null);
    this.scanning.set(true);
    this.detectedSource.set(source);

    this.history.solveWithAiImage(dataUrl, source, this.i18n.lang()).subscribe((saved) => {
      this.scanning.set(false);
      if (saved) {
        this.detectedPreviewLatex.set(saved.expression);
        this.detectedExpression.set(latexToReadableMath(saved.expression));
        this.detectedConfidence.set(saved.confidence ?? 96);
      } else if (this.history.isOutOfGrade12Scope()) {
        this.detectedExpression.set('');
        this.detectedPreviewLatex.set('');
        this.detectedConfidence.set(null);
        const msg =
          this.i18n.lang() === 'km'
            ? this.history.scopeCustomMessageKm() ||
              'នេះមិនមែនជាលំហាត់គណិតវិទ្យាទេ! សូមផ្ទុករូបភាព ឬបញ្ចូលលំហាត់គណិតវិទ្យាប៉ុណ្ណោះ។'
            : this.history.scopeCustomMessageEn() ||
              "This isn't a Math problem! Please upload or enter a Math problem only.";
        this.aiNotice.set(msg);
      } else {
        // Keep detected input editable for instant offline fallback if AI is not configured
        if (!this.detectedExpression().trim() && fallbackExpression) {
          this.detectedPreviewLatex.set(fallbackExpression);
          this.detectedExpression.set(fallbackExpression);
          this.detectedConfidence.set(95);
        }
        // Only show missing-key setup hint when backend explicitly returned 503 unconfigured
        if (this.history.aiConfigured() === false) {
          this.aiNotice.set(
            this.i18n.lang() === 'km'
              ? 'AI Vision មិនទាន់អាចប្រើបានទេ (ត្រូវការ MATH_GEMINI_API_KEY ក្នុង .env.local) — អ្នកអាចវាយ/កែសមីការខាងក្រោម ហើយចុច «ដោះស្រាយឥឡូវនេះ» បានភ្លាមៗ។'
              : 'AI Vision is currently unavailable (requires MATH_GEMINI_API_KEY in .env.local) — you can still type or edit the equation below and solve offline.',
          );
        }
      }
    });
  }

  private inferExpressionFromFilename(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('prob') || lower.includes('comb')) return 'C(6, 2) / C(10, 2)';
    if (lower.includes('complex')) return 'z^2 - 4z + 5 = 0';
    if (lower.includes('int')) return 'int[0,2](3x^2 - 2x + 1)dx';
    if (lower.includes('diff')) return "y'' - 5y' + 6y = 0";
    if (lower.includes('func')) return 'f(x) = x^3 - 3x + 2';
    if (lower.includes('geo') || lower.includes('vec')) return 'dot((2, -1, 3), (1, 4, -2))';
    return 'lim(x->2)(x^2 - 4)/(x - 2)';
  }

  private simulateScan(
    expression: string,
    source: InputSource,
    confidence: number,
    autoSolve = false,
  ): void {
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
    }
    this.scanning.set(true);
    this.detectedSource.set(source);
    this.detectedConfidence.set(confidence);

    this.scanTimer = setTimeout(() => {
      this.scanning.set(false);
      this.detectedExpression.set(expression);
      if (autoSolve) {
        this.history.solveAndSave(expression, source, confidence).subscribe();
      }
    }, 450);
  }
}

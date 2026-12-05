import { CommonModule } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MathTopic } from '../../models/math.model';
import { I18nService } from '../../services/i18n.service';
import { MathHistoryService } from '../../services/math-history.service';
import { MathDisplayComponent } from '../math-display/math-display.component';

interface KeyButton {
  label: string;
  insert: string;
  variant?: 'digit' | 'operator' | 'symbol';
}

interface QuickExample {
  topic: MathTopic;
  label: string;
  expr: string;
}

@Component({
  selector: 'app-math-keyboard',
  imports: [CommonModule, FormsModule, MathDisplayComponent],
  templateUrl: './math-keyboard.component.html',
})
export class MathKeyboardComponent {
  readonly i18n = inject(I18nService);
  readonly history = inject(MathHistoryService);

  @ViewChild('exprInput') exprInput?: ElementRef<HTMLInputElement>;

  readonly expression = signal<string>('A = lim(x->3)(x^3 - 5x - 12)/(2x^2 - 5x - 3)');
  readonly keypadTab = signal<'limitFunc' | 'calcDiff' | 'complexProbGeo'>('limitFunc');

  readonly quickExamples: QuickExample[] = [
    { topic: 'LIMIT', label: 'A = lim(x→3) (x³−5x−12)/(2x²−5x−3)', expr: 'A = lim(x->3)(x^3 - 5x - 12)/(2x^2 - 5x - 3)' },
    { topic: 'LIMIT', label: 'lim(x→0) (2ˣ−3ˣ)/(4ˣ−5ˣ)', expr: 'lim(x->0)(2^x - 3^x)/(4^x - 5^x)' },
    { topic: 'FUNCTION', label: "d/dx(arctan(2x))", expr: 'd/dx(arctan(2x))' },
    { topic: 'FUNCTION', label: "d/dx(xˣ)", expr: 'd/dx(x^x)' },
    { topic: 'FUNCTION', label: 'tangent(x³ − 3x, 2)', expr: 'tangent(x^3 - 3x, 2)' },
    { topic: 'INTEGRAL', label: '∫ ln(x) dx (ដោយផ្នែក)', expr: 'int(ln(x))dx' },
    { topic: 'INTEGRAL', label: '∫[0,2](3x²−2x+1)dx', expr: 'int[0,2](3x^2 - 2x + 1)dx' },
    { topic: 'DIFFERENTIAL_EQUATION', label: "y'' − 5y' + 6y = 0", expr: "y'' - 5y' + 6y = 0" },
    { topic: 'COMPLEX', label: 'z² − 4z + 5 = 0', expr: 'z^2 - 4z + 5 = 0' },
    { topic: 'PROBABILITY', label: 'zscore(85, 70, 10)', expr: 'zscore(85, 70, 10)' },
    { topic: 'GEOMETRY', label: 'y² = 12x (ប៉ារ៉ាបូល)', expr: 'y^2 = 12x' },
    { topic: 'GEOMETRY', label: 'dplane((1,2,3),(2,-1,2,-5))', expr: 'dplane((1, 2, 3), (2, -1, 2, -5))' },
  ];

  readonly digitKeys = computed<KeyButton[]>(() => {
    const khmer = this.i18n.numeralMode() === 'khmer';
    return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((n) => {
      const val = khmer ? this.i18n.formatDigits(n) : n;
      return { label: val, insert: val, variant: 'digit' };
    });
  });

  readonly activeKeys = computed<KeyButton[]>(() => {
    switch (this.keypadTab()) {
      case 'limitFunc':
        return [
          { label: 'lim(x→', insert: 'lim(x->', variant: 'symbol' },
          { label: '0+', insert: '0+', variant: 'symbol' },
          { label: '∞', insert: 'inf', variant: 'symbol' },
          { label: 'f(x)=', insert: 'f(x) = ', variant: 'symbol' },
          { label: 'd/dx(', insert: 'd/dx(', variant: 'symbol' },
          { label: 'x', insert: 'x', variant: 'symbol' },
          { label: 'x²', insert: 'x^2', variant: 'symbol' },
          { label: '√(', insert: 'sqrt(', variant: 'symbol' },
          { label: 'ln(', insert: 'ln(', variant: 'symbol' },
          { label: 'e^', insert: 'e^', variant: 'symbol' },
          { label: 'sin(', insert: 'sin(', variant: 'symbol' },
          { label: 'cos(', insert: 'cos(', variant: 'symbol' },
          { label: 'tan(', insert: 'tan(', variant: 'symbol' },
          { label: 'cot(', insert: 'cot(', variant: 'symbol' },
          { label: '^', insert: '^', variant: 'operator' },
          { label: '(', insert: '(', variant: 'operator' },
          { label: ')', insert: ')', variant: 'operator' },
          { label: '/', insert: '/', variant: 'operator' },
          { label: '+', insert: ' + ', variant: 'operator' },
          { label: '−', insert: ' - ', variant: 'operator' },
        ];
      case 'calcDiff':
        return [
          { label: 'int(', insert: 'int(', variant: 'symbol' },
          { label: 'int[0,2](', insert: 'int[0,2](', variant: 'symbol' },
          { label: ')dx', insert: ')dx', variant: 'symbol' },
          { label: "y''", insert: "y''", variant: 'symbol' },
          { label: "y'", insert: "y'", variant: 'symbol' },
          { label: 'y', insert: 'y', variant: 'symbol' },
          { label: 'x', insert: 'x', variant: 'symbol' },
          { label: 'x²', insert: 'x^2', variant: 'symbol' },
          { label: 'x³', insert: 'x^3', variant: 'symbol' },
          { label: 'π', insert: 'pi', variant: 'symbol' },
          { label: '(', insert: '(', variant: 'operator' },
          { label: ')', insert: ')', variant: 'operator' },
          { label: '+', insert: ' + ', variant: 'operator' },
          { label: '−', insert: ' - ', variant: 'operator' },
          { label: '=', insert: ' = ', variant: 'operator' },
        ];
      case 'complexProbGeo':
        return [
          { label: 'i', insert: 'i', variant: 'symbol' },
          { label: 'z', insert: 'z', variant: 'symbol' },
          { label: 'z²', insert: 'z^2', variant: 'symbol' },
          { label: '|...|', insert: '|3 + 4i|', variant: 'symbol' },
          { label: 'conj(', insert: 'conj(', variant: 'symbol' },
          { label: 'C(n,k)', insert: 'C(', variant: 'symbol' },
          { label: 'A(n,k)', insert: 'A(', variant: 'symbol' },
          { label: 'B(n,k,p)', insert: 'B(', variant: 'symbol' },
          { label: '!', insert: '!', variant: 'operator' },
          { label: 'P(A)=', insert: 'P(A) = ', variant: 'symbol' },
          { label: 'dist(', insert: 'dist((', variant: 'symbol' },
          { label: 'dot(', insert: 'dot((', variant: 'symbol' },
          { label: 'cross(', insert: 'cross((', variant: 'symbol' },
          { label: 'plane(', insert: 'plane((', variant: 'symbol' },
          { label: ',', insert: ', ', variant: 'operator' },
          { label: '(', insert: '(', variant: 'operator' },
          { label: ')', insert: ')', variant: 'operator' },
          { label: '+', insert: ' + ', variant: 'operator' },
          { label: '−', insert: ' - ', variant: 'operator' },
          { label: '/', insert: ' / ', variant: 'operator' },
        ];
    }
  });

  insertToken(token: string): void {
    const input = this.exprInput?.nativeElement;
    const current = this.expression();
    if (input && typeof input.selectionStart === 'number' && typeof input.selectionEnd === 'number') {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const next = current.slice(0, start) + token + current.slice(end);
      this.expression.set(next);
      setTimeout(() => {
        input.focus();
        const cursor = start + token.length;
        input.setSelectionRange(cursor, cursor);
      }, 0);
    } else {
      this.expression.set(current + token);
    }
  }

  backspace(): void {
    const current = this.expression();
    if (!current) return;
    this.expression.set(current.slice(0, -1));
  }

  clear(): void {
    this.expression.set('');
    this.history.solveError.set(null);
    this.history.isOutOfGrade12Scope.set(false);
  }

  useQuickExample(expr: string): void {
    this.expression.set(expr);
    this.solve();
  }

  solve(): void {
    const expr = this.expression().trim();
    if (!expr) return;
    this.history.solveAndSave(expr, 'KEYBOARD', null).subscribe();
  }

  solveWithAi(): void {
    const expr = this.expression().trim();
    if (!expr) return;
    this.history.solveWithAiText(expr, 'KEYBOARD', this.i18n.lang()).subscribe();
  }

  keyClass(variant: KeyButton['variant']): string {
    switch (variant) {
      case 'operator':
        return 'bg-gold-50 text-gold-700 border-gold-200 hover:bg-gold-100';
      case 'symbol':
        return 'bg-angkor-50 text-angkor-800 border-angkor-200/80 hover:bg-angkor-100';
      default:
        return 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50';
    }
  }
}

import { Injectable } from '@angular/core';
import {
  GraphPoint,
  MathGraphData,
  MathStep,
  SampleMathPhoto,
  SolvedMathResult,
} from '../models/math.model';

const KHMER_TO_ARABIC: Record<string, string> = {
  '០': '0',
  '១': '1',
  '២': '2',
  '៣': '3',
  '៤': '4',
  '៥': '5',
  '៦': '6',
  '៧': '7',
  '៨': '8',
  '៩': '9',
};

type TokenType = 'NUMBER' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

interface ComplexNum {
  re: number;
  im: number;
}

export class Grade12ScopeError extends Error {
  constructor() {
    super('GRADE12_ONLY');
    this.name = 'Grade12ScopeError';
  }
}

export const SAMPLE_MATH_PHOTOS: SampleMathPhoto[] = [
  {
    id: 'limit-1',
    labelKm: 'មេរៀនទី១៖ លីមីតនៃអនុគមន៍ (ទម្រង់ 0/0)',
    labelEn: 'Ch 1: Limits (0/0 Indeterminate Form)',
    topic: 'LIMIT',
    expression: 'lim(x->2)(x^2 - 4)/(x - 2)',
    displayLatexLike: 'lim(x→2) (x² − 4) / (x − 2)',
    confidence: 99,
    paperTint: 'from-sky-50/90 to-white',
  },
  {
    id: 'prob-1',
    labelKm: 'មេរៀនទី២៖ ប្រូបាប៊ីលីតេ (បន្សំ C)',
    labelEn: 'Ch 2: Probability (Combinations)',
    topic: 'PROBABILITY',
    expression: 'C(6, 2) / C(10, 2)',
    displayLatexLike: 'C(6, 2) / C(10, 2)',
    confidence: 98,
    paperTint: 'from-emerald-50/90 to-white',
  },
  {
    id: 'complex-1',
    labelKm: 'មេរៀនទី៣៖ ចំនួនកុំផ្លិច (សមីការក្នុង ℂ)',
    labelEn: 'Ch 3: Complex Numbers (Equation in ℂ)',
    topic: 'COMPLEX',
    expression: 'z^2 - 4z + 5 = 0',
    displayLatexLike: 'z² − 4z + 5 = 0',
    confidence: 97,
    paperTint: 'from-violet-50/90 to-white',
  },
  {
    id: 'integral-1',
    labelKm: 'មេរៀនទី៤៖ អាំងតេក្រាលកំណត់',
    labelEn: 'Ch 4: Definite Integral',
    topic: 'INTEGRAL',
    expression: 'int[0,2](3x^2 - 2x + 1)dx',
    displayLatexLike: '∫₀² (3x² − 2x + 1) dx',
    confidence: 98,
    paperTint: 'from-amber-50/90 to-white',
  },
  {
    id: 'diff-1',
    labelKm: 'មេរៀនទី៥៖ សមីការឌីផេរ៉ង់ស្យែលលំដាប់ទី២',
    labelEn: 'Ch 5: 2nd-Order Differential Equation',
    topic: 'DIFFERENTIAL_EQUATION',
    expression: "y'' - 5y' + 6y = 0",
    displayLatexLike: "y'' − 5y' + 6y = 0",
    confidence: 96,
    paperTint: 'from-rose-50/90 to-white',
  },
  {
    id: 'func-1',
    labelKm: 'មេរៀនទី៦៖ សិក្សាអនុគមន៍ & ដេរីវេ',
    labelEn: 'Ch 6: Function Study & Derivative',
    topic: 'FUNCTION',
    expression: 'f(x) = x^3 - 3x + 2',
    displayLatexLike: 'f(x) = x³ − 3x + 2',
    confidence: 99,
    paperTint: 'from-indigo-50/90 to-white',
  },
  {
    id: 'geo-1',
    labelKm: 'មេរៀនទី៧៖ ធរណីមាត្រក្នុងលំហ (ផលគុណស្កាលែ)',
    labelEn: 'Ch 7: 3D Space Geometry (Dot Product)',
    topic: 'GEOMETRY',
    expression: 'dot((2, -1, 3), (1, 4, -2))',
    displayLatexLike: 'u⃗(2, −1, 3) · v⃗(1, 4, −2)',
    confidence: 97,
    paperTint: 'from-teal-50/90 to-white',
  },
];

@Injectable({ providedIn: 'root' })
export class MathSolverService {
  readonly samplePhotos = SAMPLE_MATH_PHOTOS;

  normalize(input: string): string {
    return input
      .replace(/[០-៩]/g, (ch) => KHMER_TO_ARABIC[ch] ?? ch)
      .replace(/→/g, '->')
      .replace(/∞/g, 'inf')
      .replace(/∫/g, 'int')
      .replace(/×/g, '*')
      .replace(/·/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/–/g, '-')
      .replace(/’/g, "'")
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/√\s*\(/g, 'sqrt(')
      .replace(/√\s*([0-9]+(?:\.[0-9]+)?|[a-zA-Z])/g, 'sqrt($1)')
      .replace(/π/g, 'pi')
      .replace(/([0-9]+(?:\.[0-9]+)?)°/g, '($1*pi/180)')
      .trim();
  }

  solve(rawInput: string): SolvedMathResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Grade12ScopeError();
    }

    const normalized = this.normalize(trimmed);

    // 1. លីមីត (Limits)
    if (/^lim\s*\(/i.test(normalized)) {
      return this.solveLimit(trimmed, normalized);
    }

    // 2. អាំងតេក្រាល (Integrals)
    if (/^int(?:\s*\[[^\]]+\])?\s*\(/i.test(normalized)) {
      return this.solveIntegral(trimmed, normalized);
    }

    // 3. សមីការឌីផេរ៉ង់ស្យែល (Differential Equations)
    if (normalized.includes("y'") && normalized.includes('=')) {
      return this.solveDifferentialEquation(trimmed, normalized);
    }

    // 4. ធរណីមាត្រ (3D Space Geometry & Conics)
    if (/^(?:dist|dot|cross|plane)\s*\(/i.test(normalized) || this.isConicEquation(normalized)) {
      return this.solveGeometry(trimmed, normalized);
    }

    // 5. ប្រូបាប៊ីលីតេ (Probability: C(n,k), A(n,k), B(n,k,p), P(A)=m/n, n!)
    if (this.isProbabilityExpression(normalized)) {
      return this.solveProbability(trimmed, normalized);
    }

    // 6. ចំនួនកុំផ្លិច (Complex Numbers: i, z, |a+bi|, mod(...), arg(...), conj(...))
    if (this.isComplexExpression(normalized)) {
      return this.solveComplex(trimmed, normalized);
    }

    // 7. អនុគមន៍ (Functions: f(x)=..., y=..., d/dx(...))
    if (
      /^(?:f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\)|y)\s*=\s*.+$/i.test(normalized) ||
      /^d\/dx\s*\(.+\)$/i.test(normalized)
    ) {
      return this.solveFunction(trimmed, normalized);
    }

    // Strictly reject anything outside the 7 Grade 12 lessons
    throw new Grade12ScopeError();
  }

  tryBuildGraph(expression: string): MathGraphData | null {
    try {
      return this.solve(expression).graph;
    } catch {
      return null;
    }
  }

  // =========================================================================
  // 1. លីមីត (LIMITS)
  // =========================================================================
  private solveLimit(raw: string, normalized: string): SolvedMathResult {
    const match = normalized.match(/^lim\s*\(\s*x\s*->\s*([+-]?(?:inf|\d+(?:\.\d+)?|pi))\s*\)\s*(.+)$/i);
    if (!match) {
      throw new Error('Use format: lim(x->2)(x^2 - 4)/(x - 2) or lim(x->inf)(3x^2 + 1)/(x^2 + 2)');
    }

    const targetRaw = match[1].toLowerCase();
    const expr = match[2].trim();
    const f = (x: number) => this.evaluateReal(expr, x);

    if (targetRaw === 'inf' || targetRaw === '+inf' || targetRaw === '-inf') {
      const sign = targetRaw === '-inf' ? -1 : 1;
      const v1 = f(sign * 1e4);
      const v2 = f(sign * 1e5);
      const v3 = f(sign * 1e6);

      if (!Number.isFinite(v3)) {
        throw new Error('Could not evaluate limit at infinity for this expression.');
      }

      const targetLabel = sign > 0 ? '+∞' : '−∞';
      let result: string;
      let detailKm: string;
      let detailEn: string;

      if (Math.abs(v3) > 1e6 && Math.abs(v3) > Math.abs(v2) * 1.5) {
        result = v3 > 0 ? '+∞' : '−∞';
        detailKm = `នៅពេល x → ${targetLabel} តម្លៃអនុគមន៍កើន/ថយឥតកំណត់ទៅរក ${result}។`;
        detailEn = `As x → ${targetLabel}, the magnitude grows unbounded toward ${result}.`;
      } else {
        const cleanVal = this.snapClean(v3);
        result = this.fmt(cleanVal);
        detailKm = `ប្រៀបធៀបតួដឺក្រេខ្ពស់បំផុត (ឬតម្លៃសម្រប) នៅពេល x → ${targetLabel} យើងបានលីមីតស្មើ ${result}។`;
        detailEn = `Evaluating dominant asymptotic behavior as x → ${targetLabel} converges to ${result}.`;
      }

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'LIMIT',
        result,
        steps: [
          {
            titleKm: `ពិនិត្យលីមីតនៅពេល x → ${targetLabel}`,
            titleEn: `Analyze asymptotic behavior as x → ${targetLabel}`,
            detailKm: 'ដាក់តួដឺក្រេខ្ពស់បំផុតជាកត្តារួម ឬ វិភាគទម្រង់មិនកំណត់ ∞/∞។',
            detailEn: 'Factor out dominant terms to resolve any ∞/∞ indeterminate form.',
            mathExpression: `lim(x→${targetLabel}) ${this.prettify(expr)}`,
          },
          {
            titleKm: 'គណនាតម្លៃលីមីតចុងក្រោយ',
            titleEn: 'Determine the limit value',
            detailKm,
            detailEn,
            mathExpression: `lim(x→${targetLabel}) = ${result}`,
          },
        ],
        graph: this.buildGraph(`f(x) = ${this.prettify(expr)}`, f, [], 0),
      };
    }

    const a = targetRaw === 'pi' ? Math.PI : Number(targetRaw);
    const direct = f(a);
    const steps: MathStep[] = [];
    let result: string;

    if (Number.isFinite(direct)) {
      const snapped = this.snapClean(direct);
      result = this.fmt(snapped);
      steps.push(
        {
          titleKm: `ជំនួស x = ${this.fmt(a)} ដោយផ្ទាល់`,
          titleEn: `Substitute x = ${this.fmt(a)} directly`,
          detailKm: 'អនុគមន៍ជាប់ត្រង់ចំណុចនេះ ដូច្នេះអាចជំនួសតម្លៃ x ដោយផ្ទាល់បាន។',
          detailEn: 'The expression is continuous at this point, so direct substitution applies.',
          mathExpression: `f(${this.fmt(a)}) = ${result}`,
        },
        {
          titleKm: 'សន្និដ្ឋានតម្លៃលីមីត',
          titleEn: 'State final limit',
          detailKm: `លីមីតនៃអនុគមន៍នៅពេល x → ${this.fmt(a)} ស្មើ ${result}។`,
          detailEn: `The limit as x approaches ${this.fmt(a)} equals ${result}.`,
          mathExpression: `lim(x→${this.fmt(a)}) = ${result}`,
        },
      );
    } else {
      const eps = 1e-6;
      const rightVal = f(a + eps);
      const leftVal = f(a - eps);

      steps.push({
        titleKm: `ពិនិត្យទម្រង់មិនកំណត់ត្រង់ x = ${this.fmt(a)}`,
        titleEn: `Detect indeterminate form at x = ${this.fmt(a)}`,
        detailKm: 'ការជំនួសផ្ទាល់នាំឱ្យមានភាគបែងស្មើ 0 (ទម្រង់ 0/0) ដូច្នេះត្រូវសម្រួល ឬ ប្រើលីមីតគោល។',
        detailEn: 'Direct substitution causes division by zero (0/0); simplify or apply standard limit rules.',
        mathExpression: `lim(x→${this.fmt(a)}) ${this.prettify(expr)}  (0/0)`,
      });

      if (Number.isFinite(leftVal) && Number.isFinite(rightVal) && Math.abs(leftVal - rightVal) < 1e-2) {
        const avg = this.snapClean((leftVal + rightVal) / 2);
        result = this.fmt(avg);
        steps.push(
          {
            titleKm: 'ផ្ទៀងផ្ទាត់លីមីតខាងឆ្វេង និងលីមីតខាងស្តាំ',
            titleEn: 'Verify left-hand and right-hand limits match',
            detailKm: `លីមីតខាងឆ្វេង (x→${this.fmt(a)}⁻) និងខាងស្តាំ (x→${this.fmt(a)}⁺) ខិតជិតតម្លៃដូចគ្នាគឺ ${result}។`,
            detailEn: `Both left-hand and right-hand limits converge cleanly to ${result}.`,
            mathExpression: `L⁻ = L⁺ = ${result}`,
          },
          {
            titleKm: 'សន្និដ្ឋានតម្លៃលីមីត',
            titleEn: 'Conclude the limit',
            detailKm: `ដោយ L⁻ = L⁺ នោះលីមីតស្មើ ${result}។`,
            detailEn: `Since L⁻ = L⁺, the two-sided limit equals ${result}.`,
            mathExpression: `lim(x→${this.fmt(a)}) = ${result}`,
          },
        );
      } else if (Math.abs(rightVal) > 1e4 && Math.abs(leftVal) > 1e4) {
        if (leftVal > 0 && rightVal > 0) result = '+∞';
        else if (leftVal < 0 && rightVal < 0) result = '−∞';
        else result = 'DNE (L⁻ ≠ L⁺)';
        steps.push({
          titleKm: 'ពិនិត្យលីមីតខាងឆ្វេង និងខាងស្តាំ',
          titleEn: 'Check one-sided infinite behavior',
          detailKm: `ខាងឆ្វេងទៅរក ${leftVal > 0 ? '+∞' : '−∞'} និងខាងស្តាំទៅរក ${rightVal > 0 ? '+∞' : '−∞'}។`,
          detailEn: `Left side tends to ${leftVal > 0 ? '+∞' : '−∞'} and right side tends to ${rightVal > 0 ? '+∞' : '−∞'}.`,
          mathExpression: result,
        });
      } else {
        result = 'DNE';
        steps.push({
          titleKm: 'លីមីតខាងឆ្វេង និងខាងស្តាំមិនស្មើគ្នា',
          titleEn: 'One-sided limits disagree',
          detailKm: 'ដោយលីមីតខាងឆ្វេងខុសពីលីមីតខាងស្តាំ អនុគមន៍គ្មានលីមីតត្រង់ចំណុចនេះទេ។',
          detailEn: 'The left-hand and right-hand limits do not match, so the limit does not exist.',
          mathExpression: 'DNE',
        });
      }
    }

    return {
      expression: raw,
      normalizedExpression: normalized,
      topic: 'LIMIT',
      result,
      steps,
      graph: this.buildGraph(`f(x) = ${this.prettify(expr)}`, f, [], a),
    };
  }

  // =========================================================================
  // 2. ប្រូបាប៊ីលីតេ (PROBABILITY)
  // =========================================================================
  private isProbabilityExpression(normalized: string): boolean {
    return (
      /\b[CAPB]\s*\(\s*\d+/i.test(normalized) ||
      /\d+\s*!/.test(normalized) ||
      /^P\s*\(\s*[A-Za-z]\s*\)\s*=\s*\d+\s*\/\s*\d+$/i.test(normalized)
    );
  }

  private solveProbability(raw: string, normalized: string): SolvedMathResult {
    // Case 1: P(A) = m / n
    const basicProb = normalized.match(/^P\s*\(\s*([A-Za-z])\s*\)\s*=\s*(\d+)\s*\/\s*(\d+)$/i);
    if (basicProb) {
      const evt = basicProb[1].toUpperCase();
      const m = Number(basicProb[2]);
      const n = Number(basicProb[3]);
      if (n <= 0 || m > n) {
        throw new Error('For probability P(A) = m/n, ensure 0 ≤ m ≤ n and n > 0.');
      }
      const g = this.gcd(m, n);
      const num = m / g;
      const den = n / g;
      const pct = this.fmt((m / n) * 100);
      const compNum = den - num;

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'PROBABILITY',
        result: `${num}/${den} (${pct}%)`,
        steps: [
          {
            titleKm: 'អនុវត្តរូបមន្តប្រូបាប៊ីលីតេ P(A) = n(A) / n(Ω)',
            titleEn: 'Apply probability formula P(A) = n(A) / n(Ω)',
            detailKm: `ចំនួនករណីស្រប n(${evt}) = ${m} និងចំនួនករណីអាច n(Ω) = ${n}។`,
            detailEn: `Favorable outcomes n(${evt}) = ${m} out of total outcomes n(Ω) = ${n}.`,
            mathExpression: `P(${evt}) = ${m} / ${n} = ${num}/${den}`,
          },
          {
            titleKm: 'បំប្លែងជាភាគរយ និងប្រូបាប៊ីលីតេព្រឹត្តិការណ៍ផ្ទុយ',
            titleEn: 'Convert to percentage and find complement P(Ā)',
            detailKm: `ប្រូបាប៊ីលីតេព្រឹត្តិការណ៍ផ្ទុយ P(${evt}̄) = 1 − P(${evt}) = ${compNum}/${den}។`,
            detailEn: `The complementary event probability is P(${evt}̄) = 1 − ${num}/${den} = ${compNum}/${den}.`,
            mathExpression: `P(${evt}) = ${pct}%,   P(${evt}̄) = ${compNum}/${den}`,
          },
        ],
        graph: null,
      };
    }

    // Case 2: Binomial B(n, k, p)
    const binom = normalized.match(/^B\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+(?:\.\d+)?|\d+\/\d+)\s*\)$/i);
    if (binom) {
      const n = Number(binom[1]);
      const k = Number(binom[2]);
      const p = binom[3].includes('/')
        ? Number(binom[3].split('/')[0]) / Number(binom[3].split('/')[1])
        : Number(binom[3]);

      if (k > n || p < 0 || p > 1) {
        throw new Error('For Binomial B(n, k, p), require 0 ≤ k ≤ n and 0 ≤ p ≤ 1.');
      }

      const comb = this.combination(n, k);
      const prob = comb * Math.pow(p, k) * Math.pow(1 - p, n - k);
      const pct = this.fmt(prob * 100);

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'PROBABILITY',
        result: `${this.fmt(prob)} (${pct}%)`,
        steps: [
          {
            titleKm: 'រូបមន្តប្រូបាប៊ីលីតេទ្វេធា P(X = k) = C(n,k) · pᵏ · (1−p)ⁿ⁻ᵏ',
            titleEn: 'Apply Binomial probability formula',
            detailKm: `ជំនួស n = ${n}, k = ${k}, p = ${this.fmt(p)} និង q = 1 − p = ${this.fmt(1 - p)}។`,
            detailEn: `Substitute n = ${n}, k = ${k}, p = ${this.fmt(p)}, and q = ${this.fmt(1 - p)}.`,
            mathExpression: `C(${n},${k}) = ${comb}`,
          },
          {
            titleKm: 'គណនាលទ្ធផលប្រូបាប៊ីលីតេ',
            titleEn: 'Calculate final binomial probability',
            detailKm: `គុណ ${comb} × (${this.fmt(p)})^${k} × (${this.fmt(1 - p)})^${n - k}។`,
            detailEn: `Multiply ${comb} × (${this.fmt(p)})^${k} × (${this.fmt(1 - p)})^${n - k}.`,
            mathExpression: `P(X = ${k}) = ${this.fmt(prob)} ≈ ${pct}%`,
          },
        ],
        graph: null,
      };
    }

    // Case 3: Combinatorial expressions with C(n,k), A(n,k), P(n,k), n!
    const expansions: string[] = [];
    let expanded = normalized.replace(/\bC\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/gi, (_m, nStr: string, kStr: string) => {
      const n = Number(nStr);
      const k = Number(kStr);
      const val = this.combination(n, k);
      expansions.push(`C(${n},${k}) = ${val}`);
      return String(val);
    });

    expanded = expanded.replace(/\b[AP]\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/gi, (_m, nStr: string, kStr: string) => {
      const n = Number(nStr);
      const k = Number(kStr);
      const val = this.arrangement(n, k);
      expansions.push(`A(${n},${k}) = ${val}`);
      return String(val);
    });

    expanded = expanded.replace(/\bP\s*\(\s*(\d+)\s*\)/gi, (_m, nStr: string) => {
      const n = Number(nStr);
      const val = this.factorial(n);
      expansions.push(`P(${n}) = ${n}! = ${val}`);
      return String(val);
    });

    expanded = expanded.replace(/(\d+)\s*!/g, (_m, nStr: string) => {
      const n = Number(nStr);
      const val = this.factorial(n);
      expansions.push(`${n}! = ${val}`);
      return String(val);
    });

    const value = this.evaluateReal(expanded, 0);
    if (!Number.isFinite(value)) {
      throw new Error('Could not evaluate probability expression.');
    }

    let result = this.fmt(value);
    const ratioMatch = expanded.trim().match(/^(\d+)\s*\/\s*(\d+)$/);
    if (ratioMatch) {
      const num = Number(ratioMatch[1]);
      const den = Number(ratioMatch[2]);
      const g = this.gcd(num, den);
      const pct = this.fmt((num / den) * 100);
      result = num <= den ? `${num / g}/${den / g} (${pct}%)` : `${num / g}/${den / g} = ${this.fmt(value)}`;
    } else if (value > 0 && value < 1) {
      result = `${this.fmt(value)} (${this.fmt(value * 100)}%)`;
    }

    return {
      expression: raw,
      normalizedExpression: normalized,
      topic: 'PROBABILITY',
      result,
      steps: [
        {
          titleKm: 'គណនាចំនួនបន្សំ ចម្លាស់ ឬ ហ្វាក់តូរីយ៉ែល',
          titleEn: 'Evaluate combinations, permutations, or factorials',
          detailKm: 'ប្រើរូបមន្ត C(n,k) = n! / [k!(n−k)!] និង A(n,k) = n! / (n−k)!។',
          detailEn: 'Apply C(n,k) = n! / [k!(n−k)!] and A(n,k) = n! / (n−k)!.',
          mathExpression: expansions.join(' ,  '),
        },
        {
          titleKm: 'សម្រួលប្រភាគ និងគណនាប្រូបាប៊ីលីតេចុងក្រោយ',
          titleEn: 'Simplify ratio and compute final value',
          detailKm: 'ជំនួសតម្លៃដែលបានគណនាចូលក្នុងកន្សោមដើម រួចសម្រួល។',
          detailEn: 'Substitute the evaluated counts into the expression and simplify.',
          mathExpression: `${this.prettify(expanded)} = ${result}`,
        },
      ],
      graph: null,
    };
  }

  // =========================================================================
  // 3. ចំនួនកុំផ្លិច (COMPLEX NUMBERS)
  // =========================================================================
  private isComplexExpression(normalized: string): boolean {
    if (/^(?:mod|arg|conj)\s*\(/i.test(normalized)) return true;
    if (/^\|.+\|$/.test(normalized) && /\bi\b|\d+i/i.test(normalized)) return true;
    if (/(?:^|[^a-zA-Z])z(?![a-zA-Z])/i.test(normalized) && normalized.includes('=')) return true;
    // Contains imaginary unit i (not part of sin, lim, int, pi, inf, dist)
    const stripped = normalized.replace(/\b(?:sin|cos|tan|lim|int|pi|inf|dist|dot|cross|plane)\b/gi, '');
    return /(?:^|[^a-zA-Z])i(?:$|[^a-zA-Z])|\d+i/i.test(stripped);
  }

  private solveComplex(raw: string, normalized: string): SolvedMathResult {
    // Case 1: Quadratic equation in z (e.g., z^2 - 4z + 5 = 0)
    if (/(?:^|[^a-zA-Z])z(?![a-zA-Z])/i.test(normalized) && normalized.includes('=')) {
      const [lhs, rhs] = normalized.split('=');
      if (!lhs || !rhs) throw new Error('Invalid equation in z.');
      const replaceZ = (s: string) => s.replace(/(^|[^a-zA-Z])z(?![a-zA-Z])/gi, '$1x');
      const diff = `(${replaceZ(lhs)}) - (${replaceZ(rhs)})`;
      const f = (x: number) => this.evaluateReal(diff, x);
      const c = f(0);
      const a = (f(1) + f(-1) - 2 * c) / 2;
      const b = (f(1) - f(-1)) / 2;

      if (Math.abs(a) < 1e-9) {
        if (Math.abs(b) < 1e-9) throw new Error('Invalid equation in z.');
        const root = -c / b;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'COMPLEX',
          result: `z = ${this.fmt(root)}`,
          steps: [
            {
              titleKm: 'ដោះស្រាយរក z ក្នុងសំណុំកុំផ្លិច ℂ',
              titleEn: 'Isolate z in ℂ',
              detailKm: `ចែក ${this.fmt(-c)} នឹង ${this.fmt(b)}។`,
              detailEn: `Divide ${this.fmt(-c)} by ${this.fmt(b)}.`,
              mathExpression: `z = ${this.fmt(root)}`,
            },
          ],
          graph: null,
        };
      }

      const delta = b * b - 4 * a * c;
      const steps: MathStep[] = [
        {
          titleKm: 'រៀបចំសមីការដឺក្រេទី២ ក្នុង ℂ (az² + bz + c = 0)',
          titleEn: 'Write quadratic equation in ℂ',
          detailKm: `មេគុណ a = ${this.fmt(a)}, b = ${this.fmt(b)}, c = ${this.fmt(c)}។`,
          detailEn: `Coefficients are a = ${this.fmt(a)}, b = ${this.fmt(b)}, c = ${this.fmt(c)}.`,
          mathExpression: `Δ = (${this.fmt(b)})² − 4(${this.fmt(a)})(${this.fmt(c)}) = ${this.fmt(delta)}`,
        },
      ];

      let result: string;
      if (delta < -1e-9) {
        const sqrtAbs = Math.sqrt(-delta);
        const re = -b / (2 * a);
        const im = sqrtAbs / Math.abs(2 * a);
        const z1 = this.formatComplex({ re, im });
        const z2 = this.formatComplex({ re, im: -im });
        result = `z₁ = ${z1}, z₂ = ${z2}`;
        steps.push(
          {
            titleKm: 'សរសេរ Δ ក្រោមទម្រង់ (i√|Δ|)²',
            titleEn: 'Express negative discriminant using i² = −1',
            detailKm: `ដោយ Δ = ${this.fmt(delta)} < 0 នោះ √Δ = ±${this.fmt(sqrtAbs)}i។`,
            detailEn: `Since Δ < 0, rewrite Δ = (${this.fmt(sqrtAbs)}i)².`,
            mathExpression: `Δ = (${this.fmt(sqrtAbs)}i)²`,
          },
          {
            titleKm: 'គណនាឫសកុំផ្លិចឆ្លាស់គ្នា z₁ និង z₂',
            titleEn: 'Compute the complex conjugate roots',
            detailKm: 'ប្រើរូបមន្ត z = (−b ± i√|Δ|) / (2a)។',
            detailEn: 'Apply quadratic formula z = (−b ± i√|Δ|) / (2a).',
            mathExpression: result,
          },
        );
      } else if (Math.abs(delta) <= 1e-9) {
        const z0 = -b / (2 * a);
        result = `z = ${this.fmt(z0)}`;
        steps.push({
          titleKm: 'ឫសឌុបក្នុង ℂ (Δ = 0)',
          titleEn: 'Repeated root (Δ = 0)',
          detailKm: 'សមីការមានឫសឌុបតែមួយ z = −b / (2a)។',
          detailEn: 'Single repeated root z = −b / (2a).',
          mathExpression: result,
        });
      } else {
        const sq = Math.sqrt(delta);
        const z1 = (-b + sq) / (2 * a);
        const z2 = (-b - sq) / (2 * a);
        result = `z₁ = ${this.fmt(z1)}, z₂ = ${this.fmt(z2)}`;
        steps.push({
          titleKm: 'គណនាឫសទាំងពីរ (Δ > 0)',
          titleEn: 'Compute two real roots in ℂ',
          detailKm: `ដោយ Δ = ${this.fmt(delta)} > 0 យើងបាន √Δ = ${this.fmt(sq)}។`,
          detailEn: `Since Δ > 0, √Δ = ${this.fmt(sq)}.`,
          mathExpression: result,
        });
      }

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'COMPLEX',
        result,
        steps,
        graph: null,
      };
    }

    // Case 2: Modulus / Trigonometric form |a + bi| or mod(...) or arg(...)
    const modMatch = normalized.match(/^\|(.+)\|$/) || normalized.match(/^(?:mod|arg)\s*\((.+)\)$/i);
    if (modMatch) {
      const z = this.evaluateComplex(modMatch[1]);
      const r = Math.hypot(z.re, z.im);
      const rad = Math.atan2(z.im, z.re);
      const deg = (rad * 180) / Math.PI;
      const isArgOnly = /^arg\s*\(/i.test(normalized);
      const result = isArgOnly ? `θ = ${this.fmt(deg)}°` : `|z| = ${this.fmt(r)}, θ = ${this.fmt(deg)}°`;

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'COMPLEX',
        result,
        steps: [
          {
            titleKm: 'កំណត់ផ្នែកពិត a និងផ្នែកនិម្មិត b',
            titleEn: 'Identify real part a and imaginary part b',
            detailKm: `ចំនួនកុំផ្លិច z = ${this.formatComplex(z)} មាន a = ${this.fmt(z.re)} និង b = ${this.fmt(z.im)}។`,
            detailEn: `Write z = a + bi with a = ${this.fmt(z.re)} and b = ${this.fmt(z.im)}.`,
            mathExpression: `z = ${this.formatComplex(z)}`,
          },
          {
            titleKm: 'គណនាម៉ូឌុល r = √(a² + b²)',
            titleEn: 'Compute modulus r = √(a² + b²)',
            detailKm: `r = √((${this.fmt(z.re)})² + (${this.fmt(z.im)})²) = ${this.fmt(r)}។`,
            detailEn: `Modulus r = √(a² + b²) = ${this.fmt(r)}.`,
            mathExpression: `r = |z| = ${this.fmt(r)}`,
          },
          {
            titleKm: 'រកអាគុយម៉ង់ θ និងទម្រង់ត្រីកោណមាត្រ',
            titleEn: 'Find argument θ and trigonometric form',
            detailKm: `cosθ = a/r, sinθ = b/r នាំឱ្យ θ = ${this.fmt(deg)}°។`,
            detailEn: `Argument θ = atan2(b, a) = ${this.fmt(deg)}°.`,
            mathExpression: `z = ${this.fmt(r)}(cos ${this.fmt(deg)}° + i sin ${this.fmt(deg)}°)`,
          },
        ],
        graph: null,
      };
    }

    // Case 3: Conjugate conj(a + bi)
    const conjMatch = normalized.match(/^conj\s*\((.+)\)$/i);
    if (conjMatch) {
      const z = this.evaluateComplex(conjMatch[1]);
      const zBar: ComplexNum = { re: z.re, im: -z.im };
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'COMPLEX',
        result: this.formatComplex(zBar),
        steps: [
          {
            titleKm: 'រកចំនួនកុំផ្លិចឆ្លាស់ z̄ = a − bi',
            titleEn: 'Take the complex conjugate z̄ = a − bi',
            detailKm: 'ប្តូរសញ្ញាផ្នែកនិម្មិត b ទៅជា −b។',
            detailEn: 'Flip the sign of the imaginary component.',
            mathExpression: `z̄ = ${this.formatComplex(zBar)}`,
          },
        ],
        graph: null,
      };
    }

    // Case 4: Complex arithmetic expression (e.g. (3+4i)(1-2i), (2+i)/(1-i))
    const val = this.evaluateComplex(normalized);
    const formatted = this.formatComplex(val);
    const mod = Math.hypot(val.re, val.im);

    return {
      expression: raw,
      normalizedExpression: normalized,
      topic: 'COMPLEX',
      result: formatted,
      steps: [
        {
          titleKm: 'អនុវត្តប្រមាណវិធីក្នុងសំណុំកុំផ្លិច ℂ (i² = −1)',
          titleEn: 'Evaluate complex arithmetic using i² = −1',
          detailKm: 'ពន្លាតកន្សោម ជំនួស i² = −1 ហើយផ្តុំផ្នែកពិត និងផ្នែកនិម្មិតដាច់ដោយឡែក។',
          detailEn: 'Expand operations, substitute i² = −1, and separate real and imaginary parts.',
          mathExpression: `${this.prettify(normalized)} = ${formatted}`,
        },
        {
          titleKm: 'ទម្រង់ពិជគណិត a + bi និងម៉ូឌុល |z|',
          titleEn: 'Standard algebraic form a + bi and modulus',
          detailKm: `ផ្នែកពិត Re(z) = ${this.fmt(val.re)}, ផ្នែកនិម្មិត Im(z) = ${this.fmt(val.im)}, ម៉ូឌុល |z| = ${this.fmt(mod)}។`,
          detailEn: `Real part Re(z) = ${this.fmt(val.re)}, Imaginary part Im(z) = ${this.fmt(val.im)}, |z| = ${this.fmt(mod)}.`,
          mathExpression: `z = ${formatted},   |z| = ${this.fmt(mod)}`,
        },
      ],
      graph: null,
    };
  }

  // =========================================================================
  // 4. អាំងតេក្រាល (INTEGRALS)
  // =========================================================================
  private solveIntegral(raw: string, normalized: string): SolvedMathResult {
    const defMatch = normalized.match(/^int\s*\[\s*([^,\]]+)\s*,\s*([^\]]+)\s*\]\s*\((.+)\)\s*(?:dx)?$/i);
    const indefMatch = normalized.match(/^int\s*\((.+)\)\s*(?:dx)?$/i);

    if (!defMatch && !indefMatch) {
      throw new Error('Use format: int(3x^2 - 2x + 1)dx or int[0,2](3x^2 - 2x + 1)dx');
    }

    const integrand = (defMatch ? defMatch[3] : indefMatch![1]).trim();
    const polyTerms = this.tryParsePolynomial(integrand);

    if (defMatch) {
      const a = this.evaluateReal(defMatch[1], 0);
      const b = this.evaluateReal(defMatch[2], 0);
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        throw new Error('Invalid integration bounds [a, b].');
      }

      if (polyTerms) {
        const antiTerms = polyTerms.map((t) => ({ coeff: t.coeff / (t.exp + 1), exp: t.exp + 1 }));
        const antiStr = this.formatPolyTerms(antiTerms);
        const evalF = (x: number) => antiTerms.reduce((s, t) => s + t.coeff * Math.pow(x, t.exp), 0);
        const fb = evalF(b);
        const fa = evalF(a);
        const area = fb - fa;
        const fIntegrand = (x: number) => polyTerms.reduce((s, t) => s + t.coeff * Math.pow(x, t.exp), 0);

        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'INTEGRAL',
          result: this.fmt(area),
          steps: [
            {
              titleKm: 'រកព្រីមីទីវ F(x) តាមរូបមន្ត ∫xⁿ dx = xⁿ⁺¹ / (n + 1)',
              titleEn: 'Find the antiderivative F(x) using the power rule',
              detailKm: 'គណនាព្រីមីទីវនៃតួនីមួយៗក្នុងពហុធា។',
              detailEn: 'Integrate each term of the polynomial individually.',
              mathExpression: `F(x) = ${antiStr}`,
            },
            {
              titleKm: `អនុវត្តរូបមន្តញូតុន-ឡៃបនីស F(${this.fmt(b)}) − F(${this.fmt(a)})`,
              titleEn: `Apply Fundamental Theorem F(${this.fmt(b)}) − F(${this.fmt(a)})`,
              detailKm: `គណនា F(${this.fmt(b)}) = ${this.fmt(fb)} និង F(${this.fmt(a)}) = ${this.fmt(fa)}។`,
              detailEn: `Evaluate antiderivative at upper bound (${this.fmt(fb)}) and lower bound (${this.fmt(fa)}).`,
              mathExpression: `${this.fmt(fb)} − (${this.fmt(fa)}) = ${this.fmt(area)}`,
            },
          ],
          graph: this.buildGraph(`f(x) = ${this.prettify(integrand)}`, fIntegrand, [a, b], (a + b) / 2),
        };
      }

      // Non-polynomial definite integral via composite Simpson's rule
      const f = (x: number) => this.evaluateReal(integrand, x);
      const area = this.snapClean(this.simpsonIntegrate(f, a, b, 200));
      if (!Number.isFinite(area)) {
        throw new Error('Could not integrate this function on the given interval.');
      }

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'INTEGRAL',
        result: this.fmt(area),
        steps: [
          {
            titleKm: `រៀបចំអាំងតេក្រាលកំណត់លើចន្លោះ [${this.fmt(a)}, ${this.fmt(b)}]`,
            titleEn: `Set up definite integral on [${this.fmt(a)}, ${this.fmt(b)}]`,
            detailKm: 'គណនាផ្ទៃក្រោមខ្សែកោង y = f(x) ពី x = a ដល់ x = b។',
            detailEn: 'Compute signed area under y = f(x) from the lower bound to the upper bound.',
            mathExpression: `∫[${this.fmt(a)}, ${this.fmt(b)}] (${this.prettify(integrand)}) dx`,
          },
          {
            titleKm: 'លទ្ធផលអាំងតេក្រាលកំណត់',
            titleEn: 'Definite integral value',
            detailKm: `តម្លៃអាំងតេក្រាលកំណត់ស្មើ ${this.fmt(area)}។`,
            detailEn: `The definite integral evaluates to ${this.fmt(area)}.`,
            mathExpression: `I = ${this.fmt(area)}`,
          },
        ],
        graph: this.buildGraph(`f(x) = ${this.prettify(integrand)}`, f, [a, b], (a + b) / 2),
      };
    }

    // Indefinite integral (polynomial)
    if (!polyTerms) {
      throw new Error('For indefinite integrals int(...)dx, enter a polynomial (or use bounds int[a,b](...)dx for trig/exp).');
    }

    const antiTerms = polyTerms.map((t) => ({ coeff: t.coeff / (t.exp + 1), exp: t.exp + 1 }));
    const antiStr = this.formatPolyTerms(antiTerms);

    return {
      expression: raw,
      normalizedExpression: normalized,
      topic: 'INTEGRAL',
      result: `${antiStr} + C`,
      steps: [
        {
          titleKm: 'បំបែកអាំងតេក្រាលតាមតួនីមួយៗ',
          titleEn: 'Split integral across polynomial terms',
          detailKm: 'ប្រើលក្ខណៈលីនេអ៊ែរនៃអាំងតេក្រាលមិនកំណត់។',
          detailEn: 'Apply linearity of indefinite integration.',
          mathExpression: `∫(${this.prettify(integrand)}) dx`,
        },
        {
          titleKm: 'អនុវត្តរូបមន្ត ∫a·xⁿ dx = a·xⁿ⁺¹ / (n + 1) + C',
          titleEn: 'Apply integration power rule and add constant C',
          detailKm: 'បូកនិទស្សន្តនឹង 1 រួចចែកនឹងនិទស្សន្តថ្មី និងបន្ថែមចំនួនថេរ C ∈ ℝ។',
          detailEn: 'Increase each power by 1, divide by the new exponent, and add integration constant C.',
          mathExpression: `F(x) = ${antiStr} + C`,
        },
      ],
      graph: null,
    };
  }

  // =========================================================================
  // 5. សមីការឌីផេរ៉ង់ស្យែល (DIFFERENTIAL EQUATIONS)
  // =========================================================================
  private solveDifferentialEquation(raw: string, normalized: string): SolvedMathResult {
    const parts = normalized.split('=');
    if (parts.length !== 2) {
      throw new Error("Use format: y' + 2y = 0, y' + 2y = 6, or y'' - 5y' + 6y = 0");
    }

    const lhs = parts[0].replace(/\s+/g, '');
    const rhsVal = this.evaluateReal(parts[1].trim(), 0);
    if (!Number.isFinite(rhsVal)) {
      throw new Error('Right-hand side of Grade 12 linear differential equation must be a constant (e.g., 0 or 6).');
    }

    // Parse coefficients of y'', y', y from lhs
    let a = 0; // coeff of y''
    let b = 0; // coeff of y'
    let c = 0; // coeff of y

    const tokenRegex = /[+-]?(?:\d+(?:\.\d+)?)?y(?:''|')?/gi;
    const matched = lhs.match(tokenRegex);
    if (!matched || matched.join('') !== lhs) {
      throw new Error("Supported Grade 12 forms: ay' + by = c or ay'' + by' + cy = 0");
    }

    for (const term of matched) {
      if (term.endsWith("''")) {
        a += this.parseCoeff(term.slice(0, -3));
      } else if (term.endsWith("'")) {
        b += this.parseCoeff(term.slice(0, -2));
      } else {
        c += this.parseCoeff(term.slice(0, -1));
      }
    }

    // 1st-order: b*y' + c*y = rhsVal
    if (Math.abs(a) < 1e-9) {
      if (Math.abs(b) < 1e-9) {
        throw new Error("Differential equation must include y' or y''.");
      }
      const k = -c / b;
      const expTerm = Math.abs(k) < 1e-9 ? '1' : `e^(${this.formatCoeffX(k)})`;
      if (Math.abs(rhsVal) < 1e-9) {
        const result = `y = C${expTerm === '1' ? '' : expTerm}`;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'DIFFERENTIAL_EQUATION',
          result,
          steps: [
            {
              titleKm: "រៀបចំសមីការឌីផេរ៉ង់ស្យែលលំដាប់ទី១ ទៅជា y' = k·y",
              titleEn: "Rewrite 1st-order ODE in standard form y' = k·y",
              detailKm: `យើងទទួលបានមេគុណ k = −c / b = ${this.fmt(k)}។`,
              detailEn: `Isolating y' gives growth/decay constant k = ${this.fmt(k)}.`,
              mathExpression: `y' = ${this.fmt(k)}y`,
            },
            {
              titleKm: 'សរសេរចម្លើយទូទៅ y = C·e^(kx)',
              titleEn: 'Write general solution y = C·e^(kx)',
              detailKm: 'ចម្លើយទូទៅនៃសមីការឌីផេរ៉ង់ស្យែលលីនេអ៊ែរអូម៉ូសែនលំដាប់ទី១ (C ∈ ℝ)។',
              detailEn: 'General homogeneous solution for arbitrary constant C ∈ ℝ.',
              mathExpression: result,
            },
          ],
          graph: null,
        };
      }

      // Non-homogeneous 1st-order: b*y' + c*y = d
      if (Math.abs(c) < 1e-9) {
        const slope = rhsVal / b;
        const result = `y = ${this.formatCoeffX(slope)} + C`;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'DIFFERENTIAL_EQUATION',
          result,
          steps: [
            {
              titleKm: "អាំងតេក្រាលផ្ទាល់លើ y' = d/b",
              titleEn: "Integrate y' = d/b directly",
              detailKm: `y' = ${this.fmt(slope)} នាំឱ្យ y = ${this.formatCoeffX(slope)} + C។`,
              detailEn: `Integrating constant slope ${this.fmt(slope)} yields ${result}.`,
              mathExpression: result,
            },
          ],
          graph: null,
        };
      }

      const yp = rhsVal / c;
      const ypSign = yp >= 0 ? `+ ${this.fmt(yp)}` : `− ${this.fmt(Math.abs(yp))}`;
      const result = `y = C${expTerm} ${ypSign}`;
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'DIFFERENTIAL_EQUATION',
        result,
        steps: [
          {
            titleKm: "រកចម្លើយទូទៅនៃសមីការអូម៉ូសែន (by' + cy = 0)",
            titleEn: 'Solve the homogeneous equation',
            detailKm: `ចម្លើយអូម៉ូសែនគឺ y_h = C${expTerm}។`,
            detailEn: `Homogeneous solution is y_h = C${expTerm}.`,
            mathExpression: `y_h = C${expTerm}`,
          },
          {
            titleKm: 'រកចម្លើយពិសេសជាចំនួនថេរ y_p = d / c',
            titleEn: 'Find constant particular solution y_p = d / c',
            detailKm: `ដោយ y_p' = 0 យើងបាន ${this.fmt(c)}·y_p = ${this.fmt(rhsVal)} នាំឱ្យ y_p = ${this.fmt(yp)}។`,
            detailEn: `Setting y_p' = 0 gives y_p = ${this.fmt(rhsVal)} / ${this.fmt(c)} = ${this.fmt(yp)}.`,
            mathExpression: `y_p = ${this.fmt(yp)}`,
          },
          {
            titleKm: 'បូកចម្លើយទូទៅ y = y_h + y_p',
            titleEn: 'Combine general solution y = y_h + y_p',
            detailKm: 'ចម្លើយទូទៅគឺផលបូករវាងចម្លើយអូម៉ូសែន និងចម្លើយពិសេស។',
            detailEn: 'Add homogeneous and particular solutions.',
            mathExpression: result,
          },
        ],
        graph: null,
      };
    }

    // 2nd-order homogeneous: a*y'' + b*y' + c*y = 0
    if (Math.abs(rhsVal) > 1e-9) {
      throw new Error("For 2nd-order Grade 12 differential equations, use homogeneous form ay'' + by' + cy = 0.");
    }

    const delta = b * b - 4 * a * c;
    const steps: MathStep[] = [
      {
        titleKm: 'សរសេរសមីការសម្គាល់ ar² + br + c = 0',
        titleEn: 'Write the characteristic equation ar² + br + c = 0',
        detailKm: `ជំនួស y'' ដោយ r², y' ដោយ r និង y ដោយ 1 (a = ${this.fmt(a)}, b = ${this.fmt(b)}, c = ${this.fmt(c)})។`,
        detailEn: `Replace y'' → r², y' → r, y → 1 with a = ${this.fmt(a)}, b = ${this.fmt(b)}, c = ${this.fmt(c)}.`,
        mathExpression: `Δ = (${this.fmt(b)})² − 4(${this.fmt(a)})(${this.fmt(c)}) = ${this.fmt(delta)}`,
      },
    ];

    let result: string;
    if (delta > 1e-9) {
      const sq = Math.sqrt(delta);
      const r1 = (-b + sq) / (2 * a);
      const r2 = (-b - sq) / (2 * a);
      result = `y = C₁e^(${this.formatCoeffX(r1)}) + C₂e^(${this.formatCoeffX(r2)})`;
      steps.push(
        {
          titleKm: 'គណនាឫសពិតពីរផ្សេងគ្នា r₁ និង r₂ (Δ > 0)',
          titleEn: 'Find two distinct real roots r₁, r₂ (Δ > 0)',
          detailKm: `ដោយ Δ = ${this.fmt(delta)} > 0 យើងបាន r₁ = ${this.fmt(r1)} និង r₂ = ${this.fmt(r2)}។`,
          detailEn: `Distinct roots: r₁ = ${this.fmt(r1)} and r₂ = ${this.fmt(r2)}.`,
          mathExpression: `r₁ = ${this.fmt(r1)},   r₂ = ${this.fmt(r2)}`,
        },
        {
          titleKm: 'សរសេរចម្លើយទូទៅនៃសមីការឌីផេរ៉ង់ស្យែល',
          titleEn: 'Write the general solution',
          detailKm: 'ប្រើទម្រង់ y = C₁e^(r₁x) + C₂e^(r₂x) (C₁, C₂ ∈ ℝ)។',
          detailEn: 'Combine exponential basis solutions y = C₁e^(r₁x) + C₂e^(r₂x).',
          mathExpression: result,
        },
      );
    } else if (Math.abs(delta) <= 1e-9) {
      const r0 = -b / (2 * a);
      result = `y = (C₁x + C₂)e^(${this.formatCoeffX(r0)})`;
      steps.push(
        {
          titleKm: 'គណនាឫសឌុប r₀ = −b / (2a) (Δ = 0)',
          titleEn: 'Find repeated root r₀ (Δ = 0)',
          detailKm: `ដោយ Δ = 0 យើងបានឫសឌុប r₀ = ${this.fmt(r0)}។`,
          detailEn: `Repeated root r₀ = ${this.fmt(r0)}.`,
          mathExpression: `r₀ = ${this.fmt(r0)}`,
        },
        {
          titleKm: 'សរសេរចម្លើយទូទៅ y = (C₁x + C₂)e^(r₀x)',
          titleEn: 'Write repeated-root general solution',
          detailKm: 'ប្រើទម្រង់ចម្លើយសម្រាប់ករណី Δ = 0 (C₁, C₂ ∈ ℝ)។',
          detailEn: 'Apply standard repeated-root form (C₁x + C₂)e^(r₀x).',
          mathExpression: result,
        },
      );
    } else {
      const alpha = -b / (2 * a);
      const beta = Math.sqrt(-delta) / Math.abs(2 * a);
      const expPrefix = Math.abs(alpha) < 1e-9 ? '' : `e^(${this.formatCoeffX(alpha)})`;
      const bx = this.formatCoeffX(beta);
      result = `y = ${expPrefix}(C₁cos(${bx}) + C₂sin(${bx}))`;
      steps.push(
        {
          titleKm: 'គណនាឫសកុំផ្លិច r = α ± βi (Δ < 0)',
          titleEn: 'Find complex roots r = α ± βi (Δ < 0)',
          detailKm: `ដោយ Δ = ${this.fmt(delta)} < 0 យើងបាន α = ${this.fmt(alpha)} និង β = ${this.fmt(beta)}។`,
          detailEn: `Complex conjugate roots with α = ${this.fmt(alpha)} and β = ${this.fmt(beta)}.`,
          mathExpression: `r = ${this.fmt(alpha)} ± ${this.fmt(beta)}i`,
        },
        {
          titleKm: 'សរសេរចម្លើយទូទៅ y = e^(αx)(C₁cos(βx) + C₂sin(βx))',
          titleEn: 'Write oscillatory general solution',
          detailKm: 'ប្រើទម្រង់ត្រីកោណមាត្រសម្រាប់ករណី Δ < 0 (C₁, C₂ ∈ ℝ)។',
          detailEn: 'Use trigonometric basis e^(αx)(C₁cos(βx) + C₂sin(βx)).',
          mathExpression: result,
        },
      );
    }

    return {
      expression: raw,
      normalizedExpression: normalized,
      topic: 'DIFFERENTIAL_EQUATION',
      result,
      steps,
      graph: null,
    };
  }

  // =========================================================================
  // 6. អនុគមន៍ (FUNCTIONS & DERIVATIVES)
  // =========================================================================
  private solveFunction(raw: string, normalized: string): SolvedMathResult {
    const derivMatch = normalized.match(/^d\/dx\s*\((.+)\)$/i);
    if (derivMatch) {
      const inner = derivMatch[1].trim();
      const terms = this.tryParsePolynomial(inner);
      if (!terms) {
        throw new Error('Enter a polynomial inside d/dx(...), e.g., d/dx(x^3 - 3x + 2).');
      }
      const dTerms = this.differentiatePoly(terms);
      const dStr = this.formatPolyTerms(dTerms);
      const evalD = (x: number) => dTerms.reduce((s, t) => s + t.coeff * Math.pow(x, t.exp), 0);
      const roots = this.findNumericRoots(evalD, -10, 10);

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'FUNCTION',
        result: `f'(x) = ${dStr}`,
        steps: [
          {
            titleKm: 'អនុវត្តរូបមន្តដេរីវេនៃពហុធា d/dx(a·xⁿ) = a·n·xⁿ⁻¹',
            titleEn: 'Apply the power rule to each term',
            detailKm: 'គណនាដេរីវេតាមតួនីមួយៗនៃអនុគមន៍ (ដេរីវេចំនួនថេរស្មើ 0)។',
            detailEn: 'Differentiate each polynomial term individually.',
            mathExpression: `f'(x) = ${dStr}`,
          },
        ],
        graph: this.buildGraph(`f'(x) = ${dStr}`, evalD, roots, 0),
      };
    }

    const eqMatch = normalized.match(/^(?:f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\)|y)\s*=\s*(.+)$/i);
    if (!eqMatch) {
      throw new Grade12ScopeError();
    }

    const rhs = eqMatch[1].trim();
    const f = (x: number) => this.evaluateReal(rhs, x);
    const y0 = f(0);
    const roots = this.findNumericRoots(f, -10, 10);
    const polyTerms = this.tryParsePolynomial(rhs);

    const steps: MathStep[] = [
      {
        titleKm: 'កំណត់ដែនកំណត់ និងចំណុចកាត់អ័ក្ស y',
        titleEn: 'Determine domain and y-intercept',
        detailKm: Number.isFinite(y0)
          ? `ជំនួស x = 0 យើងបានចំណុចកាត់អ័ក្ស y គឺ (0, ${this.fmt(y0)})។`
          : 'អនុគមន៍មិនកំណត់ត្រង់ x = 0។',
        detailEn: Number.isFinite(y0)
          ? `Evaluating at x = 0 yields y-intercept (0, ${this.fmt(y0)}).`
          : 'Function is undefined at x = 0.',
        mathExpression: Number.isFinite(y0) ? `f(0) = ${this.fmt(y0)}` : 'x ≠ 0',
      },
    ];

    let resultSummary = '';

    if (polyTerms) {
      const dTerms = this.differentiatePoly(polyTerms);
      const dStr = this.formatPolyTerms(dTerms);
      const evalD = (x: number) => dTerms.reduce((s, t) => s + t.coeff * Math.pow(x, t.exp), 0);
      const critPts = this.findNumericRoots(evalD, -10, 10);

      steps.push({
        titleKm: "គណនាដេរីវេទី១ f'(x) ដើម្បីសិក្សាអថេរភាព",
        titleEn: "Compute first derivative f'(x) for monotonicity",
        detailKm: 'ដេរីវេទី១ បង្ហាញពីចន្លោះកើន ចន្លោះចុះ និងចំណុចបរមានៃខ្សែកោង។',
        detailEn: 'The first derivative identifies increasing/decreasing intervals and local extrema.',
        mathExpression: `f'(x) = ${dStr}`,
      });

      const critDesc =
        critPts.length > 0
          ? critPts.map((cx) => `(${this.fmt(cx)}, ${this.fmt(f(cx))})`).join(' ,  ')
          : 'គ្មានចំណុចបរមា / None';

      steps.push({
        titleKm: "រកចំណុចបរមា (f'(x) = 0)",
        titleEn: "Locate critical points / extrema (f'(x) = 0)",
        detailKm:
          critPts.length > 0
            ? `ដោះស្រាយ f'(x) = 0 យើងបានចំណុចបរមា៖ ${critDesc}។`
            : 'ដេរីវេមិនសូន្យលើចន្លោះ [-10, 10] ទេ។',
        detailEn:
          critPts.length > 0
            ? `Solving f'(x) = 0 yields extrema at ${critDesc}.`
            : 'No critical points found in [-10, 10].',
        mathExpression: critDesc,
      });

      resultSummary = `f'(x) = ${dStr}` + (critPts.length > 0 ? ` | Extrema: ${critDesc}` : '');
    } else {
      const rootStr = roots.length > 0 ? roots.map((r) => `x = ${this.fmt(r)}`).join(', ') : `f(0) = ${this.fmt(y0)}`;
      steps.push({
        titleKm: 'រកឫសប្រសព្វជាមួយអ័ក្ស x (f(x) = 0)',
        titleEn: 'Locate real x-intercepts',
        detailKm: roots.length > 0 ? `ខ្សែកោងកាត់អ័ក្ស x ត្រង់ ${rootStr}។` : 'មិនមានឫសពិតលើ [-10, 10] ទេ។',
        detailEn: roots.length > 0 ? `Curve crosses the x-axis at ${rootStr}.` : 'No real zeros in [-10, 10].',
        mathExpression: rootStr,
      });
      resultSummary = rootStr;
    }

    return {
      expression: raw,
      normalizedExpression: normalized,
      topic: 'FUNCTION',
      result: resultSummary,
      steps,
      graph: this.buildGraph(`f(x) = ${this.prettify(rhs)}`, f, roots, 0),
    };
  }

  // =========================================================================
  // 7. ធរណីមាត្រ (3D SPACE GEOMETRY & CONICS)
  // =========================================================================
  private isConicEquation(normalized: string): boolean {
    return /^x\^2\s*\/\s*\d+(?:\.\d+)?\s*[+-]\s*y\^2\s*\/\s*\d+(?:\.\d+)?\s*=\s*1$/i.test(normalized);
  }

  private solveGeometry(raw: string, normalized: string): SolvedMathResult {
    // Conics: Ellipse or Hyperbola x^2/A + y^2/B = 1
    const conic = normalized.match(/^x\^2\s*\/\s*(\d+(?:\.\d+)?)\s*([+-])\s*y\^2\s*\/\s*(\d+(?:\.\d+)?)\s*=\s*1$/i);
    if (conic) {
      const aSq = Number(conic[1]);
      const sign = conic[2];
      const bSq = Number(conic[3]);
      const a = Math.sqrt(aSq);
      const b = Math.sqrt(bSq);

      if (sign === '+') {
        const major = Math.max(a, b);
        const minor = Math.min(a, b);
        const c = Math.sqrt(Math.abs(aSq - bSq));
        const horizontal = aSq >= bSq;
        const foci = horizontal ? `(±${this.fmt(c)}, 0)` : `(0, ±${this.fmt(c)})`;
        const vertices = horizontal ? `(±${this.fmt(major)}, 0)` : `(0, ±${this.fmt(major)})`;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'GEOMETRY',
          result: `Ellipse: a=${this.fmt(major)}, b=${this.fmt(minor)}, c=${this.fmt(c)}`,
          steps: [
            {
              titleKm: 'កំណត់ប្រភេទកោនិក (អេលីប) និងកន្លះអ័ក្ស a, b',
              titleEn: 'Identify Ellipse and semi-axes a, b',
              detailKm: `សមីការអេលីបមានផ្ចិត O(0,0), កន្លះអ័ក្សធំ a = ${this.fmt(major)} និងកន្លះអ័ក្សតូច b = ${this.fmt(minor)}។`,
              detailEn: `Centered at O(0,0) with semi-major axis a = ${this.fmt(major)} and semi-minor axis b = ${this.fmt(minor)}.`,
              mathExpression: `a = ${this.fmt(major)},  b = ${this.fmt(minor)}`,
            },
            {
              titleKm: 'គណនាចម្ងាយកំណុំ c = √(a² − b²) និងកំពូល',
              titleEn: 'Compute focal distance c = √(a² − b²) and vertices',
              detailKm: `កំពូលធំ ${vertices} និងកំណុំ F₁, F₂ ${foci}។`,
              detailEn: `Major vertices at ${vertices} and foci at ${foci}.`,
              mathExpression: `c = ${this.fmt(c)},  F = ${foci}`,
            },
          ],
          graph: null,
        };
      } else {
        const c = Math.sqrt(aSq + bSq);
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'GEOMETRY',
          result: `Hyperbola: a=${this.fmt(a)}, b=${this.fmt(b)}, c=${this.fmt(c)}`,
          steps: [
            {
              titleKm: 'កំណត់ប្រភេទកោនិក (អ៊ីពែបូល) និងប៉ារ៉ាម៉ែត្រ a, b',
              titleEn: 'Identify Hyperbola parameters a, b',
              detailKm: `អ៊ីពែបូលមានផ្ចិត O(0,0), a = ${this.fmt(a)}, b = ${this.fmt(b)} និងអាស៊ីមតូត y = ±(${this.fmt(b)}/${this.fmt(a)})x។`,
              detailEn: `Centered at O(0,0) with a = ${this.fmt(a)}, b = ${this.fmt(b)}, asymptotes y = ±(${this.fmt(b)}/${this.fmt(a)})x.`,
              mathExpression: `a = ${this.fmt(a)},  b = ${this.fmt(b)}`,
            },
            {
              titleKm: 'គណនាចម្ងាយកំណុំ c = √(a² + b²)',
              titleEn: 'Compute focal distance c = √(a² + b²)',
              detailKm: `កំណុំទាំងពីរគឺ F₁(−${this.fmt(c)}, 0) និង F₂(${this.fmt(c)}, 0)។`,
              detailEn: `Foci located at (±${this.fmt(c)}, 0).`,
              mathExpression: `c = ${this.fmt(c)},  F = (±${this.fmt(c)}, 0)`,
            },
          ],
          graph: null,
        };
      }
    }

    // 3D Vector operations: dist((x1,y1,z1),(x2,y2,z2)), dot(...), cross(...), plane(A, n)
    const vecMatch = normalized.match(
      /^(dist|dot|cross|plane)\s*\(\s*\(([^)]+)\)\s*,\s*\(([^)]+)\)\s*\)$/i,
    );
    if (!vecMatch) {
      throw new Error('Use 3D Geometry format: dist((1,2,3),(4,6,3)), dot((2,-1,3),(1,4,-2)), cross((1,2,3),(4,5,6)), or plane((1,2,3),(2,-1,1))');
    }

    const op = vecMatch[1].toLowerCase();
    const u = this.parseVec3(vecMatch[2]);
    const v = this.parseVec3(vecMatch[3]);

    if (op === 'dist') {
      const dx = v[0] - u[0];
      const dy = v[1] - u[1];
      const dz = v[2] - u[2];
      const sq = dx * dx + dy * dy + dz * dz;
      const d = Math.sqrt(sq);
      const mid = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2];

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: `AB = ${this.fmt(d)} (√${this.fmt(sq)})`,
        steps: [
          {
            titleKm: 'រកកូអរដោនេវ៉ិចទ័រ AB→ = B − A',
            titleEn: 'Compute displacement vector AB→ = B − A',
            detailKm: `ដកកូអរដោនេចំណុច A ចេញពីចំណុច B។`,
            detailEn: 'Subtract coordinates of point A from point B.',
            mathExpression: `AB→ = (${this.fmt(dx)}, ${this.fmt(dy)}, ${this.fmt(dz)})`,
          },
          {
            titleKm: 'គណនាចម្ងាយ AB = √(Δx² + Δy² + Δz²) និងចំណុចកណ្តាល',
            titleEn: 'Compute 3D distance and midpoint I',
            detailKm: `ចម្ងាយ AB = √${this.fmt(sq)} = ${this.fmt(d)} និងចំណុចកណ្តាល I(${mid.map((m) => this.fmt(m)).join(', ')})។`,
            detailEn: `Distance AB = ${this.fmt(d)} and midpoint I(${mid.map((m) => this.fmt(m)).join(', ')}).`,
            mathExpression: `AB = ${this.fmt(d)},  I(${mid.map((m) => this.fmt(m)).join(', ')})`,
          },
        ],
        graph: null,
      };
    }

    if (op === 'dot') {
      const dotVal = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      const magU = Math.hypot(u[0], u[1], u[2]);
      const magV = Math.hypot(v[0], v[1], v[2]);
      const cosTheta = magU * magV > 0 ? Math.max(-1, Math.min(1, dotVal / (magU * magV))) : 0;
      const deg = (Math.acos(cosTheta) * 180) / Math.PI;
      const orthoNote = Math.abs(dotVal) < 1e-9 ? ' (u⃗ ⊥ v⃗)' : '';

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: `u⃗ · v⃗ = ${this.fmt(dotVal)}${orthoNote}`,
        steps: [
          {
            titleKm: 'អនុវត្តរូបមន្តផលគុណស្កាលែក្នុងលំហ u⃗ · v⃗ = x₁x₂ + y₁y₂ + z₁z₂',
            titleEn: 'Apply 3D dot product formula',
            detailKm: 'គុណកូអរដោនេដែលត្រូវគ្នា រួចបូកចូលគ្នា។',
            detailEn: 'Multiply corresponding components and sum them.',
            mathExpression: `(${this.fmt(u[0])})(${this.fmt(v[0])}) + (${this.fmt(u[1])})(${this.fmt(v[1])}) + (${this.fmt(u[2])})(${this.fmt(v[2])}) = ${this.fmt(dotVal)}`,
          },
          {
            titleKm: 'គណនាមុំ θ រវាងវ៉ិចទ័រទាំងពីរ',
            titleEn: 'Compute angle θ between the vectors',
            detailKm:
              Math.abs(dotVal) < 1e-9
                ? 'ដោយ u⃗ · v⃗ = 0 នោះវ៉ិចទ័រទាំងពីរកែងគ្នា (θ = 90°)។'
                : `‖u⃗‖ = ${this.fmt(magU)}, ‖v⃗‖ = ${this.fmt(magV)} នាំឱ្យ θ ≈ ${this.fmt(deg)}°។`,
            detailEn:
              Math.abs(dotVal) < 1e-9
                ? 'Dot product is 0, so the vectors are orthogonal (θ = 90°).'
                : `Using cosθ = (u⃗·v⃗)/(‖u⃗‖‖v⃗‖) gives θ ≈ ${this.fmt(deg)}°.`,
            mathExpression: `θ ≈ ${this.fmt(deg)}°`,
          },
        ],
        graph: null,
      };
    }

    if (op === 'cross') {
      const cx = u[1] * v[2] - u[2] * v[1];
      const cy = u[2] * v[0] - u[0] * v[2];
      const cz = u[0] * v[1] - u[1] * v[0];
      const mag = Math.hypot(cx, cy, cz);
      const triArea = mag / 2;

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: `(${this.fmt(cx)}, ${this.fmt(cy)}, ${this.fmt(cz)})`,
        steps: [
          {
            titleKm: 'គណនាផលគុណវ៉ិចទ័រ u⃗ × v⃗ តាមដេទែមីណង់',
            titleEn: 'Compute 3D cross product u⃗ × v⃗',
            detailKm: 'គណនាកូអរដោនេនីមួយៗ៖ (y₁z₂−z₁y₂, z₁x₂−x₁z₂, x₁y₂−y₁x₂)។',
            detailEn: 'Evaluate determinant components (y₁z₂−z₁y₂, z₁x₂−x₁z₂, x₁y₂−y₁x₂).',
            mathExpression: `u⃗ × v⃗ = (${this.fmt(cx)}, ${this.fmt(cy)}, ${this.fmt(cz)})`,
          },
          {
            titleKm: 'គណនាប្រវែង ‖u⃗ × v⃗‖ និងផ្ទៃត្រីកោណ',
            titleEn: 'Compute magnitude and triangle area S = ½‖u⃗ × v⃗‖',
            detailKm: `ប្រវែង ‖u⃗ × v⃗‖ = ${this.fmt(mag)} និងផ្ទៃត្រីកោណ S = ${this.fmt(triArea)} ឯកតាផ្ទៃ។`,
            detailEn: `Magnitude is ${this.fmt(mag)}; triangle area spanned by u⃗, v⃗ is ${this.fmt(triArea)}.`,
            mathExpression: `‖u⃗ × v⃗‖ = ${this.fmt(mag)},   S△ = ${this.fmt(triArea)}`,
          },
        ],
        graph: null,
      };
    }

    // Plane through point A(u) with normal vector n(v)
    const [x0, y0, z0] = u;
    const [a, b, c] = v;
    const d = -(a * x0 + b * y0 + c * z0);
    const eq = this.formatPlaneEquation(a, b, c, d);

    return {
      expression: raw,
      normalizedExpression: normalized,
      topic: 'GEOMETRY',
      result: eq,
      steps: [
        {
          titleKm: 'រូបមន្តសមីការប្លង់កាត់តាមចំណុច A និងមានវ៉ិចទ័រណរម៉ាល់ n⃗',
          titleEn: 'Apply point-normal plane equation',
          detailKm: `ប្រើរូបមន្ត a(x − x₀) + b(y − y₀) + c(z − z₀) = 0។`,
          detailEn: 'Substitute point A(x₀, y₀, z₀) and normal n⃗(a, b, c).',
          mathExpression: `${this.fmt(a)}(x − ${this.fmt(x0)}) + ${this.fmt(b)}(y − ${this.fmt(y0)}) + ${this.fmt(c)}(z − ${this.fmt(z0)}) = 0`,
        },
        {
          titleKm: 'ពន្លាត និងបង្រួមជាសមីការទូទៅ ax + by + cz + d = 0',
          titleEn: 'Expand into standard plane equation',
          detailKm: `គណនា d = −(${this.fmt(a)}·${this.fmt(x0)} + ${this.fmt(b)}·${this.fmt(y0)} + ${this.fmt(c)}·${this.fmt(z0)}) = ${this.fmt(d)}។`,
          detailEn: `Constant term d = ${this.fmt(d)}.`,
          mathExpression: eq,
        },
      ],
      graph: null,
    };
  }

  // =========================================================================
  // Shared Safe Math Evaluators & Helpers
  // =========================================================================
  private tryParsePolynomial(expr: string): { coeff: number; exp: number }[] | null {
    const cleaned = expr.replace(/\s+/g, '');
    const termRegex = /[+-]?(?:(?:\d+(?:\.\d+)?)?x(?:\^\d+)?|\d+(?:\.\d+)?)/gi;
    const matches = cleaned.match(termRegex);
    if (!matches || matches.join('') !== cleaned) {
      return null;
    }

    const byExp = new Map<number, number>();
    for (const term of matches) {
      const lower = term.toLowerCase();
      if (lower.includes('x')) {
        const [coeffPart, expPart] = lower.split('x');
        const coeff = this.parseCoeff(coeffPart);
        const exp = expPart && expPart.startsWith('^') ? Number(expPart.slice(1)) : 1;
        byExp.set(exp, (byExp.get(exp) ?? 0) + coeff);
      } else {
        byExp.set(0, (byExp.get(0) ?? 0) + Number(lower));
      }
    }

    return [...byExp.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([exp, coeff]) => ({ coeff, exp }));
  }

  private differentiatePoly(terms: { coeff: number; exp: number }[]): { coeff: number; exp: number }[] {
    return terms
      .filter((t) => t.exp > 0)
      .map((t) => ({ coeff: t.coeff * t.exp, exp: t.exp - 1 }));
  }

  private formatPolyTerms(terms: { coeff: number; exp: number }[]): string {
    const parts: string[] = [];
    for (const t of terms) {
      if (Math.abs(t.coeff) < 1e-9) continue;
      parts.push(this.formatMonoTerm(t.coeff, t.exp, parts.length === 0));
    }
    return parts.length > 0 ? parts.join(' ') : '0';
  }

  private simpsonIntegrate(fn: (x: number) => number, a: number, b: number, n: number): number {
    const h = (b - a) / n;
    let sum = fn(a) + fn(b);
    for (let i = 1; i < n; i++) {
      const x = a + i * h;
      sum += (i % 2 === 0 ? 2 : 4) * fn(x);
    }
    return (h / 3) * sum;
  }

  private parseVec3(str: string): [number, number, number] {
    const parts = str.split(',').map((s) => this.evaluateReal(s.trim(), 0));
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
      throw new Error('Each 3D point or vector must have 3 coordinates: (x, y, z).');
    }
    return [parts[0], parts[1], parts[2]];
  }

  private formatPlaneEquation(a: number, b: number, c: number, d: number): string {
    const parts: string[] = [];
    const addTerm = (val: number, sym: string) => {
      if (Math.abs(val) < 1e-9) return;
      const isFirst = parts.length === 0;
      const sign = val < 0 ? (isFirst ? '−' : '− ') : isFirst ? '' : '+ ';
      const abs = Math.abs(val);
      const num = sym && Math.abs(abs - 1) < 1e-9 ? '' : this.fmt(abs);
      parts.push(`${sign}${num}${sym}`);
    };
    addTerm(a, 'x');
    addTerm(b, 'y');
    addTerm(c, 'z');
    addTerm(d, '');
    return `${parts.join(' ') || '0'} = 0`;
  }

  private parseCoeff(str: string): number {
    if (str === '' || str === '+') return 1;
    if (str === '-') return -1;
    return Number(str);
  }

  private formatCoeffX(k: number): string {
    if (Math.abs(k) < 1e-9) return '0';
    if (Math.abs(k - 1) < 1e-9) return 'x';
    if (Math.abs(k + 1) < 1e-9) return '−x';
    return `${this.fmt(k)}x`;
  }

  private combination(n: number, k: number): number {
    if (k < 0 || k > n) throw new Error(`Invalid C(${n}, ${k}): require 0 ≤ k ≤ n.`);
    if (k === 0 || k === n) return 1;
    const kk = Math.min(k, n - k);
    let res = 1;
    for (let i = 1; i <= kk; i++) {
      res = (res * (n - kk + i)) / i;
    }
    return Math.round(res);
  }

  private arrangement(n: number, k: number): number {
    if (k < 0 || k > n) throw new Error(`Invalid A(${n}, ${k}): require 0 ≤ k ≤ n.`);
    let res = 1;
    for (let i = 0; i < k; i++) {
      res *= n - i;
    }
    return res;
  }

  private factorial(n: number): number {
    if (n < 0 || n > 170) throw new Error(`Factorial ${n}! out of range.`);
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  private gcd(a: number, b: number): number {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  private evaluateComplex(expr: string): ComplexNum {
    const tokens = this.tokenize(expr);
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const add = (a: ComplexNum, b: ComplexNum): ComplexNum => ({ re: a.re + b.re, im: a.im + b.im });
    const sub = (a: ComplexNum, b: ComplexNum): ComplexNum => ({ re: a.re - b.re, im: a.im - b.im });
    const mul = (a: ComplexNum, b: ComplexNum): ComplexNum => ({
      re: a.re * b.re - a.im * b.im,
      im: a.re * b.im + a.im * b.re,
    });
    const div = (a: ComplexNum, b: ComplexNum): ComplexNum => {
      const denom = b.re * b.re + b.im * b.im;
      if (denom < 1e-12) throw new Error('Division by zero in complex expression.');
      return { re: (a.re * b.re + a.im * b.im) / denom, im: (a.im * b.re - a.re * b.im) / denom };
    };
    const powInt = (base: ComplexNum, exp: number): ComplexNum => {
      const n = Math.round(exp);
      let res: ComplexNum = { re: 1, im: 0 };
      const absN = Math.abs(n);
      for (let i = 0; i < absN; i++) res = mul(res, base);
      return n < 0 ? div({ re: 1, im: 0 }, res) : res;
    };

    const parseAddSub = (): ComplexNum => {
      let left = parseMulDiv();
      while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === '+' ? add(left, right) : sub(left, right);
      }
      return left;
    };

    const parseMulDiv = (): ComplexNum => {
      let left = parseUnary();
      while (
        (peek().type === 'OP' && (peek().value === '*' || peek().value === '/')) ||
        peek().type === 'LPAREN' ||
        peek().type === 'IDENT'
      ) {
        if (peek().type === 'OP') {
          const op = consume().value;
          const right = parseUnary();
          left = op === '*' ? mul(left, right) : div(left, right);
        } else {
          left = mul(left, parseUnary());
        }
      }
      return left;
    };

    const parseUnary = (): ComplexNum => {
      if (peek().type === 'OP' && peek().value === '+') {
        consume();
        return parseUnary();
      }
      if (peek().type === 'OP' && peek().value === '-') {
        consume();
        const v = parseUnary();
        return { re: -v.re, im: -v.im };
      }
      return parsePower();
    };

    const parsePower = (): ComplexNum => {
      const base = parsePrimary();
      if (peek().type === 'OP' && peek().value === '^') {
        consume();
        const exp = parseUnary();
        if (Math.abs(exp.im) > 1e-9) throw new Error('Complex exponents are not supported.');
        return powInt(base, exp.re);
      }
      return base;
    };

    const parsePrimary = (): ComplexNum => {
      const tok = peek();
      if (tok.type === 'NUMBER') {
        consume();
        return { re: Number(tok.value), im: 0 };
      }
      if (tok.type === 'IDENT') {
        consume();
        const name = tok.value.toLowerCase();
        if (name === 'i') return { re: 0, im: 1 };
        if (name === 'pi') return { re: Math.PI, im: 0 };
        if (name === 'e') return { re: Math.E, im: 0 };
        if (name === 'conj' && peek().type === 'LPAREN') {
          consume();
          const arg = parseAddSub();
          if (peek().type !== 'RPAREN') throw new Error('Missing ")" after conj(');
          consume();
          return { re: arg.re, im: -arg.im };
        }
        throw new Error(`Unsupported complex symbol "${tok.value}".`);
      }
      if (tok.type === 'LPAREN') {
        consume();
        const v = parseAddSub();
        if (peek().type !== 'RPAREN') throw new Error('Missing closing ")".');
        consume();
        return v;
      }
      throw new Error(`Unexpected token "${tok.value}".`);
    };

    const res = parseAddSub();
    if (peek().type !== 'EOF') throw new Error(`Unexpected token "${peek().value}".`);
    return res;
  }

  private formatComplex(z: ComplexNum): string {
    const re = Math.abs(z.re) < 1e-9 ? 0 : z.re;
    const im = Math.abs(z.im) < 1e-9 ? 0 : z.im;
    if (im === 0) return this.fmt(re);
    const imAbs = Math.abs(im);
    const imUnit = Math.abs(imAbs - 1) < 1e-9 ? 'i' : `${this.fmt(imAbs)}i`;
    if (re === 0) return im < 0 ? `−${imUnit}` : imUnit;
    return `${this.fmt(re)} ${im < 0 ? '−' : '+'} ${imUnit}`;
  }

  private evaluateReal(expr: string, xVal: number): number {
    const tokens = this.tokenize(expr);
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseAddSub = (): number => {
      let left = parseMulDiv();
      while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseMulDiv = (): number => {
      let left = parseUnary();
      while (
        (peek().type === 'OP' && (peek().value === '*' || peek().value === '/')) ||
        peek().type === 'LPAREN' ||
        peek().type === 'IDENT'
      ) {
        if (peek().type === 'OP') {
          const op = consume().value;
          const right = parseUnary();
          if (op === '/') {
            if (Math.abs(right) < 1e-12) return Number.NaN;
            left = left / right;
          } else {
            left = left * right;
          }
        } else {
          left = left * parseUnary();
        }
      }
      return left;
    };

    const parseUnary = (): number => {
      if (peek().type === 'OP' && peek().value === '+') {
        consume();
        return parseUnary();
      }
      if (peek().type === 'OP' && peek().value === '-') {
        consume();
        return -parseUnary();
      }
      return parsePower();
    };

    const parsePower = (): number => {
      const base = parsePrimary();
      if (peek().type === 'OP' && peek().value === '^') {
        consume();
        const exponent = parseUnary();
        return Math.pow(base, exponent);
      }
      return base;
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (tok.type === 'NUMBER') {
        consume();
        return Number(tok.value);
      }
      if (tok.type === 'IDENT') {
        consume();
        const name = tok.value.toLowerCase();
        if (name === 'x') return xVal;
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        if (peek().type === 'LPAREN') {
          consume();
          const arg = parseAddSub();
          if (peek().type !== 'RPAREN') throw new Error(`Missing ")" after ${name}(`);
          consume();
          return this.applyFunc(name, arg);
        }
        throw new Error(`Unknown identifier "${tok.value}".`);
      }
      if (tok.type === 'LPAREN') {
        consume();
        const val = parseAddSub();
        if (peek().type !== 'RPAREN') throw new Error('Missing closing ")".');
        consume();
        return val;
      }
      throw new Error(`Unexpected token "${tok.value || 'end of input'}".`);
    };

    const result = parseAddSub();
    if (peek().type !== 'EOF') throw new Error(`Unexpected token "${peek().value}".`);
    return result;
  }

  private tokenize(expr: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let num = '';
        while (i < expr.length && /[0-9.]/.test(expr[i])) num += expr[i++];
        tokens.push({ type: 'NUMBER', value: num });
        continue;
      }
      if (/[a-zA-Z]/.test(ch)) {
        let id = '';
        while (i < expr.length && /[a-zA-Z]/.test(expr[i])) id += expr[i++];
        tokens.push({ type: 'IDENT', value: id });
        continue;
      }
      if ('+-*/^'.includes(ch)) {
        tokens.push({ type: 'OP', value: ch });
        i++;
        continue;
      }
      if (ch === '(') {
        tokens.push({ type: 'LPAREN', value: ch });
        i++;
        continue;
      }
      if (ch === ')') {
        tokens.push({ type: 'RPAREN', value: ch });
        i++;
        continue;
      }
      throw new Error(`Unsupported symbol "${ch}".`);
    }
    tokens.push({ type: 'EOF', value: '' });
    return tokens;
  }

  private applyFunc(name: string, arg: number): number {
    switch (name) {
      case 'sqrt':
        return arg < 0 ? Number.NaN : Math.sqrt(arg);
      case 'sin':
        return Math.sin(arg);
      case 'cos':
        return Math.cos(arg);
      case 'tan':
        return Math.tan(arg);
      case 'abs':
        return Math.abs(arg);
      case 'log':
        return arg <= 0 ? Number.NaN : Math.log10(arg);
      case 'ln':
        return arg <= 0 ? Number.NaN : Math.log(arg);
      case 'exp':
        return Math.exp(arg);
      default:
        throw new Error(`Unsupported function "${name}".`);
    }
  }

  private buildGraph(
    label: string,
    fn: (x: number) => number,
    roots: number[],
    centerHint = 0,
  ): MathGraphData | null {
    const center = roots.length > 0 ? roots.reduce((a, b) => a + b, 0) / roots.length : centerHint;
    const span = Math.max(5, ...roots.map((r) => Math.abs(r - center) + 3));
    const xMin = Math.floor(center - span);
    const xMax = Math.ceil(center + span);
    const samples = 90;
    const points: GraphPoint[] = [];

    for (let i = 0; i <= samples; i++) {
      const x = xMin + ((xMax - xMin) * i) / samples;
      const y = fn(x);
      if (Number.isFinite(y) && Math.abs(y) < 1e3) {
        points.push({ x, y });
      }
    }
    if (points.length < 2) return null;

    const ys = points.map((p) => p.y);
    let yMin = Math.min(...ys, -2);
    let yMax = Math.max(...ys, 2);
    const pad = Math.max(1, (yMax - yMin) * 0.14);
    yMin -= pad;
    yMax += pad;

    const y0 = fn(0);
    return {
      label,
      points,
      roots,
      yIntercept: Number.isFinite(y0) ? y0 : null,
      xMin,
      xMax,
      yMin,
      yMax,
    };
  }

  private findNumericRoots(fn: (x: number) => number, min: number, max: number): number[] {
    const roots: number[] = [];
    const steps = 400;
    const dx = (max - min) / steps;
    let prevX = min;
    let prevY = fn(prevX);

    for (let i = 1; i <= steps; i++) {
      const x = min + i * dx;
      const y = fn(x);
      if (Number.isFinite(prevY) && Number.isFinite(y)) {
        if (Math.abs(y) < 1e-6) {
          this.pushUniqueRoot(roots, x);
        } else if (prevY * y < 0) {
          let lo = prevX;
          let hi = x;
          let loY = prevY;
          for (let iter = 0; iter < 30; iter++) {
            const mid = (lo + hi) / 2;
            const midY = fn(mid);
            if (loY * midY <= 0) hi = mid;
            else {
              lo = mid;
              loY = midY;
            }
          }
          this.pushUniqueRoot(roots, (lo + hi) / 2);
        }
      }
      prevX = x;
      prevY = y;
    }
    return roots;
  }

  private pushUniqueRoot(roots: number[], candidate: number): void {
    const rounded = Math.abs(candidate) < 1e-5 ? 0 : this.snapClean(candidate);
    if (!roots.some((r) => Math.abs(r - rounded) < 1e-3)) {
      roots.push(rounded);
    }
  }

  private snapClean(n: number): number {
    const nearInt = Math.round(n);
    if (Math.abs(n - nearInt) < 1e-4) return nearInt;
    return Math.round(n * 10000) / 10000;
  }

  private fmt(n: number): string {
    if (Math.abs(n) < 1e-9) return '0';
    const rounded = Math.round(n * 10000) / 10000;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  }

  private prettify(expr: string): string {
    return expr
      .replace(/\*/g, ' × ')
      .replace(/\//g, ' / ')
      .replace(/\^2/g, '²')
      .replace(/\^3/g, '³')
      .replace(/sqrt\(/g, '√(')
      .replace(/->/g, '→')
      .replace(/\binf\b/gi, '∞')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private formatMonoTerm(coeff: number, exp: number, isFirst: boolean): string {
    const sign = coeff < 0 ? (isFirst ? '−' : '− ') : isFirst ? '' : '+ ';
    const abs = Math.abs(coeff);
    if (exp === 0) return `${sign}${this.fmt(abs)}`;
    const coeffStr = Math.abs(abs - 1) < 1e-9 ? '' : this.fmt(abs);
    const expStr = exp === 1 ? 'x' : exp === 2 ? 'x²' : exp === 3 ? 'x³' : `x^${exp}`;
    return `${sign}${coeffStr}${expStr}`;
  }
}

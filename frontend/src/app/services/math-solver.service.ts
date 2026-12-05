import { Injectable } from '@angular/core';
import {
  GraphPoint,
  MathGraphData,
  MathStep,
  SampleMathPhoto,
  SolvedMathResult,
} from '../models/math.model';
import { differentiateAst, differentiateSymbolic, evalAst } from './symbolic-calculus';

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

    // 1. លីមីត (Limits — supports both lim(...) and A = lim(...) / I = lim(...))
    if (/^(?:[A-Za-z]\s*=\s*)?lim\s*\(/i.test(normalized)) {
      return this.solveLimit(trimmed, normalized.replace(/^[A-Za-z]\s*=\s*/i, ''));
    }

    // 2. អាំងតេក្រាល (Integrals)
    if (/^int(?:\s*\[[^\]]+\])?\s*\(/i.test(normalized)) {
      return this.solveIntegral(trimmed, normalized);
    }

    // 3. សមីការឌីផេរ៉ង់ស្យែល (Differential Equations: y', y'', dy/dx)
    if ((normalized.includes("y'") || /\bdy\s*\/\s*dx\b/i.test(normalized)) && normalized.includes('=')) {
      return this.solveDifferentialEquation(trimmed, normalized);
    }

    // 4. ធរណីមាត្រ (3D Space Geometry & Conics)
    if (
      /^(?:dist|dot|cross|plane|plane3|dplane|sphere|centroid|tetra)\s*\(/i.test(normalized) ||
      this.isConicEquation(normalized)
    ) {
      return this.solveGeometry(trimmed, normalized);
    }

    // 5. ប្រូបាប៊ីលីតេ (Probability: C(n,k), A(n,k), B(n,k,p), P(A)=m/n, n!, cond(...), zscore(...))
    if (this.isProbabilityExpression(normalized)) {
      return this.solveProbability(trimmed, normalized);
    }

    // 6. ចំនួនកុំផ្លិច (Complex Numbers: i, z, |a+bi|, mod(...), arg(...), conj(...))
    if (this.isComplexExpression(normalized)) {
      return this.solveComplex(trimmed, normalized);
    }

    // 7. អនុគមន៍ & ដេរីវេ (Functions, Tangent Line §31, & Derivatives: f(x)=..., y=..., d/dx(...), (...)' )
    if (
      /^(?:f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\)|y)\s*=\s*.+$/i.test(normalized) ||
      /^d\/dx\s*\(.+\)$/i.test(normalized) ||
      /^tangent\s*\(.+,\s*[^,]+\)$/i.test(normalized) ||
      (!normalized.includes('=') && /^\(.+\)\s*'$/.test(normalized))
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
  // 1. លីមីត (LIMITS — Follows all 24 Grade 12 Standard Limit Rules + Worked Form)
  // =========================================================================
  private solveLimit(raw: string, normalized: string): SolvedMathResult {
    const match = normalized.match(
      /^lim\s*\(\s*x\s*->\s*([+-]?(?:inf|\d+(?:\.\d+)?|pi)([+-])?)\s*\)\s*(.+)$/i,
    );
    if (!match) {
      throw new Error(
        'Use format: lim(x->0)(sin(3x)/x), lim(x->0+)(x*ln(x)), lim(x->inf)(ln(x)/x), or lim(x->0)(2^x - 3^x)/(4^x - 5^x)',
      );
    }

    const fullTarget = match[1].toLowerCase();
    const expr = match[3].trim();
    const compact = this.stripOuterParens(expr).replace(/\s+/g, '');
    const f = (x: number) => this.evaluateReal(expr, x);

    // Check exact textbook Grade 12 standard rules first!
    const exactMatch = this.tryStandardLimitRule(raw, normalized, fullTarget, expr, compact, f);
    if (exactMatch) {
      return exactMatch;
    }

    // Infinity limits (x -> +inf or x -> -inf)
    if (fullTarget === 'inf' || fullTarget === '+inf' || fullTarget === '-inf') {
      const sign = fullTarget === '-inf' ? -1 : 1;
      const v1 = f(sign * 1e3);
      const v2 = f(sign * 1e4);
      const v3 = f(sign * 1e5);

      const targetLabel = sign > 0 ? '+∞' : '−∞';
      let result: string;
      let detailKm: string;
      let detailEn: string;

      if (!Number.isFinite(v3) && Number.isFinite(v1) && Math.abs(v1) > 1e2) {
        result = v1 > 0 ? '+∞' : '−∞';
        detailKm = `នៅពេល x → ${targetLabel} កន្សោមកើន/ថយឥតកំណត់ទៅរក ${result}។`;
        detailEn = `As x → ${targetLabel}, the expression diverges to ${result}.`;
      } else if (!Number.isFinite(v3)) {
        throw new Error('Could not evaluate limit at infinity for this expression.');
      } else if (Math.abs(v3) > 1e5 && Math.abs(v3) > Math.abs(v2) * 1.3) {
        result = v3 > 0 ? '+∞' : '−∞';
        detailKm = `នៅពេល x → ${targetLabel} តម្លៃអនុគមន៍កើន/ថយឥតកំណត់ទៅរក ${result}។`;
        detailEn = `As x → ${targetLabel}, the magnitude grows unbounded toward ${result}.`;
      } else {
        result = this.formatLimitConstant(v3);
        detailKm = `វិភាគតួដឺក្រេខ្ពស់បំផុត ឬ រូបមន្តលីមីតកំណត់សំគាល់ នៅពេល x → ${targetLabel} យើងបានលីមីតស្មើ ${result}។`;
        detailEn = `Evaluating dominant asymptotic behavior as x → ${targetLabel} converges to ${result}.`;
      }

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'LIMIT',
        result,
        steps: [
          {
            titleKm: `ពិនិត្យរាងមិនកំណត់នៅពេល x → ${targetLabel}`,
            titleEn: `Analyze asymptotic form as x → ${targetLabel}`,
            detailKm: 'ពិនិត្យរាងមិនកំណត់ (∞/∞, +∞ − ∞, ឬ 1^∞) និងអនុវត្តលីមីតកំណត់សំគាល់។',
            detailEn: 'Check indeterminate forms (∞/∞, +∞ − ∞, or 1^∞) and apply standard limit rules.',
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

    // One-sided or two-sided finite limit
    const side: '+' | '-' | 'both' =
      fullTarget.endsWith('+') && fullTarget.length > 1
        ? '+'
        : fullTarget.endsWith('-') && fullTarget.length > 1
          ? '-'
          : 'both';
    const baseStr = side === 'both' ? fullTarget : fullTarget.slice(0, -1);
    const a = baseStr === 'pi' ? Math.PI : Number(baseStr);
    const targetDisp = `${this.fmt(a)}${side === '+' ? '⁺' : side === '-' ? '⁻' : ''}`;

    const direct = side === 'both' ? f(a) : Number.NaN;
    const steps: MathStep[] = [];
    let result: string;

    if (Number.isFinite(direct)) {
      result = this.formatLimitConstant(direct);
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
          detailKm: `លីមីតនៅពេល x → ${targetDisp} ស្មើ ${result}។`,
          detailEn: `The limit as x approaches ${targetDisp} equals ${result}.`,
          mathExpression: `lim(x→${targetDisp}) = ${result}`,
        },
      );
    } else if (side !== 'both') {
      const dir = side === '+' ? 1 : -1;
      const v1 = f(a + dir * 1e-5);
      const v2 = f(a + dir * 1e-7);
      if (!Number.isFinite(v2)) {
        throw new Error(`Could not evaluate one-sided limit at x → ${targetDisp}.`);
      }
      if (Math.abs(v2) > 1e4 && Math.abs(v2) > Math.abs(v1) * 1.2) {
        result = v2 > 0 ? '+∞' : '−∞';
      } else {
        result = this.formatLimitConstant(v2);
      }
      steps.push(
        {
          titleKm: `សិក្សាលីមីតម្ខាងត្រង់ x → ${targetDisp}`,
          titleEn: `Evaluate one-sided limit as x → ${targetDisp}`,
          detailKm: `ពិនិត្យតម្លៃអនុគមន៍នៅពេល x ខិតជិត ${this.fmt(a)} ពីខាង${side === '+' ? 'ស្តាំ (>)' : 'ឆ្វេង (<)'}។`,
          detailEn: `Approach x = ${this.fmt(a)} from the ${side === '+' ? 'right' : 'left'}.`,
          mathExpression: `lim(x→${targetDisp}) ${this.prettify(expr)} = ${result}`,
        },
      );
    } else {
      const eps = 1e-6;
      const rightVal = f(a + eps);
      const leftVal = f(a - eps);

      steps.push({
        titleKm: `ពិនិត្យរាងមិនកំណត់ត្រង់ x = ${this.fmt(a)}`,
        titleEn: `Detect indeterminate form at x = ${this.fmt(a)}`,
        detailKm: 'ជំនួសផ្ទាល់បានរាងមិនកំណត់ (0/0 ឬ 1^∞) ដូច្នេះត្រូវសម្រួល ឬ ប្រើលីមីតកំណត់សំគាល់។',
        detailEn: 'Direct substitution yields an indeterminate form (0/0 or 1^∞); simplify or apply standard limits.',
        mathExpression: `lim(x→${this.fmt(a)}) ${this.prettify(expr)}`,
      });

      if (Number.isFinite(leftVal) && Number.isFinite(rightVal) && Math.abs(leftVal - rightVal) < 1e-2) {
        result = this.formatLimitConstant((leftVal + rightVal) / 2);
        steps.push(
          {
            titleKm: 'ផ្ទៀងផ្ទាត់លីមីតខាងឆ្វេង និងលីមីតខាងស្តាំ',
            titleEn: 'Verify left-hand and right-hand limits match',
            detailKm: `លីមីតខាងឆ្វេង (x→${this.fmt(a)}⁻) និងខាងស្តាំ (x→${this.fmt(a)}⁺) ស្មើគ្នាគឺ ${result}។`,
            detailEn: `Both left-hand and right-hand limits converge to ${result}.`,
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
          detailKm: 'លីមីតខាងឆ្វេងខុសពីលីមីតខាងស្តាំ ដូច្នេះគ្មានលីមីតត្រង់ចំណុចនេះទេ។',
          detailEn: 'Left and right limits disagree, so the limit does not exist.',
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

  private tryStandardLimitRule(
    raw: string,
    normalized: string,
    target: string,
    expr: string,
    compact: string,
    f: (x: number) => number,
  ): SolvedMathResult | null {
    const isPosInf = target === 'inf' || target === '+inf';
    const isNegInf = target === '-inf';
    const isZero = target === '0';
    const isZeroPlus = target === '0+' || target === '0';

    const makeResult = (
      result: string,
      ruleTag: string,
      indeterminate: string | null,
      formula: string,
      detailKm: string,
      detailEn: string,
      center = 0,
    ): SolvedMathResult => ({
      expression: raw,
      normalizedExpression: normalized,
      topic: 'LIMIT',
      result,
      steps: [
        {
          titleKm: indeterminate
            ? `កំណត់រាងមិនកំណត់ (${indeterminate}) និងរូបមន្ត ${ruleTag}`
            : `អនុវត្តលីមីតកំណត់សំគាល់ (${ruleTag})`,
          titleEn: indeterminate
            ? `Identify indeterminate form (${indeterminate}) and rule ${ruleTag}`
            : `Apply standard Grade 12 limit (${ruleTag})`,
          detailKm,
          detailEn,
          mathExpression: formula,
        },
        {
          titleKm: 'លទ្ធផលលីមីតចុងក្រោយ',
          titleEn: 'Final limit value',
          detailKm: `តាមរូបមន្ត ${ruleTag} យើងទទួលបានលីមីតស្មើ ${result}។`,
          detailEn: `By rule ${ruleTag}, the limit evaluates to ${result}.`,
          mathExpression: `lim = ${result}`,
        },
      ],
      graph: this.buildGraph(`f(x) = ${this.prettify(expr)}`, f, [], center),
    });

    // Worked BacII Example from Sheet: lim(x->0) (a^x - b^x) / (c^x - d^x)
    const expDiffRatio = compact.match(
      /^\(?(\d+(?:\.\d+)?)\^x-(\d+(?:\.\d+)?)\^x\)?\/\(?(\d+(?:\.\d+)?)\^x-(\d+(?:\.\d+)?)\^x\)?$/i,
    );
    if (isZero && expDiffRatio) {
      const a = Number(expDiffRatio[1]);
      const b = Number(expDiffRatio[2]);
      const c = Number(expDiffRatio[3]);
      const d = Number(expDiffRatio[4]);
      if (a > 0 && b > 0 && c > 0 && d > 0 && c !== d) {
        const val = (Math.log(a) - Math.log(b)) / (Math.log(c) - Math.log(d));
        const exactForm = `(ln ${this.fmt(a)} − ln ${this.fmt(b)}) / (ln ${this.fmt(c)} − ln ${this.fmt(d)})`;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'LIMIT',
          result: `${exactForm} ≈ ${this.fmt(val)}`,
          steps: [
            {
              titleKm: `ពិនិត្យរាងមិនកំណត់ 0/0 និងដាក់ ${this.fmt(b)}ˣ, ${this.fmt(d)}ˣ ជាកត្តារួម`,
              titleEn: `Resolve 0/0 form by factoring out ${this.fmt(b)}ˣ and ${this.fmt(d)}ˣ`,
              detailKm: `ចែកភាគយកនឹង ${this.fmt(b)}ˣ និងភាគបែងនឹង ${this.fmt(d)}ˣ (ដោយ lim(x→0) ${this.fmt(b)}ˣ/${this.fmt(d)}ˣ = 1)។`,
              detailEn: `Factor ${this.fmt(b)}ˣ from numerator and ${this.fmt(d)}ˣ from denominator (ratio tends to 1 as x→0).`,
              mathExpression: `lim(x→0) [(${this.fmt(a)}/${this.fmt(b)})ˣ − 1] / [(${this.fmt(c)}/${this.fmt(d)})ˣ − 1]`,
            },
            {
              titleKm: 'តាង m = ln(a/b) ⇔ a/b = eᵐ និង n = ln(c/d) ⇔ c/d = eⁿ',
              titleEn: 'Substitute m = ln(a/b) and n = ln(c/d) so a/b = eᵐ, c/d = eⁿ',
              detailKm: `តាង m = ln(${this.fmt(a)}/${this.fmt(b)}) និង n = ln(${this.fmt(c)}/${this.fmt(d)}) ដើម្បីប្រើរូបមន្ត I.8: lim(x→0)(e^(kx)−1)/(kx) = 1។`,
              detailEn: `Let m = ln(${this.fmt(a)}/${this.fmt(b)}) and n = ln(${this.fmt(c)}/${this.fmt(d)}), then apply Rule I.8.`,
              mathExpression: `lim(x→0) [(e^(mx)−1)/(mx) × m] / [(e^(nx)−1)/(nx) × n] = m / n`,
            },
            {
              titleKm: 'ជំនួស m និង n វិញដើម្បីបានចម្លើយ',
              titleEn: 'Substitute back m and n for the exact answer',
              detailKm: `ដោយ ln(a/b) = ln a − ln b យើងទទួលបាន ${exactForm} ≈ ${this.fmt(val)}។`,
              detailEn: `Using ln(a/b) = ln a − ln b gives ${exactForm} ≈ ${this.fmt(val)}.`,
              mathExpression: `I = ${exactForm} ≈ ${this.fmt(val)}`,
            },
          ],
          graph: this.buildGraph(`f(x) = ${this.prettify(expr)}`, f, [], 0),
        };
      }
    }

    // I. Exponential Rules 1 & 2: lim e^x
    if (/^e\^x$/i.test(compact)) {
      if (isNegInf) {
        return makeResult('0', 'I.1 Exponential', null, 'lim(x→−∞) eˣ = 0', 'តាមរូបមន្តអិចស្ប៉ូណង់ស្យែលលេខ ១ នៅពេល x → −∞ នោះ eˣ → 0។', 'By Exponential Rule I.1, eˣ approaches 0 as x → −∞.');
      }
      if (isPosInf) {
        return makeResult('+∞', 'I.2 Exponential', null, 'lim(x→+∞) eˣ = +∞', 'តាមរូបមន្តអិចស្ប៉ូណង់ស្យែលលេខ ២ នៅពេល x → +∞ នោះ eˣ → +∞។', 'By Exponential Rule I.2, eˣ diverges to +∞ as x → +∞.');
      }
    }

    // I. Exponential Rules 3 & 4: x/e^x, x^n/e^x as x -> +inf
    const xOverExp = compact.match(/^x(?:\^(\d+(?:\.\d+)?))?\/e\^x$/i);
    if (isPosInf && xOverExp) {
      const n = xOverExp[1] ? Number(xOverExp[1]) : 1;
      if (n > 0) {
        const tag = n === 1 ? 'I.3 Exponential' : 'I.4 Exponential';
        return makeResult(
          '0',
          tag,
          '∞/∞',
          n === 1 ? 'lim(x→+∞) x / eˣ = 0' : `lim(x→+∞) x^${this.fmt(n)} / eˣ = 0 (n > 0)`,
          'អនុគមន៍អិចស្ប៉ូណង់ស្យែល eˣ កើនលឿនជាងស្វ័យគុណ xⁿ នៅពេល x → +∞ ដូច្នេះផលចែកស្មើ 0។',
          'Exponential growth eˣ dominates polynomial xⁿ as x → +∞, so the ratio tends to 0.',
        );
      }
    }

    // I. Exponential Rules 5 & 6: e^x/x, e^x/x^n as x -> +inf
    const expOverX = compact.match(/^e\^x\/x(?:\^(\d+(?:\.\d+)?))?$/i);
    if (isPosInf && expOverX) {
      const n = expOverX[1] ? Number(expOverX[1]) : 1;
      if (n > 0) {
        const tag = n === 1 ? 'I.5 Exponential' : 'I.6 Exponential';
        return makeResult(
          '+∞',
          tag,
          '∞/∞',
          n === 1 ? 'lim(x→+∞) eˣ / x = +∞' : `lim(x→+∞) eˣ / x^${this.fmt(n)} = +∞ (n > 0)`,
          'អនុគមន៍អិចស្ប៉ូណង់ស្យែល eˣ កើនលឿនជាងស្វ័យគុណ xⁿ នៅពេល x → +∞ ដូច្នេះផលចែកស្មើ +∞។',
          'Exponential growth eˣ dominates polynomial xⁿ as x → +∞, so the ratio tends to +∞.',
        );
      }
    }

    // I. Exponential Rules 7 & 8: (e^(ax) - 1) / (bx) as x -> 0
    const expZero = compact.match(/^\(?e\^\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?-1\)?\/\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?$/i);
    if (isZero && expZero) {
      const a = this.parseCoeff(expZero[1] ?? '');
      const b = this.parseCoeff(expZero[2] ?? '');
      const ratio = a / b;
      const tag = a === 1 && b === 1 ? 'I.7 Exponential' : 'I.8 Exponential';
      return makeResult(
        this.fmt(ratio),
        tag,
        '0/0',
        `lim(x→0) (e^(${this.formatCoeffX(a)}) − 1) / (${this.formatCoeffX(a)}) = 1  ⇒  × (${this.fmt(a)}/${this.fmt(b)}) = ${this.fmt(ratio)}`,
        'ប្រើរូបមន្តលីមីតអិចស្ប៉ូណង់ស្យែល lim(x→0) (e^(ax) − 1) / (ax) = 1។',
        'Apply standard exponential limit lim(x→0) (e^(ax) − 1) / (ax) = 1.',
      );
    }

    // I. Exponential Rules 9 & 10: (1 + ax)^(1/(ax)) as x -> 0
    const onePlusAx = compact.match(/^\(1\+([+-]?\d*(?:\.\d+)?)?\*?x\)\^\(1\/\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?\)$/i);
    if (isZero && onePlusAx) {
      const a = this.parseCoeff(onePlusAx[1] ?? '');
      const b = this.parseCoeff(onePlusAx[2] ?? '');
      const expPow = a / b;
      const ans = Math.abs(expPow - 1) < 1e-9 ? 'e' : `e^${this.fmt(expPow)}`;
      const tag = a === 1 && b === 1 ? 'I.9 Exponential' : 'I.10 Exponential';
      return makeResult(
        ans,
        tag,
        '1^∞',
        a === 1 && b === 1 ? 'lim(x→0) (1 + x)^(1/x) = e' : `lim(x→0) (1 + ax)^(1/(ax)) = e  ⇒  ${ans}`,
        'ប្រើរូបមន្តរាងមិនកំណត់ 1^∞៖ lim(x→0) (1 + ax)^(1/(ax)) = e។',
        'Apply the 1^∞ standard Euler limit lim(x→0) (1 + ax)^(1/(ax)) = e.',
      );
    }

    // I. Exponential Rules 11 & 12: (1 + 1/(ax))^(ax) as x -> ±inf
    const onePlusInv = compact.match(/^\(1\+1\/\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?\)\^\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?$/i);
    if ((isPosInf || isNegInf) && onePlusInv) {
      const a = this.parseCoeff(onePlusInv[1] ?? '');
      const b = this.parseCoeff(onePlusInv[2] ?? '');
      const expPow = b / a;
      const ans = Math.abs(expPow - 1) < 1e-9 ? 'e' : `e^${this.fmt(expPow)}`;
      const tag = a === 1 && b === 1 ? 'I.11 Exponential' : 'I.12 Exponential';
      return makeResult(
        ans,
        tag,
        '1^∞',
        a === 1 && b === 1 ? 'lim(x→±∞) (1 + 1/x)ˣ = e' : `lim(x→±∞) (1 + 1/(ax))^(ax) = e  ⇒  ${ans}`,
        'ប្រើរូបមន្តរាងមិនកំណត់ 1^∞៖ lim(x→±∞) (1 + 1/(ax))^(ax) = e។',
        'Apply the 1^∞ standard Euler limit lim(x→±∞) (1 + 1/(ax))^(ax) = e.',
      );
    }

    // II. Logarithm Rules 1 & 2: lim ln(x)
    if (/^ln\(?x\)?$/i.test(compact)) {
      if (isZeroPlus) {
        return makeResult('−∞', 'II.1 Logarithm', null, 'lim(x→0⁺) ln(x) = −∞', 'តាមរូបមន្តលោការីតនេពែលេខ ១ នៅពេល x → 0⁺ នោះ ln(x) → −∞។', 'By Logarithm Rule II.1, ln(x) → −∞ as x → 0⁺.', 2);
      }
      if (isPosInf) {
        return makeResult('+∞', 'II.2 Logarithm', null, 'lim(x→+∞) ln(x) = +∞', 'តាមរូបមន្តលោការីតនេពែលេខ ២ នៅពេល x → +∞ នោះ ln(x) → +∞។', 'By Logarithm Rule II.2, ln(x) → +∞ as x → +∞.', 2);
      }
    }

    // II. Logarithm Rules 3 & 4: ln(x) / x^n as x -> +inf
    const lnOverX = compact.match(/^ln\(?x\)?\/x(?:\^(\d+(?:\.\d+)?))?$/i);
    if (isPosInf && lnOverX) {
      const n = lnOverX[1] ? Number(lnOverX[1]) : 1;
      if (n > 0) {
        const tag = n === 1 ? 'II.3 Logarithm' : 'II.4 Logarithm';
        return makeResult(
          '0',
          tag,
          '∞/∞',
          n === 1 ? 'lim(x→+∞) ln(x) / x = 0' : `lim(x→+∞) ln(x) / x^${this.fmt(n)} = 0 (n > 0)`,
          'អនុគមន៍ស្វ័យគុណ xⁿ កើនលឿនជាង ln(x) នៅពេល x → +∞ ដូច្នេះលីមីតស្មើ 0។',
          'Polynomial growth xⁿ dominates ln(x) as x → +∞, so the ratio tends to 0.',
          2,
        );
      }
    }

    // II. Logarithm Rules 5 & 6: x^n / ln(x) as x -> +inf
    const xOverLn = compact.match(/^x(?:\^(\d+(?:\.\d+)?))?\/ln\(?x\)?$/i);
    if (isPosInf && xOverLn) {
      const n = xOverLn[1] ? Number(xOverLn[1]) : 1;
      if (n > 0) {
        const tag = n === 1 ? 'II.5 Logarithm' : 'II.6 Logarithm';
        return makeResult(
          '+∞',
          tag,
          '∞/∞',
          n === 1 ? 'lim(x→+∞) x / ln(x) = +∞' : `lim(x→+∞) x^${this.fmt(n)} / ln(x) = +∞ (n > 0)`,
          'អនុគមន៍ស្វ័យគុណ xⁿ កើនលឿនជាង ln(x) នៅពេល x → +∞ ដូច្នេះលីមីតស្មើ +∞។',
          'Polynomial growth xⁿ dominates ln(x) as x → +∞, so the ratio diverges to +∞.',
          2,
        );
      }
    }

    // II. Logarithm Rules 7 & 8: x^n * ln(x) as x -> 0+
    const xTimesLn = compact.match(/^x(?:\^(\d+(?:\.\d+)?))?\*?ln\(?x\)?$/i);
    if (isZeroPlus && xTimesLn) {
      const n = xTimesLn[1] ? Number(xTimesLn[1]) : 1;
      if (n > 0) {
        const tag = n === 1 ? 'II.7 Logarithm' : 'II.8 Logarithm';
        return makeResult(
          '0',
          tag,
          '0 · ∞',
          n === 1 ? 'lim(x→0⁺) x·ln(x) = 0' : `lim(x→0⁺) x^${this.fmt(n)}·ln(x) = 0 (n > 0)`,
          'ប្រើរូបមន្តលោការីតនេពែសម្រាប់រាងមិនកំណត់ 0 · ∞៖ lim(x→0⁺) xⁿ·ln(x) = 0។',
          'Apply Logarithm Rule for 0 · ∞ indeterminate form: lim(x→0⁺) xⁿ·ln(x) = 0.',
          2,
        );
      }
    }

    // III. Trigonometry Rules 1 & 2: sin(ax) / (bx) as x -> 0
    const sinRatio = compact.match(/^sin\(([+-]?\d*(?:\.\d+)?)?\*?x\)\/\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?$/i);
    if (isZero && sinRatio) {
      const a = this.parseCoeff(sinRatio[1] ?? '');
      const b = this.parseCoeff(sinRatio[2] ?? '');
      const ratio = a / b;
      const tag = a === 1 && b === 1 ? 'III.1 Trigonometry' : 'III.2 Trigonometry';
      return makeResult(
        this.fmt(ratio),
        tag,
        '0/0',
        `lim(x→0) sin(${this.formatCoeffX(a)}) / (${this.formatCoeffX(a)}) = 1  ⇒  × (${this.fmt(a)}/${this.fmt(b)}) = ${this.fmt(ratio)}`,
        'ប្រើរូបមន្តលីមីតត្រីកោណមាត្រ lim(x→0) sin(ax) / (ax) = 1។',
        'Apply standard trigonometric limit lim(x→0) sin(ax) / (ax) = 1.',
      );
    }

    // III. Trigonometry Rules 3 & 4: (1 - cos(ax)) / (bx) as x -> 0
    const cosRatio = compact.match(/^\(?1-cos\(([+-]?\d*(?:\.\d+)?)?\*?x\)\)?\/\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?$/i);
    if (isZero && cosRatio) {
      const a = this.parseCoeff(cosRatio[1] ?? '');
      const tag = a === 1 ? 'III.3 Trigonometry' : 'III.4 Trigonometry';
      return makeResult(
        '0',
        tag,
        '0/0',
        a === 1 ? 'lim(x→0) (1 − cos x) / x = 0' : `lim(x→0) (1 − cos(${this.formatCoeffX(a)})) / (${this.formatCoeffX(a)}) = 0`,
        'ប្រើរូបមន្តលីមីតត្រីកោណមាត្រ lim(x→0) (1 − cos(ax)) / (ax) = 0។',
        'Apply standard trigonometric limit lim(x→0) (1 − cos(ax)) / (ax) = 0.',
      );
    }

    // PDF p.45 Extra Trig: tan(ax) / (bx) as x -> 0
    const tanRatio = compact.match(/^tan\(([+-]?\d*(?:\.\d+)?)?\*?x\)\/\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?$/i);
    if (isZero && tanRatio) {
      const a = this.parseCoeff(tanRatio[1] ?? '');
      const b = this.parseCoeff(tanRatio[2] ?? '');
      const ratio = a / b;
      return makeResult(
        this.fmt(ratio),
        'III.5 Trigonometry (PDF)',
        '0/0',
        `lim(x→0) tan(${this.formatCoeffX(a)}) / (${this.formatCoeffX(b)}) = ${this.fmt(ratio)}`,
        'ប្រើរូបមន្តលីមីតត្រីកោណមាត្រ lim(x→0) tan(ax)/(ax) = 1។',
        'Apply standard trigonometric limit lim(x→0) tan(ax)/(ax) = 1.',
      );
    }

    // PDF p.45 Extra Exp: (a^x - 1) / x = ln(a) as x -> 0
    const axMinusOne = compact.match(/^\(?(\d+(?:\.\d+)?)\^x-1\)?\/x$/i);
    if (isZero && axMinusOne) {
      const base = Number(axMinusOne[1]);
      if (base > 0) {
        const val = Math.log(base);
        return makeResult(
          `ln(${this.fmt(base)}) ≈ ${this.fmt(val)}`,
          'Exp (PDF p.45)',
          '0/0',
          `lim(x→0) (${this.fmt(base)}ˣ − 1) / x = ln(${this.fmt(base)})`,
          'ប្រើរូបមន្តលីមីតអិចស្ប៉ូណង់ស្យែល lim(x→0) (aˣ − 1) / x = ln(a)។',
          'Apply Grade 12 exponential limit lim(x→0) (aˣ − 1) / x = ln(a).',
        );
      }
    }

    // PDF p.45 Extra Exp/Binomial: ((1 + x)^n - 1) / x = n as x -> 0
    const binomLimit = compact.match(/^\(?\(1\+x\)\^([+-]?\d+(?:\.\d+)?)-1\)?\/x$/i);
    if (isZero && binomLimit) {
      const n = Number(binomLimit[1]);
      return makeResult(
        this.fmt(n),
        'Binomial Limit (PDF p.45)',
        '0/0',
        `lim(x→0) ((1 + x)^${this.fmt(n)} − 1) / x = ${this.fmt(n)}`,
        'ប្រើរូបមន្តលីមីតកំណត់សំគាល់ lim(x→0) ((1 + x)ⁿ − 1) / x = n។',
        'Apply Grade 12 standard limit lim(x→0) ((1 + x)ⁿ − 1) / x = n.',
      );
    }

    // PDF p.45 Extra Log: ln(1 + ax) / (bx) = a/b as x -> 0
    const lnOnePlus = compact.match(/^ln\(1\+([+-]?\d*(?:\.\d+)?)?\*?x\)\/\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?$/i);
    if (isZero && lnOnePlus) {
      const a = this.parseCoeff(lnOnePlus[1] ?? '');
      const b = this.parseCoeff(lnOnePlus[2] ?? '');
      const ratio = a / b;
      return makeResult(
        this.fmt(ratio),
        'Log (PDF p.45)',
        '0/0',
        `lim(x→0) ln(1 + ${this.formatCoeffX(a)}) / (${this.formatCoeffX(b)}) = ${this.fmt(ratio)}`,
        'ប្រើរូបមន្តលីមីតលោការីត lim(x→0) ln(1 + x) / x = 1។',
        'Apply Grade 12 logarithmic limit lim(x→0) ln(1 + x) / x = 1.',
      );
    }

    // PDF p.45 Extra Log: ln(x) / x^n -> -inf as x -> 0+
    if (isZeroPlus && lnOverX) {
      const n = lnOverX[1] ? Number(lnOverX[1]) : 1;
      if (n > 0) {
        return makeResult(
          '−∞',
          'Log (PDF p.45)',
          null,
          `lim(x→0⁺) ln(x) / x^${this.fmt(n)} = −∞`,
          'នៅពេល x → 0⁺ យើងបាន ln(x) → −∞ និង xⁿ → 0⁺ ដូច្នេះលីមីតស្មើ −∞។',
          'As x → 0⁺, ln(x) → −∞ while xⁿ → 0⁺, so the quotient diverges to −∞.',
          2,
        );
      }
    }

    // PDF p.45 Extra Log: x^n * ln(x) -> +inf as x -> +inf
    if (isPosInf && xTimesLn) {
      const n = xTimesLn[1] ? Number(xTimesLn[1]) : 1;
      if (n > 0) {
        return makeResult(
          '+∞',
          'Log (PDF p.45)',
          null,
          `lim(x→+∞) x^${this.fmt(n)}·ln(x) = +∞`,
          'នៅពេល x → +∞ ទាំង xⁿ និង ln(x) កើនទៅ +∞ ដូច្នេះផលគុណស្មើ +∞។',
          'As x → +∞, both xⁿ → +∞ and ln(x) → +∞, so their product tends to +∞.',
          2,
        );
      }
    }

    return null;
  }

  private stripOuterParens(expr: string): string {
    let s = expr.trim();
    while (s.startsWith('(') && s.endsWith(')')) {
      let depth = 0;
      let balanced = true;
      for (let i = 0; i < s.length - 1; i++) {
        if (s[i] === '(') depth++;
        else if (s[i] === ')') depth--;
        if (depth === 0) {
          balanced = false;
          break;
        }
      }
      if (balanced) s = s.slice(1, -1).trim();
      else break;
    }
    return s;
  }

  private formatLimitConstant(val: number): string {
    if (Math.abs(val - Math.E) < 1e-3) return 'e (≈ 2.7183)';
    if (Math.abs(val - 1 / Math.E) < 1e-3) return '1/e (≈ 0.3679)';
    if (Math.abs(val - Math.E * Math.E) < 1e-3) return 'e² (≈ 7.3891)';
    return this.fmt(this.snapClean(val));
  }

  // =========================================================================
  // 2. ប្រូបាប៊ីលីតេ (PROBABILITY)
  // =========================================================================
  private isProbabilityExpression(normalized: string): boolean {
    return (
      /\b[CAPB]\s*\(\s*\d+/i.test(normalized) ||
      /^(?:cond|zscore)\s*\(/i.test(normalized) ||
      /\d+\s*!/.test(normalized) ||
      /^P\s*\(\s*[A-Za-z]\s*\)\s*=\s*\d+\s*\/\s*\d+$/i.test(normalized)
    );
  }

  private solveProbability(raw: string, normalized: string): SolvedMathResult {
    // PDF §8: Conditional Probability cond(P(A∩B), P(A)) -> P(B|A) = P(A∩B)/P(A)
    const condMatch = normalized.match(/^cond\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)$/i);
    if (condMatch) {
      const pAB = this.evaluateReal(condMatch[1], 0);
      const pA = this.evaluateReal(condMatch[2], 0);
      if (!Number.isFinite(pAB) || !Number.isFinite(pA) || pA <= 0 || pAB < 0 || pAB > pA || pA > 1) {
        throw new Error('For cond(P(A∩B), P(A)), require 0 ≤ P(A∩B) ≤ P(A) ≤ 1 and P(A) > 0.');
      }
      const pBgivenA = pAB / pA;
      const pct = this.fmt(pBgivenA * 100);
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'PROBABILITY',
        result: `P(B/A) = ${this.fmt(pBgivenA)} (${pct}%)`,
        steps: [
          {
            titleKm: 'រូបមន្តប្រូបាបមានលក្ខខណ្ឌ (§8)',
            titleEn: 'Apply Conditional Probability Formula (§8)',
            detailKm: 'ប្រូបាបនៃព្រឹត្តិការណ៍ B ដោយដឹងថា A កើតឡើងគឺ P(B/A) = P(A∩B) / P(A)។',
            detailEn: 'Conditional probability of B given A is P(B/A) = P(A∩B) / P(A).',
            mathExpression: `យើងមាន : P(B/A) = P(A∩B) / P(A)\nដោយ : P(A∩B) = ${this.fmt(pAB)},  P(A) = ${this.fmt(pA)}`,
          },
          {
            titleKm: 'គណនាលទ្ធផល P(B/A)',
            titleEn: 'Evaluate P(B/A)',
            detailKm: `ចែក ${this.fmt(pAB)} នឹង ${this.fmt(pA)} យើងបាន ${this.fmt(pBgivenA)} (${pct}%)។`,
            detailEn: `Dividing ${this.fmt(pAB)} by ${this.fmt(pA)} yields ${this.fmt(pBgivenA)} (${pct}%).`,
            mathExpression: `គេបាន : P(B/A) = ${this.fmt(pAB)} / ${this.fmt(pA)} = ${this.fmt(pBgivenA)}\nដូចនេះ : P(B/A) = ${this.fmt(pBgivenA)} (${pct}%)`,
          },
        ],
        graph: null,
      };
    }

    // PDF §12: Normal Distribution Z-score zscore(x, mu, sigma)
    const zMatch = normalized.match(/^zscore\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+)\s*\)$/i);
    if (zMatch) {
      const x = this.evaluateReal(zMatch[1], 0);
      const mu = this.evaluateReal(zMatch[2], 0);
      const sigma = this.evaluateReal(zMatch[3], 0);
      if (!Number.isFinite(x) || !Number.isFinite(mu) || !Number.isFinite(sigma) || sigma <= 0) {
        throw new Error('For zscore(x, mu, sigma), require valid numbers and sigma > 0.');
      }
      const z = (x - mu) / sigma;
      const peak = 1 / (sigma * Math.sqrt(2 * Math.PI));
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'PROBABILITY',
        result: `Z = ${this.fmt(z)}`,
        steps: [
          {
            titleKm: 'រូបមន្តអថេរចៃដន្យស្តង់ដារ N(μ, σ²) (§12)',
            titleEn: 'Apply Normal Distribution Z-score formula (§12)',
            detailKm: 'ប្តូរអថេរចៃដន្យណរម៉ាល់ X ~ N(μ, σ²) ទៅជា Z ~ N(0, 1) តាម Z = (X − μ) / σ។',
            detailEn: 'Standardize X ~ N(μ, σ²) using Z = (X − μ) / σ.',
            mathExpression: `យើងមាន : Z = (X − μ) / σ\nដោយ : X = ${this.fmt(x)},  μ = ${this.fmt(mu)},  σ = ${this.fmt(sigma)}`,
          },
          {
            titleKm: 'គណនា Z និងតម្លៃអតិបរមានៃក្រាហ្វ f(μ)',
            titleEn: 'Compute Z-score and density peak f(μ)',
            detailKm: `តម្លៃ Z = ${this.fmt(z)} និងកំពូលអនុគមន៍ដង់ស៊ីតេ f(μ) = 1/(σ√(2π)) ≈ ${this.fmt(peak)} (ក្បួន 68%/95%/99.73% លើ μ±σ, 2σ, 3σ)។`,
            detailEn: `Z = ${this.fmt(z)}; normal peak density f(μ) = 1/(σ√(2π)) ≈ ${this.fmt(peak)}.`,
            mathExpression: `គេបាន : Z = (${this.fmt(x)} − ${this.fmt(mu)}) / ${this.fmt(sigma)} = ${this.fmt(z)}\nដូចនេះ : Z = ${this.fmt(z)}`,
          },
        ],
        graph: null,
      };
    }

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
      const mean = n * p;
      const variance = n * p * (1 - p);
      const stdDev = Math.sqrt(variance);

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'PROBABILITY',
        result: `${this.fmt(prob)} (${pct}%)`,
        steps: [
          {
            titleKm: 'រូបមន្តប្រូបាប៊ីលីតេទ្វេធា P(X = k) = C(n,k) · pᵏ · (1−p)ⁿ⁻ᵏ (§11)',
            titleEn: 'Apply Binomial probability formula (§11)',
            detailKm: `ជំនួស n = ${n}, k = ${k}, p = ${this.fmt(p)} និង q = 1 − p = ${this.fmt(1 - p)}។`,
            detailEn: `Substitute n = ${n}, k = ${k}, p = ${this.fmt(p)}, and q = 1 − p = ${this.fmt(1 - p)}.`,
            mathExpression: `C(${n},${k}) = ${comb}`,
          },
          {
            titleKm: 'គណនាលទ្ធផលប្រូបាប៊ីលីតេ',
            titleEn: 'Calculate final binomial probability',
            detailKm: `គុណ ${comb} × (${this.fmt(p)})^${k} × (${this.fmt(1 - p)})^${n - k}។`,
            detailEn: `Multiply ${comb} × (${this.fmt(p)})^${k} × (${this.fmt(1 - p)})^${n - k}.`,
            mathExpression: `P(X = ${k}) = ${this.fmt(prob)} ≈ ${pct}%`,
          },
          {
            titleKm: 'សង្ឃឹមគណិត E(X) វ៉ារ្យ៉ង់ Var(X) និងគម្លាតស្តង់ដារ σ (§9–§11)',
            titleEn: 'Expectation E(X), Variance Var(X), and Std Dev σ (§9–§11)',
            detailKm: `សម្រាប់របាយទ្វេធា X ~ Bin(${n}, ${this.fmt(p)})៖ E(X) = np = ${this.fmt(mean)}, Var(X) = np(1−p) = ${this.fmt(variance)}, σ = ${this.fmt(stdDev)}។`,
            detailEn: `For X ~ Bin(${n}, ${this.fmt(p)}): E(X) = np = ${this.fmt(mean)}, Var(X) = np(1−p) = ${this.fmt(variance)}, σ = ${this.fmt(stdDev)}.`,
            mathExpression: `E(X) = ${this.fmt(mean)},   Var(X) = ${this.fmt(variance)},   σ = ${this.fmt(stdDev)}`,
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

    // Indefinite integral: try standard Grade 12 PDF integral table first, then polynomial
    if (!polyTerms) {
      const stdIndef = this.tryStandardIndefiniteIntegral(raw, normalized, integrand);
      if (stdIndef) {
        return stdIndef;
      }
      throw new Error(
        'For complex indefinite integrals, use "Solve with AI" (or enter polynomial/standard forms like int(1/x)dx, int(sin(2x))dx, int(ln(x))dx, int(1/(1+x^2))dx).',
      );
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

  private tryStandardIndefiniteIntegral(
    raw: string,
    normalized: string,
    integrand: string,
  ): SolvedMathResult | null {
    const compact = this.stripOuterParens(integrand).replace(/\s+/g, '');

    const makeIntegral = (
      result: string,
      ruleTitleKm: string,
      ruleTitleEn: string,
      formula: string,
      detailKm: string,
      detailEn: string,
    ): SolvedMathResult => ({
      expression: raw,
      normalizedExpression: normalized,
      topic: 'INTEGRAL',
      result,
      steps: [
        {
          titleKm: ruleTitleKm,
          titleEn: ruleTitleEn,
          detailKm,
          detailEn,
          mathExpression: `យើងមាន : ${formula}`,
        },
        {
          titleKm: 'សរសេរព្រីមីទីវចុងក្រោយ (+ C, C ∈ ℝ)',
          titleEn: 'State final antiderivative (+ C, C ∈ ℝ)',
          detailKm: `ដូចនេះ អាំងតេក្រាលមិនកំណត់ស្មើ ${result}។`,
          detailEn: `Therefore the indefinite integral equals ${result}.`,
          mathExpression: `ដូចនេះ : ∫(${this.prettify(integrand)}) dx = ${result}`,
        },
      ],
      graph: null,
    });

    // 1 / x -> ln|x| + C
    if (/^1\/x$/i.test(compact)) {
      return makeIntegral(
        'ln|x| + C',
        'រូបមន្តអាំងតេក្រាល ∫(1/x)dx = ln|x| + C',
        'Apply standard integral ∫(1/x)dx = ln|x| + C',
        '∫(1/x) dx = ln|x| + C',
        'ប្រើរូបមន្តអាំងតេក្រាលមូលដ្ឋាន (ទំព័រ 54)។',
        'Apply the basic logarithmic antiderivative rule (PDF p. 54).',
      );
    }

    // 1 / (x * ln(x)) -> ln|ln(x)| + C (PDF p. 62)
    if (/^1\/\(x\*?ln\(x\)\)$/i.test(compact)) {
      return makeIntegral(
        'ln|ln(x)| + C',
        'រូបមន្តអាំងតេក្រាលលោការីត ∫dx/(x·ln x) = ln|ln x| + C',
        'Apply logarithmic integral ∫dx/(x·ln x) = ln|ln x| + C',
        'តាង u = ln(x) ⇒ du = dx/x  ⇒  ∫du/u = ln|u| + C',
        'ប្រើវិធីប្តូរអថេរ u = ln(x) (ទំព័រ 62)។',
        'Substitute u = ln(x), du = dx/x (PDF p. 62).',
      );
    }

    // 1 / (ax + b) -> (1/a)ln|ax + b| + C (PDF p. 59)
    const linDen = compact.match(/^1\/\(([+-]?\d*(?:\.\d+)?)?\*?x([+-]\d+(?:\.\d+)?)?\)$/i);
    if (linDen) {
      const a = this.parseCoeff(linDen[1] ?? '');
      const b = linDen[2] ? Number(linDen[2]) : 0;
      const bStr = b === 0 ? '' : b > 0 ? ` + ${this.fmt(b)}` : ` − ${this.fmt(Math.abs(b))}`;
      const coeffStr = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : `(1/${this.fmt(a)})·`;
      const ans = `${coeffStr}ln|${this.formatCoeffX(a)}${bStr}| + C`;
      return makeIntegral(
        ans,
        'រូបមន្តអាំងតេក្រាលទម្រង់លីនេអ៊ែរ ∫dx/(ax + b)',
        'Apply linear denominator integral ∫dx/(ax + b)',
        '∫dx/(ax + b) = (1/a)·ln|ax + b| + C',
        `ប្រើរូបមន្តទម្រង់ ax + b ដោយ a = ${this.fmt(a)} និង b = ${this.fmt(b)} (ទំព័រ 59)។`,
        `Apply linear form with a = ${this.fmt(a)}, b = ${this.fmt(b)} (PDF p. 59).`,
      );
    }

    // 1 / (a^2 + x^2) or 1 / (x^2 + a^2) -> (1/a)arctan(x/a) + C
    const atanForm =
      compact.match(/^1\/\((\d+(?:\.\d+)?)\+x\^2\)$/i) ||
      compact.match(/^1\/\(x\^2\+(\d+(?:\.\d+)?)\)$/i);
    if (atanForm) {
      const aSq = Number(atanForm[1]);
      const a = Math.sqrt(aSq);
      const ans =
        Math.abs(a - 1) < 1e-9
          ? 'arctan(x) + C'
          : `(1/${this.fmt(a)})·arctan(x/${this.fmt(a)}) + C`;
      return makeIntegral(
        ans,
        'រូបមន្តអាំងតេក្រាល ∫dx/(a² + x²) = (1/a)arctan(x/a) + C',
        'Apply inverse tangent integral ∫dx/(a² + x²)',
        '∫dx/(a² + x²) = (1/a)·arctan(x/a) + C',
        `កំណត់ a² = ${this.fmt(aSq)} ⇒ a = ${this.fmt(a)} (ទំព័រ 54)។`,
        `Identify a² = ${this.fmt(aSq)} ⇒ a = ${this.fmt(a)} (PDF p. 54).`,
      );
    }

    // 1 / sqrt(a^2 - x^2) -> arcsin(x/a) + C
    const asinForm = compact.match(/^1\/sqrt\((\d+(?:\.\d+)?)-x\^2\)$/i);
    if (asinForm) {
      const aSq = Number(asinForm[1]);
      const a = Math.sqrt(aSq);
      const ans = Math.abs(a - 1) < 1e-9 ? 'arcsin(x) + C' : `arcsin(x/${this.fmt(a)}) + C`;
      return makeIntegral(
        ans,
        'រូបមន្តអាំងតេក្រាល ∫dx/√(a² − x²) = arcsin(x/a) + C',
        'Apply inverse sine integral ∫dx/√(a² − x²)',
        '∫dx/√(a² − x²) = arcsin(x/a) + C',
        `កំណត់ a² = ${this.fmt(aSq)} ⇒ a = ${this.fmt(a)} (ទំព័រ 54)។`,
        `Identify a² = ${this.fmt(aSq)} ⇒ a = ${this.fmt(a)} (PDF p. 54).`,
      );
    }

    // e^(ax) -> (1/a)e^(ax) + C
    const expForm = compact.match(/^e\^\(?([+-]?\d*(?:\.\d+)?)?\*?x\)?$/i);
    if (expForm) {
      const a = this.parseCoeff(expForm[1] ?? '');
      const prefix = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : `(1/${this.fmt(a)})·`;
      const ans = `${prefix}e^(${this.formatCoeffX(a)}) + C`;
      return makeIntegral(
        ans,
        'រូបមន្តអាំងតេក្រាលអិចស្ប៉ូណង់ស្យែល ∫e^(ax)dx = (1/a)e^(ax) + C',
        'Apply exponential integral ∫e^(ax)dx = (1/a)e^(ax) + C',
        '∫e^(ax) dx = (1/a)·e^(ax) + C',
        `ជំនួស a = ${this.fmt(a)} ក្នុងរូបមន្តអាំងតេក្រាលអិចស្ប៉ូណង់ស្យែល (ទំព័រ 61)។`,
        `Apply exponential integral with a = ${this.fmt(a)} (PDF p. 61).`,
      );
    }

    // a^x -> a^x / ln(a) + C
    const baseExp = compact.match(/^(\d+(?:\.\d+)?)\^x$/i);
    if (baseExp) {
      const a = Number(baseExp[1]);
      if (a > 0 && a !== 1) {
        return makeIntegral(
          `${this.fmt(a)}ˣ / ln(${this.fmt(a)}) + C`,
          'រូបមន្តអាំងតេក្រាល ∫aˣ dx = aˣ / ln(a) + C',
          'Apply general exponential integral ∫aˣ dx = aˣ / ln(a) + C',
          '∫aˣ dx = aˣ / ln(a) + C',
          `ជំនួសគោល a = ${this.fmt(a)} (ទំព័រ 61)។`,
          `Apply base-a exponential integral with a = ${this.fmt(a)} (PDF p. 61).`,
        );
      }
    }

    // sin(ax) -> -(1/a)cos(ax) + C
    const sinForm = compact.match(/^sin\(([+-]?\d*(?:\.\d+)?)?\*?x\)$/i);
    if (sinForm) {
      const a = this.parseCoeff(sinForm[1] ?? '');
      const prefix = Math.abs(a - 1) < 1e-9 ? '−' : Math.abs(a + 1) < 1e-9 ? '' : `−(1/${this.fmt(a)})·`;
      const ans = `${prefix}cos(${this.formatCoeffX(a)}) + C`;
      return makeIntegral(
        ans,
        'រូបមន្តអាំងតេក្រាលត្រីកោណមាត្រ ∫sin(ax)dx = −(1/a)cos(ax) + C',
        'Apply trigonometric integral ∫sin(ax)dx = −(1/a)cos(ax) + C',
        '∫sin(ax) dx = −(1/a)·cos(ax) + C',
        `ជំនួស a = ${this.fmt(a)} (ទំព័រ 55)។`,
        `Apply sine antiderivative with a = ${this.fmt(a)} (PDF p. 55).`,
      );
    }

    // cos(ax) -> (1/a)sin(ax) + C
    const cosForm = compact.match(/^cos\(([+-]?\d*(?:\.\d+)?)?\*?x\)$/i);
    if (cosForm) {
      const a = this.parseCoeff(cosForm[1] ?? '');
      const prefix = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : `(1/${this.fmt(a)})·`;
      const ans = `${prefix}sin(${this.formatCoeffX(a)}) + C`;
      return makeIntegral(
        ans,
        'រូបមន្តអាំងតេក្រាលត្រីកោណមាត្រ ∫cos(ax)dx = (1/a)sin(ax) + C',
        'Apply trigonometric integral ∫cos(ax)dx = (1/a)sin(ax) + C',
        '∫cos(ax) dx = (1/a)·sin(ax) + C',
        `ជំនួស a = ${this.fmt(a)} (ទំព័រ 55)។`,
        `Apply cosine antiderivative with a = ${this.fmt(a)} (PDF p. 55).`,
      );
    }

    // 1 / cos^2(x) -> tan(x) + C ; 1 / sin^2(x) -> -cot(x) + C
    if (/^1\/cos\(x\)\^2$/i.test(compact) || /^1\/\(cos\(x\)\)\^2$/i.test(compact)) {
      return makeIntegral(
        'tan(x) + C',
        'រូបមន្តអាំងតេក្រាល ∫dx/cos²(x) = tan(x) + C',
        'Apply ∫dx/cos²(x) = tan(x) + C',
        '∫(1/cos²x) dx = tan(x) + C',
        'ប្រើរូបមន្តត្រីកោណមាត្រ (ទំព័រ 55)។',
        'Apply standard sec²(x) antiderivative (PDF p. 55).',
      );
    }
    if (/^1\/sin\(x\)\^2$/i.test(compact) || /^1\/\(sin\(x\)\)\^2$/i.test(compact)) {
      return makeIntegral(
        '−cot(x) + C',
        'រូបមន្តអាំងតេក្រាល ∫dx/sin²(x) = −cot(x) + C',
        'Apply ∫dx/sin²(x) = −cot(x) + C',
        '∫(1/sin²x) dx = −cot(x) + C',
        'ប្រើរូបមន្តត្រីកោណមាត្រ (ទំព័រ 55)។',
        'Apply standard csc²(x) antiderivative (PDF p. 55).',
      );
    }

    // ln(x) -> x*ln(x) - x + C (Integration by Parts, PDF p. 62)
    if (/^ln\(x\)$/i.test(compact)) {
      return makeIntegral(
        'x·ln(x) − x + C',
        'អាំងតេក្រាលដោយផ្នែក ∫ln(x)dx = x·ln(x) − x + C',
        'Integration by Parts: ∫ln(x)dx = x·ln(x) − x + C',
        'តាង u = ln(x) ⇒ du = dx/x\nតាង dv = dx ⇒ v = x\nគេបាន : ∫ln(x)dx = x·ln(x) − ∫dx = x·ln(x) − x + C',
        'ប្រើវិធីអាំងតេក្រាលដោយផ្នែក ∫u dv = uv − ∫v du (ទំព័រ 62 & 64)។',
        'Use integration by parts with u = ln(x) and dv = dx (PDF pp. 62 & 64).',
      );
    }

    return null;
  }

  // =========================================================================
  // 5. សមីការឌីផេរ៉ង់ស្យែល (DIFFERENTIAL EQUATIONS — PDF §1–§8)
  // =========================================================================
  private solveDifferentialEquation(raw: string, normalized: string): SolvedMathResult {
    // PDF §2 Direct: dy/dx = f(x)
    const directMatch = normalized.match(/^dy\s*\/\s*dx\s*=\s*(.+)$/i);
    if (directMatch) {
      const rhs = directMatch[1].trim();
      const integrated = this.solveIntegral(`int(${rhs})dx`, `int(${rhs})dx`);
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'DIFFERENTIAL_EQUATION',
        result: `y = ${integrated.result}`,
        steps: [
          {
            titleKm: 'សមីការឌីផេរ៉ង់ស្យែលទម្រង់ dy/dx = f(x) (§2)',
            titleEn: 'Direct integration form dy/dx = f(x) (§2)',
            detailKm: 'បំបែកអថេរ dy = f(x)dx រួចយកអាំងតេក្រាលទាំងសងខាង៖ y = ∫f(x)dx + C។',
            detailEn: 'Separate dy = f(x)dx and integrate both sides: y = ∫f(x)dx + C.',
            mathExpression: `យើងមាន : dy/dx = ${this.prettify(rhs)}\nគេបាន : y = ∫(${this.prettify(rhs)}) dx + C`,
          },
          ...integrated.steps,
        ],
        graph: null,
      };
    }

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

    // 2nd-order: a*y'' + b*y' + c*y = rhsVal (§7 homogeneous & §8 constant RHS)
    if (Math.abs(rhsVal) > 1e-9 && Math.abs(c) < 1e-9) {
      throw new Error("For non-homogeneous 2nd-order ODEs with c = 0 or variable p(x), click 'Solve with AI' for full §8 undetermined-coefficients solution.");
    }

    const delta = b * b - 4 * a * c;
    const steps: MathStep[] = [
      {
        titleKm: 'សរសេរសមីការសម្គាល់ (E): aλ² + bλ + c = 0 (§7)',
        titleEn: 'Write the characteristic equation (E): aλ² + bλ + c = 0 (§7)',
        detailKm: `ជំនួស y'' ដោយ λ², y' ដោយ λ និង y ដោយ 1 (a = ${this.fmt(a)}, b = ${this.fmt(b)}, c = ${this.fmt(c)})។`,
        detailEn: `Replace y'' → λ², y' → λ, y → 1 with a = ${this.fmt(a)}, b = ${this.fmt(b)}, c = ${this.fmt(c)}.`,
        mathExpression: `Δ = (${this.fmt(b)})² − 4(${this.fmt(a)})(${this.fmt(c)}) = ${this.fmt(delta)}`,
      },
    ];

    let yh: string;
    if (delta > 1e-9) {
      const sq = Math.sqrt(delta);
      const r1 = (-b + sq) / (2 * a);
      const r2 = (-b - sq) / (2 * a);
      yh = `C₁e^(${this.formatCoeffX(r1)}) + C₂e^(${this.formatCoeffX(r2)})`;
      steps.push(
        {
          titleKm: 'គណនាឫសពិតពីរផ្សេងគ្នា λ₁ និង λ₂ (Δ > 0)',
          titleEn: 'Find two distinct real roots λ₁, λ₂ (Δ > 0)',
          detailKm: `ដោយ Δ = ${this.fmt(delta)} > 0 យើងបាន λ₁ = ${this.fmt(r1)} និង λ₂ = ${this.fmt(r2)}។`,
          detailEn: `Distinct roots: λ₁ = ${this.fmt(r1)} and λ₂ = ${this.fmt(r2)}.`,
          mathExpression: `λ₁ = ${this.fmt(r1)},   λ₂ = ${this.fmt(r2)}`,
        },
        {
          titleKm: 'សរសេរចម្លើយអូម៉ូសែន y_h = C₁e^(λ₁x) + C₂e^(λ₂x)',
          titleEn: 'Write the homogeneous solution',
          detailKm: 'ប្រើទម្រង់ y = C₁e^(λ₁x) + C₂e^(λ₂x) (C₁, C₂ ∈ ℝ)។',
          detailEn: 'Combine exponential basis solutions y = C₁e^(λ₁x) + C₂e^(λ₂x).',
          mathExpression: `y_h = ${yh}`,
        },
      );
    } else if (Math.abs(delta) <= 1e-9) {
      const r0 = -b / (2 * a);
      yh = `(C₁x + C₂)e^(${this.formatCoeffX(r0)})`;
      steps.push(
        {
          titleKm: 'គណនាឫសឌុប λ₀ = −b / (2a) (Δ = 0)',
          titleEn: 'Find repeated root λ₀ (Δ = 0)',
          detailKm: `ដោយ Δ = 0 យើងបានឫសឌុប λ₀ = ${this.fmt(r0)}។`,
          detailEn: `Repeated root λ₀ = ${this.fmt(r0)}.`,
          mathExpression: `λ₀ = ${this.fmt(r0)}`,
        },
        {
          titleKm: 'សរសេរចម្លើយអូម៉ូសែន y_h = (C₁x + C₂)e^(λ₀x)',
          titleEn: 'Write repeated-root homogeneous solution',
          detailKm: 'ប្រើទម្រង់ចម្លើយសម្រាប់ករណី Δ = 0 (C₁, C₂ ∈ ℝ)។',
          detailEn: 'Apply standard repeated-root form (C₁x + C₂)e^(λ₀x).',
          mathExpression: `y_h = ${yh}`,
        },
      );
    } else {
      const alpha = -b / (2 * a);
      const beta = Math.sqrt(-delta) / Math.abs(2 * a);
      const expPrefix = Math.abs(alpha) < 1e-9 ? '' : `e^(${this.formatCoeffX(alpha)})`;
      const bx = this.formatCoeffX(beta);
      yh = `${expPrefix}(C₁cos(${bx}) + C₂sin(${bx}))`;
      steps.push(
        {
          titleKm: 'គណនាឫសកុំផ្លិច λ = α ± βi (Δ < 0)',
          titleEn: 'Find complex roots λ = α ± βi (Δ < 0)',
          detailKm: `ដោយ Δ = ${this.fmt(delta)} < 0 យើងបាន α = ${this.fmt(alpha)} និង β = ${this.fmt(beta)}។`,
          detailEn: `Complex conjugate roots with α = ${this.fmt(alpha)} and β = ${this.fmt(beta)}.`,
          mathExpression: `λ = ${this.fmt(alpha)} ± ${this.fmt(beta)}i`,
        },
        {
          titleKm: 'សរសេរចម្លើយអូម៉ូសែន y_h = e^(αx)(C₁cos(βx) + C₂sin(βx))',
          titleEn: 'Write oscillatory homogeneous solution',
          detailKm: 'ប្រើទម្រង់ត្រីកោណមាត្រសម្រាប់ករណី Δ < 0 (C₁, C₂ ∈ ℝ)។',
          detailEn: 'Use trigonometric basis e^(αx)(C₁cos(βx) + C₂sin(βx)).',
          mathExpression: `y_h = ${yh}`,
        },
      );
    }

    let result = `y = ${yh}`;
    if (Math.abs(rhsVal) > 1e-9) {
      const yp = rhsVal / c;
      const ypSign = yp >= 0 ? `+ ${this.fmt(yp)}` : `− ${this.fmt(Math.abs(yp))}`;
      result = `y = ${yh} ${ypSign}`;
      steps.push({
        titleKm: 'រកចម្លើយពិសេស y_p និងបូកចម្លើយទូទៅ y = y_h + y_p (§8)',
        titleEn: 'Find particular solution y_p and combine y = y_h + y_p (§8)',
        detailKm: `ដោយ λ = 0 មិនមែនជាឫសនៃ (E) តាង y_p = A ⇒ ${this.fmt(c)}·A = ${this.fmt(rhsVal)} ⇒ y_p = ${this.fmt(yp)}។`,
        detailEn: `Since λ = 0 is not a characteristic root, try y_p = A ⇒ y_p = ${this.fmt(yp)}.`,
        mathExpression: `y_p = ${this.fmt(yp)}\nដូចនេះ : ${result}`,
      });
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
  // 6. អនុគមន៍ & ដេរីវេ (FUNCTIONS & ALL 31 DERIVATIVE RULES)
  // =========================================================================
  private solveFunction(raw: string, normalized: string): SolvedMathResult {
    // PDF §31: Tangent line equation tangent(f(x), x0)
    const tangentMatch = normalized.match(/^tangent\s*\((.+),\s*([^,]+)\)$/i);
    if (tangentMatch) {
      const exprStr = tangentMatch[1].trim();
      const x0 = this.evaluateReal(tangentMatch[2].trim(), 0);
      if (!Number.isFinite(x0)) {
        throw new Error('For tangent(expr, x0), x0 must be a real number.');
      }
      const sym = differentiateSymbolic(exprStr);
      const f = (x: number) => this.evaluateReal(exprStr, x);
      const y0 = f(x0);
      const m = evalAst(sym.derivativeNode, x0);
      if (!Number.isFinite(y0) || !Number.isFinite(m)) {
        throw new Error(`Function or derivative is undefined at x₀ = ${this.fmt(x0)}.`);
      }
      const b = y0 - m * x0;
      const eq = this.formatLineEquation(m, b);
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'FUNCTION',
        result: eq,
        steps: [
          {
            titleKm: 'គណនាដេរីវេ f\'(x) និងមេគុណប្រាប់ទិស m = f\'(x₀) (§31)',
            titleEn: 'Compute derivative f\'(x) and slope m = f\'(x₀) (§31)',
            detailKm: `គណនា f'(x) = ${sym.derivativePretty} រួចជំនួស x₀ = ${this.fmt(x0)} យើងបាន m = ${this.fmt(m)} និង f(${this.fmt(x0)}) = ${this.fmt(y0)}។`,
            detailEn: `Derivative f'(x) = ${sym.derivativePretty}. At x₀ = ${this.fmt(x0)}, slope m = ${this.fmt(m)} and y₀ = ${this.fmt(y0)}.`,
            mathExpression: `f'(x) = ${sym.derivativePretty}\nm = f'(${this.fmt(x0)}) = ${this.fmt(m)},   y₀ = f(${this.fmt(x0)}) = ${this.fmt(y0)}`,
          },
          {
            titleKm: 'សមីការបន្ទាត់ប៉ះ y = f\'(x₀)(x − x₀) + f(x₀) (§31)',
            titleEn: 'Apply tangent line equation y = f\'(x₀)(x − x₀) + f(x₀) (§31)',
            detailKm: 'ជំនួស m, x₀, y₀ ចូលក្នុងសមីការបន្ទាត់ប៉ះ រួចបង្រួម។',
            detailEn: 'Substitute m, x₀, and y₀ into the tangent line equation and simplify.',
            mathExpression: `យើងមាន : y = ${this.fmt(m)}(x − ${this.fmt(x0)}) + ${this.fmt(y0)}\nដូចនេះ : ${eq}`,
          },
        ],
        graph: this.buildGraph(`f(x) = ${this.prettify(exprStr)}`, f, [x0], x0),
      };
    }

    const derivMatch =
      normalized.match(/^d\/dx\s*\((.+)\)$/i) ||
      (!normalized.includes('=') ? normalized.match(/^\((.+)\)\s*'$/) : null);

    if (derivMatch) {
      const inner = derivMatch[1].trim();
      const sym = differentiateSymbolic(inner);
      const evalD = (x: number) => evalAst(sym.derivativeNode, x);
      const roots = this.findNumericRoots(evalD, -10, 10);

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'FUNCTION',
        result: `y' = ${sym.derivativePretty}`,
        steps: sym.steps,
        graph: this.buildGraph(`y' = ${sym.derivativePretty}`, evalD, roots, 0),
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

    try {
      const sym = differentiateSymbolic(rhs);
      const evalD = (x: number) => evalAst(sym.derivativeNode, x);
      const critPts = this.findNumericRoots(evalD, -10, 10);
      const ruleNums = sym.appliedRules.map((r) => `#${r.ruleNo}`).join(', ');

      steps.push({
        titleKm: `គណនាដេរីវេទី១ f'(x) (រូបមន្ត ${ruleNums || 'ដេរីវេ'})`,
        titleEn: `Compute first derivative f'(x) (Rule ${ruleNums || 'derivative'})`,
        detailKm:
          sym.appliedRules.length > 0
            ? `ប្រើរូបមន្តដេរីវេថ្នាក់ទី១២៖ ${sym.appliedRules.map((r) => r.formula).join(' , ')}`
            : 'ដេរីវេទី១ បង្ហាញពីចន្លោះកើន ចន្លោះចុះ និងចំណុចបរមានៃខ្សែកោង។',
        detailEn:
          sym.appliedRules.length > 0
            ? `Applied Grade 12 derivative rule(s): ${sym.appliedRules.map((r) => r.formula).join(' , ')}`
            : 'First derivative identifies monotonicity and local extrema.',
        mathExpression: `f'(x) = ${sym.derivativePretty}`,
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

      // PDF §32 Parity & §33 Inflection Point f''(x) = 0
      const paritySamples = [0.5, 1.3, 2.7];
      const isEven = paritySamples.every((v) => {
        const a = f(v);
        const b = f(-v);
        return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-4;
      });
      const isOdd = paritySamples.every((v) => {
        const a = f(v);
        const b = f(-v);
        return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a + b) < 1e-4;
      });
      const parityKm = isEven
        ? 'អនុគមន៍គូ (f(−x) = f(x) • ឆ្លុះធៀបអ័ក្ស Oy)'
        : isOdd
          ? 'អនុគមន៍សេស (f(−x) = −f(x) • ឆ្លុះធៀបគល់ O)'
          : 'មិនមែនអនុគមន៍គូ និងមិនមែនសេស';
      const parityEn = isEven
        ? 'Even function (f(−x) = f(x), y-axis symmetry)'
        : isOdd
          ? 'Odd function (f(−x) = −f(x), origin symmetry)'
          : 'Neither even nor odd';

      try {
        const sym2 = differentiateAst(sym.derivativeNode);
        const evalD2 = (x: number) => evalAst(sym2.derivativeNode, x);
        const inflPts = this.findNumericRoots(evalD2, -10, 10).filter(
          (ix) => evalD2(ix - 1e-3) * evalD2(ix + 1e-3) < 0,
        );
        const inflDesc =
          inflPts.length > 0
            ? inflPts.map((ix) => `I(${this.fmt(ix)}, ${this.fmt(f(ix))})`).join(' ,  ')
            : 'គ្មានចំណុចរបត់ / None';
        steps.push({
          titleKm: "ភាពគូ-សេស (§32) និងចំណុចរបត់ f''(x) = 0 (§33)",
          titleEn: "Parity (§32) & Inflection point f''(x) = 0 (§33)",
          detailKm: `${parityKm}។ ដេរីវេទី២ f''(x) = ${sym2.derivativePretty} ⇒ ចំណុចរបត់៖ ${inflDesc}។`,
          detailEn: `${parityEn}. Second derivative f''(x) = ${sym2.derivativePretty} ⇒ Inflection: ${inflDesc}.`,
          mathExpression: `f''(x) = ${sym2.derivativePretty}\nចំណុចរបត់ : ${inflDesc}`,
        });
      } catch {
        // Ignore if 2nd derivative cannot be simplified
      }

      resultSummary = `f'(x) = ${sym.derivativePretty}` + (critPts.length > 0 ? ` | Extrema: ${critDesc}` : '');
    } catch {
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
  // 7. ធរណីមាត្រ (3D SPACE GEOMETRY §13–§36 & CONICS pp. 8–12)
  // =========================================================================
  private isConicEquation(normalized: string): boolean {
    const compact = normalized.replace(/\s+/g, '');
    return (
      /^x\^2\/\d+(?:\.\d+)?[+-]y\^2\/\d+(?:\.\d+)?=1$/i.test(compact) ||
      /^y\^2\/\d+(?:\.\d+)?-x\^2\/\d+(?:\.\d+)?=1$/i.test(compact) ||
      /^\(x[+-]\d+(?:\.\d+)?\)\^2\/\d+(?:\.\d+)?[+-]\(y[+-]\d+(?:\.\d+)?\)\^2\/\d+(?:\.\d+)?=1$/i.test(compact) ||
      /^\(y[+-]\d+(?:\.\d+)?\)\^2\/\d+(?:\.\d+)?-\(x[+-]\d+(?:\.\d+)?\)\^2\/\d+(?:\.\d+)?=1$/i.test(compact) ||
      /^y\^2=[+-]?\d+(?:\.\d+)?\*?x$/i.test(compact) ||
      /^x\^2=[+-]?\d+(?:\.\d+)?\*?y$/i.test(compact) ||
      /^\(y[+-]\d+(?:\.\d+)?\)\^2=[+-]?\d+(?:\.\d+)?\*?\(x[+-]\d+(?:\.\d+)?\)$/i.test(compact) ||
      /^\(x[+-]\d+(?:\.\d+)?\)\^2=[+-]?\d+(?:\.\d+)?\*?\(y[+-]\d+(?:\.\d+)?\)$/i.test(compact)
    );
  }

  private solveGeometry(raw: string, normalized: string): SolvedMathResult {
    const compact = normalized.replace(/\s+/g, '');

    // Conic 1: Parabola (PDF pp. 8–9)
    const paraHOrigin = compact.match(/^y\^2=([+-]?\d+(?:\.\d+)?)\*?x$/i);
    const paraVOrigin = compact.match(/^x\^2=([+-]?\d+(?:\.\d+)?)\*?y$/i);
    const paraHShift = compact.match(/^\(y([+-]\d+(?:\.\d+)?)\)\^2=([+-]?\d+(?:\.\d+)?)\*?\(x([+-]\d+(?:\.\d+)?)\)$/i);
    const paraVShift = compact.match(/^\(x([+-]\d+(?:\.\d+)?)\)\^2=([+-]?\d+(?:\.\d+)?)\*?\(y([+-]\d+(?:\.\d+)?)\)$/i);
    if (paraHOrigin || paraVOrigin || paraHShift || paraVShift) {
      const horizontal = Boolean(paraHOrigin || paraHShift);
      const fourP = Number(
        paraHOrigin?.[1] ?? paraVOrigin?.[1] ?? paraHShift?.[2] ?? paraVShift?.[2],
      );
      const p = fourP / 4;
      const h = paraHShift ? -Number(paraHShift[3]) : paraVShift ? -Number(paraVShift[1]) : 0;
      const k = paraHShift ? -Number(paraHShift[1]) : paraVShift ? -Number(paraVShift[3]) : 0;
      const focus = horizontal
        ? `F(${this.fmt(h + p)}, ${this.fmt(k)})`
        : `F(${this.fmt(h)}, ${this.fmt(k + p)})`;
      const directrix = horizontal ? `x = ${this.fmt(h - p)}` : `y = ${this.fmt(k - p)}`;
      const axis = horizontal ? `y = ${this.fmt(k)}` : `x = ${this.fmt(h)}`;
      const formLabel = horizontal ? '(y − k)² = 4p(x − h)' : '(x − h)² = 4p(y − k)';

      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: `Parabola: V(${this.fmt(h)}, ${this.fmt(k)}), p=${this.fmt(p)}, ${focus}, D: ${directrix}`,
        steps: [
          {
            titleKm: `កំណត់ទម្រង់ស្តង់ដារប៉ារ៉ាបូល ${formLabel}`,
            titleEn: `Identify standard Parabola form ${formLabel}`,
            detailKm: `កំពូល V(${this.fmt(h)}, ${this.fmt(k)}), 4p = ${this.fmt(fourP)} នាំឱ្យ p = ${this.fmt(p)}។`,
            detailEn: `Vertex V(${this.fmt(h)}, ${this.fmt(k)}), 4p = ${this.fmt(fourP)} ⇒ p = ${this.fmt(p)}.`,
            mathExpression: `V(${this.fmt(h)}, ${this.fmt(k)}),   p = ${this.fmt(p)}`,
          },
          {
            titleKm: 'រកកំណុំ F បន្ទាត់ប្រាប់ទិស D និងអ័ក្សឆ្លុះ',
            titleEn: 'Compute Focus F, Directrix D, and Axis of symmetry',
            detailKm: `កំណុំ ${focus}, បន្ទាត់ប្រាប់ទិស D: ${directrix} និងអ័ក្សឆ្លុះ ${axis}។`,
            detailEn: `Focus ${focus}, directrix D: ${directrix}, axis of symmetry ${axis}.`,
            mathExpression: `កំណុំ : ${focus}\nបន្ទាត់ប្រាប់ទិស D : ${directrix}\nអ័ក្សឆ្លុះ : ${axis}`,
          },
        ],
        graph: null,
      };
    }

    // Conic 2: Shifted or origin Ellipse / Hyperbola (PDF pp. 10–12)
    const conicXY =
      compact.match(/^x\^2\/(\d+(?:\.\d+)?)([+-])y\^2\/(\d+(?:\.\d+)?)=1$/i) ||
      compact.match(/^\(x([+-]\d+(?:\.\d+)?)\)\^2\/(\d+(?:\.\d+)?)([+-])\(y([+-]\d+(?:\.\d+)?)\)\^2\/(\d+(?:\.\d+)?)=1$/i);
    const conicYX =
      compact.match(/^y\^2\/(\d+(?:\.\d+)?)-x\^2\/(\d+(?:\.\d+)?)=1$/i) ||
      compact.match(/^\(y([+-]\d+(?:\.\d+)?)\)\^2\/(\d+(?:\.\d+)?)-\(x([+-]\d+(?:\.\d+)?)\)\^2\/(\d+(?:\.\d+)?)=1$/i);

    if (conicXY || conicYX) {
      let h = 0;
      let k = 0;
      let aSq: number;
      let bSq: number;
      let sign: '+' | '-';
      let yFirst = false;

      if (conicXY) {
        if (conicXY.length === 4) {
          aSq = Number(conicXY[1]);
          sign = conicXY[2] as '+' | '-';
          bSq = Number(conicXY[3]);
        } else {
          h = -Number(conicXY[1]);
          aSq = Number(conicXY[2]);
          sign = conicXY[3] as '+' | '-';
          k = -Number(conicXY[4]);
          bSq = Number(conicXY[5]);
        }
      } else {
        yFirst = true;
        sign = '-';
        if (conicYX!.length === 3) {
          aSq = Number(conicYX![1]);
          bSq = Number(conicYX![2]);
        } else {
          k = -Number(conicYX![1]);
          aSq = Number(conicYX![2]);
          h = -Number(conicYX![3]);
          bSq = Number(conicYX![4]);
        }
      }

      const a = Math.sqrt(aSq);
      const b = Math.sqrt(bSq);

      if (sign === '+') {
        const major = Math.max(a, b);
        const minor = Math.min(a, b);
        const c = Math.sqrt(Math.abs(aSq - bSq));
        const e = major > 0 ? c / major : 0;
        const horizontal = aSq >= bSq;
        const foci = horizontal
          ? `(${this.fmt(h)} ± ${this.fmt(c)}, ${this.fmt(k)})`
          : `(${this.fmt(h)}, ${this.fmt(k)} ± ${this.fmt(c)})`;
        const vertices = horizontal
          ? `(${this.fmt(h)} ± ${this.fmt(major)}, ${this.fmt(k)})`
          : `(${this.fmt(h)}, ${this.fmt(k)} ± ${this.fmt(major)})`;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'GEOMETRY',
          result: `Ellipse: a=${this.fmt(major)}, b=${this.fmt(minor)}, c=${this.fmt(c)}, e=${this.fmt(e)}`,
          steps: [
            {
              titleKm: 'កំណត់ប្រភេទកោនិក (អេលីប) ផ្ចិត និងកន្លះអ័ក្ស a, b',
              titleEn: 'Identify Ellipse center and semi-axes a, b',
              detailKm: `ផ្ចិត I(${this.fmt(h)}, ${this.fmt(k)}), កន្លះអ័ក្សធំ a = ${this.fmt(major)} (2a = ${this.fmt(2 * major)}), កន្លះអ័ក្សតូច b = ${this.fmt(minor)} (2b = ${this.fmt(2 * minor)})។`,
              detailEn: `Center I(${this.fmt(h)}, ${this.fmt(k)}), semi-major a = ${this.fmt(major)}, semi-minor b = ${this.fmt(minor)}.`,
              mathExpression: `I(${this.fmt(h)}, ${this.fmt(k)}),   a = ${this.fmt(major)},   b = ${this.fmt(minor)}`,
            },
            {
              titleKm: 'គណនាចម្ងាយកំណុំ c = √(a² − b²), អិចសង់ទ្រីស៊ីតេ e = c/a និងកំពូល',
              titleEn: 'Compute c = √(a² − b²), eccentricity e = c/a, vertices & foci',
              detailKm: `កំពូលធំ ${vertices}, កំណុំ F₁, F₂ ${foci} និង e = c/a = ${this.fmt(e)}។`,
              detailEn: `Major vertices ${vertices}, foci ${foci}, eccentricity e = ${this.fmt(e)}.`,
              mathExpression: `c = ${this.fmt(c)},   e = ${this.fmt(e)}\nF = ${foci}`,
            },
          ],
          graph: null,
        };
      } else {
        const c = Math.sqrt(aSq + bSq);
        const e = a > 0 ? c / a : 0;
        const foci = yFirst
          ? `(${this.fmt(h)}, ${this.fmt(k)} ± ${this.fmt(c)})`
          : `(${this.fmt(h)} ± ${this.fmt(c)}, ${this.fmt(k)})`;
        const asymSlope = yFirst ? `${this.fmt(a)}/${this.fmt(b)}` : `${this.fmt(b)}/${this.fmt(a)}`;
        const asym =
          h === 0 && k === 0
            ? `y = ±(${asymSlope})x`
            : `y = ${this.fmt(k)} ± (${asymSlope})(x − ${this.fmt(h)})`;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'GEOMETRY',
          result: `Hyperbola: a=${this.fmt(a)}, b=${this.fmt(b)}, c=${this.fmt(c)}, e=${this.fmt(e)}`,
          steps: [
            {
              titleKm: 'កំណត់ប្រភេទកោនិក (អ៊ីពែបូល) ផ្ចិត ប៉ារ៉ាម៉ែត្រ a, b និងអាស៊ីមតូត',
              titleEn: 'Identify Hyperbola center, parameters a, b & asymptotes',
              detailKm: `ផ្ចិត I(${this.fmt(h)}, ${this.fmt(k)}), a = ${this.fmt(a)}, b = ${this.fmt(b)} និងអាស៊ីមតូត ${asym}។`,
              detailEn: `Center I(${this.fmt(h)}, ${this.fmt(k)}), a = ${this.fmt(a)}, b = ${this.fmt(b)}, asymptotes ${asym}.`,
              mathExpression: `a = ${this.fmt(a)},   b = ${this.fmt(b)}\nអាស៊ីមតូត : ${asym}`,
            },
            {
              titleKm: 'គណនាចម្ងាយកំណុំ c = √(a² + b²) និង e = c/a',
              titleEn: 'Compute focal distance c = √(a² + b²) and eccentricity e = c/a',
              detailKm: `កំណុំទាំងពីរគឺ F ${foci} និង e = ${this.fmt(e)}។`,
              detailEn: `Foci at ${foci} and eccentricity e = ${this.fmt(e)}.`,
              mathExpression: `c = ${this.fmt(c)},   e = ${this.fmt(e)}\nF = ${foci}`,
            },
          ],
          graph: null,
        };
      }
    }

    // PDF §26: Sphere sphere((a,b,c), r)
    const sphereMatch = normalized.match(/^sphere\s*\(\s*\(([^)]+)\)\s*,\s*([^)]+)\s*\)$/i);
    if (sphereMatch) {
      const [a, b, c] = this.parseVec3(sphereMatch[1]);
      const r = this.evaluateReal(sphereMatch[2], 0);
      if (!Number.isFinite(r) || r <= 0) throw new Error('Sphere radius r must be positive.');
      const term = (v: string, val: number) =>
        Math.abs(val) < 1e-9 ? `${v}²` : `(${v} ${val > 0 ? '−' : '+'} ${this.fmt(Math.abs(val))})²`;
      const eq = `${term('x', a)} + ${term('y', b)} + ${term('z', c)} = ${this.fmt(r * r)}`;
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: eq,
        steps: [
          {
            titleKm: 'រូបមន្តសមីការស្វ៊ែរក្នុងលំហ (§26)',
            titleEn: 'Apply 3D Sphere Equation (§26)',
            detailKm: `ស្វ៊ែរផ្ចិត I(${this.fmt(a)}, ${this.fmt(b)}, ${this.fmt(c)}) និងកាំ r = ${this.fmt(r)} មានសមីការ (x−a)²+(y−b)²+(z−c)² = r²។`,
            detailEn: `Sphere with center I(${this.fmt(a)}, ${this.fmt(b)}, ${this.fmt(c)}) and radius r = ${this.fmt(r)}.`,
            mathExpression: `យើងមាន : (x − a)² + (y − b)² + (z − c)² = r²\nដូចនេះ : ${eq}`,
          },
        ],
        graph: null,
      };
    }

    // PDF §29: Point-to-Plane distance dplane((x0,y0,z0), (a,b,c,d))
    const dplaneMatch = normalized.match(/^dplane\s*\(\s*\(([^)]+)\)\s*,\s*\(([^)]+)\)\s*\)$/i);
    if (dplaneMatch) {
      const [x0, y0, z0] = this.parseVec3(dplaneMatch[1]);
      const planeParts = dplaneMatch[2].split(',').map((s) => this.evaluateReal(s.trim(), 0));
      if (planeParts.length !== 4 || planeParts.some((n) => !Number.isFinite(n))) {
        throw new Error('Use dplane((x0,y0,z0), (a,b,c,d)) for plane ax + by + cz + d = 0.');
      }
      const [a, b, c, d] = planeParts;
      const denomSq = a * a + b * b + c * c;
      if (denomSq < 1e-12) throw new Error('Plane normal vector (a,b,c) cannot be zero.');
      const num = Math.abs(a * x0 + b * y0 + c * z0 + d);
      const dist = num / Math.sqrt(denomSq);
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: `d(M, (P)) = ${this.fmt(dist)} (${this.fmt(num)} / √${this.fmt(denomSq)})`,
        steps: [
          {
            titleKm: 'រូបមន្តចម្ងាយពីចំណុចទៅប្លង់ d(M, (P)) (§29)',
            titleEn: 'Apply Point-to-Plane Distance Formula (§29)',
            detailKm: `ប្លង់ (P): ${this.formatPlaneEquation(a, b, c, d)} និងចំណុច M(${this.fmt(x0)}, ${this.fmt(y0)}, ${this.fmt(z0)})។`,
            detailEn: `Plane (P): ${this.formatPlaneEquation(a, b, c, d)}, point M(${this.fmt(x0)}, ${this.fmt(y0)}, ${this.fmt(z0)}).`,
            mathExpression: `យើងមាន : d(M, (P)) = |ax₀ + by₀ + cz₀ + d| / √(a² + b² + c²)\nគេបាន : d = |${this.fmt(a)}(${this.fmt(x0)}) + ${this.fmt(b)}(${this.fmt(y0)}) + ${this.fmt(c)}(${this.fmt(z0)}) + ${this.fmt(d)}| / √(${this.fmt(denomSq)})`,
          },
          {
            titleKm: 'លទ្ធផលចម្ងាយចុងក្រោយ',
            titleEn: 'Final distance value',
            detailKm: `ចម្ងាយស្មើ ${this.fmt(num)} / √${this.fmt(denomSq)} ≈ ${this.fmt(dist)}។`,
            detailEn: `Distance equals ${this.fmt(num)} / √${this.fmt(denomSq)} ≈ ${this.fmt(dist)}.`,
            mathExpression: `ដូចនេះ : d(M, (P)) = ${this.fmt(num)} / √${this.fmt(denomSq)} ≈ ${this.fmt(dist)}`,
          },
        ],
        graph: null,
      };
    }

    // PDF §31: Centroid of triangle centroid((A),(B),(C)) & §23 Plane through 3 points plane3((A),(B),(C))
    const threePtMatch = normalized.match(/^(centroid|plane3)\s*\(\s*\(([^)]+)\)\s*,\s*\(([^)]+)\)\s*,\s*\(([^)]+)\)\s*\)$/i);
    if (threePtMatch) {
      const mode = threePtMatch[1].toLowerCase();
      const A = this.parseVec3(threePtMatch[2]);
      const B = this.parseVec3(threePtMatch[3]);
      const C = this.parseVec3(threePtMatch[4]);

      if (mode === 'centroid') {
        const G = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
        const res = `G(${G.map((v) => this.fmt(v)).join(', ')})`;
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'GEOMETRY',
          result: res,
          steps: [
            {
              titleKm: 'រូបមន្តទីប្រជុំទម្ងន់ត្រីកោណ ABC (§31)',
              titleEn: 'Apply Triangle Centroid Formula (§31)',
              detailKm: 'ដោយ GA⃗ + GB⃗ + GC⃗ = 0⃗ យើងបាន G = ((xA+xB+xC)/3, (yA+yB+yC)/3, (zA+zB+zC)/3)។',
              detailEn: 'Since GA⃗ + GB⃗ + GC⃗ = 0⃗, average the coordinates of A, B, and C.',
              mathExpression: `ដូចនេះ : ${res}`,
            },
          ],
          graph: null,
        };
      }

      // plane3((A),(B),(C)) -> n = AB x AC, plus triangle area §27
      const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const ac = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const nx = ab[1] * ac[2] - ab[2] * ac[1];
      const ny = ab[2] * ac[0] - ab[0] * ac[2];
      const nz = ab[0] * ac[1] - ab[1] * ac[0];
      const mag = Math.hypot(nx, ny, nz);
      if (mag < 1e-9) {
        return {
          expression: raw,
          normalizedExpression: normalized,
          topic: 'GEOMETRY',
          result: 'Collinear points (AB⃗ × AC⃗ = 0⃗)',
          steps: [
            {
              titleKm: 'ពិនិត្យចំណុចរត់ត្រង់ជួរ (§22)',
              titleEn: 'Collinearity check (§22)',
              detailKm: 'ដោយ AB⃗ × AC⃗ = (0, 0, 0) នោះចំណុច A, B, C រត់ត្រង់ជួរគ្នា។',
              detailEn: 'Since AB⃗ × AC⃗ = 0⃗, points A, B, and C are collinear.',
              mathExpression: 'AB⃗ × AC⃗ = (0, 0, 0)',
            },
          ],
          graph: null,
        };
      }
      const d = -(nx * A[0] + ny * A[1] + nz * A[2]);
      const eq = this.formatPlaneEquation(nx, ny, nz, d);
      const area = mag / 2;
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: `${eq} (S△ = ${this.fmt(area)})`,
        steps: [
          {
            titleKm: 'រកវ៉ិចទ័រណរម៉ាល់ n⃗ = AB⃗ × AC⃗ (§23)',
            titleEn: 'Find normal vector n⃗ = AB⃗ × AC⃗ (§23)',
            detailKm: `AB⃗ = (${ab.map((v) => this.fmt(v)).join(', ')}), AC⃗ = (${ac.map((v) => this.fmt(v)).join(', ')})។`,
            detailEn: `Compute AB⃗ and AC⃗, then take their cross product.`,
            mathExpression: `n⃗ = AB⃗ × AC⃗ = (${this.fmt(nx)}, ${this.fmt(ny)}, ${this.fmt(nz)})\nS_△ABC = ½|AB⃗ × AC⃗| = ${this.fmt(area)}`,
          },
          {
            titleKm: 'សរសេរសមីការប្លង់កាត់តាម A, B, C (§24)',
            titleEn: 'Write plane equation through A, B, C (§24)',
            detailKm: 'ប្រើរូបមន្ត a(x − xA) + b(y − yA) + c(z − zA) = 0។',
            detailEn: 'Substitute point A and normal vector n⃗.',
            mathExpression: `ដូចនេះ : (ABC): ${eq}`,
          },
        ],
        graph: null,
      };
    }

    // PDF §28: Tetrahedron volume tetra((A),(B),(C),(D))
    const tetraMatch = normalized.match(/^tetra\s*\(\s*\(([^)]+)\)\s*,\s*\(([^)]+)\)\s*,\s*\(([^)]+)\)\s*,\s*\(([^)]+)\)\s*\)$/i);
    if (tetraMatch) {
      const A = this.parseVec3(tetraMatch[1]);
      const B = this.parseVec3(tetraMatch[2]);
      const C = this.parseVec3(tetraMatch[3]);
      const D = this.parseVec3(tetraMatch[4]);
      const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const ac = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const ad = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
      const cx = ab[1] * ac[2] - ab[2] * ac[1];
      const cy = ab[2] * ac[0] - ab[0] * ac[2];
      const cz = ab[0] * ac[1] - ab[1] * ac[0];
      const triple = Math.abs(cx * ad[0] + cy * ad[1] + cz * ad[2]);
      const vol = triple / 6;
      return {
        expression: raw,
        normalizedExpression: normalized,
        topic: 'GEOMETRY',
        result: `V_ABCD = ${this.fmt(vol)} (${this.fmt(triple)}/6)`,
        steps: [
          {
            titleKm: 'គណនាវ៉ិចទ័រ AB⃗, AC⃗, AD⃗ និងផលគុណចម្រុះ (§28)',
            titleEn: 'Compute vectors AB⃗, AC⃗, AD⃗ and scalar triple product (§28)',
            detailKm: `AB⃗ × AC⃗ = (${this.fmt(cx)}, ${this.fmt(cy)}, ${this.fmt(cz)}) និង |(AB⃗ × AC⃗)·AD⃗| = ${this.fmt(triple)}។`,
            detailEn: `Cross product AB⃗ × AC⃗ = (${this.fmt(cx)}, ${this.fmt(cy)}, ${this.fmt(cz)}); scalar triple product = ${this.fmt(triple)}.`,
            mathExpression: `|(AB⃗ × AC⃗)·AD⃗| = ${this.fmt(triple)} (មាឌប្រលេពីប៉ែត)`,
          },
          {
            titleKm: 'គណនាមាឌតេត្រាអែត V = (1/6)|(AB⃗ × AC⃗)·AD⃗| (§28)',
            titleEn: 'Compute tetrahedron volume V = (1/6)|(AB⃗ × AC⃗)·AD⃗| (§28)',
            detailKm: `ចែក ${this.fmt(triple)} នឹង 6 យើងបានមាឌតេត្រាអែត V = ${this.fmt(vol)} ឯកតាមាឌ។`,
            detailEn: `Divide ${this.fmt(triple)} by 6 to obtain V_ABCD = ${this.fmt(vol)} cubic units.`,
            mathExpression: `ដូចនេះ : V_ABCD = ${this.fmt(triple)} / 6 = ${this.fmt(vol)}`,
          },
        ],
        graph: null,
      };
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

  private formatLineEquation(m: number, b: number): string {
    if (Math.abs(m) < 1e-9) return `y = ${this.fmt(b)}`;
    const mx = this.formatCoeffX(m);
    if (Math.abs(b) < 1e-9) return `y = ${mx}`;
    return b > 0 ? `y = ${mx} + ${this.fmt(b)}` : `y = ${mx} − ${this.fmt(Math.abs(b))}`;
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
      case 'cot': {
        const t = Math.tan(arg);
        return Math.abs(t) < 1e-12 ? Number.NaN : 1 / t;
      }
      case 'sec': {
        const c = Math.cos(arg);
        return Math.abs(c) < 1e-12 ? Number.NaN : 1 / c;
      }
      case 'csc':
      case 'cosec': {
        const s = Math.sin(arg);
        return Math.abs(s) < 1e-12 ? Number.NaN : 1 / s;
      }
      case 'arcsin':
      case 'asin':
        return Math.abs(arg) > 1 ? Number.NaN : Math.asin(arg);
      case 'arccos':
      case 'acos':
        return Math.abs(arg) > 1 ? Number.NaN : Math.acos(arg);
      case 'arctan':
      case 'atan':
        return Math.atan(arg);
      case 'arccot':
      case 'acot':
        return Math.PI / 2 - Math.atan(arg);
      case 'sinh':
        return Math.sinh(arg);
      case 'cosh':
        return Math.cosh(arg);
      case 'tanh':
        return Math.tanh(arg);
      case 'coth': {
        const th = Math.tanh(arg);
        return Math.abs(th) < 1e-12 ? Number.NaN : 1 / th;
      }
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

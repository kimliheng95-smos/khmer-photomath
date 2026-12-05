import { latexToReadableMath, plainMathToLatex, renderRichMathHtml } from '../utils/math-latex.util';
import { Grade12ScopeError, MathSolverService } from './math-solver.service';

describe('MathSolverService (Grade 12 Rules & 65-Page PDF Formula Book)', () => {
  const solver = new MathSolverService();

  it('1a. solves Exponential Limit rules I.1–I.14 and worked (2^x-3^x)/(4^x-5^x)', () => {
    expect(solver.solve('lim(x->-inf)(e^x)').result).toBe('0');
    expect(solver.solve('lim(x->+inf)(e^x)').result).toBe('+∞');
    expect(solver.solve('lim(x->+inf)(x^3/e^x)').result).toBe('0');
    expect(solver.solve('lim(x->+inf)(e^x/x^2)').result).toBe('+∞');
    expect(solver.solve('lim(x->0)((e^x - 1)/x)').result).toBe('1');
    expect(solver.solve('lim(x->0)((e^(3x) - 1)/(3x))').result).toBe('1');
    expect(solver.solve('lim(x->0)((1 + x)^(1/x))').result).toBe('e');
    expect(solver.solve('lim(x->inf)((1 + 1/x)^x)').result).toBe('e');
    expect(solver.solve('lim(x->0)((3^x - 1)/x)').result).toContain('ln(3)');
    expect(solver.solve('lim(x->0)(((1 + x)^5 - 1)/x)').result).toBe('5');

    const worked = solver.solve('lim(x->0)(2^x - 3^x)/(4^x - 5^x)');
    expect(worked.topic).toBe('LIMIT');
    expect(worked.result).toContain('(ln 2 − ln 3) / (ln 4 − ln 5)');
  });

  it('1b. solves Logarithm & Trig Limit rules (PDF pp. 44–48)', () => {
    expect(solver.solve('lim(x->0+)(ln(x))').result).toBe('−∞');
    expect(solver.solve('lim(x->+inf)(ln(x)/x^2)').result).toBe('0');
    expect(solver.solve('lim(x->+inf)(x^2/ln(x))').result).toBe('+∞');
    expect(solver.solve('lim(x->0+)(x*ln(x))').result).toBe('0');
    expect(solver.solve('lim(x->0+)(x^2*ln(x))').result).toBe('0');
    expect(solver.solve('lim(x->0)(ln(1 + x)/x)').result).toBe('1');
    expect(solver.solve('lim(x->0+)(ln(x)/x^2)').result).toBe('−∞');
    expect(solver.solve('lim(x->+inf)(x^2*ln(x))').result).toBe('+∞');
    expect(solver.solve('lim(x->0)(sin(x)/x)').result).toBe('1');
    expect(solver.solve('lim(x->0)(sin(3x)/x)').result).toBe('3');
    expect(solver.solve('lim(x->0)((1 - cos(2x))/(2x))').result).toBe('0');
    expect(solver.solve('lim(x->0)(tan(4x)/(4x))').result).toBe('1');
  });

  it('2. solves Derivative rules 1–43 incl. inverse trig, hyperbolic & x^x (PDF pp. 49–53)', () => {
    expect(solver.solve('d/dx(7)').result).toBe("y' = 0");
    expect(solver.solve('d/dx(5x + 3)').result).toBe("y' = 5");
    expect(solver.solve('d/dx(1/x^3)').result).toBe("y' = −3 / x^4");
    expect(solver.solve('d/dx(sqrt(x))').result).toBe("y' = 1 / (2·√x)");
    expect(solver.solve('d/dx(e^x)').result).toBe("y' = e^x");
    expect(solver.solve('d/dx(ln(x))').result).toBe("y' = 1 / x");
    expect(solver.solve('d/dx(sin(3x^2 + 1))').result).toBe("y' = 6x·cos(3x² + 1)");
    expect(solver.solve('d/dx(cos(2x + 1))').result).toBe("y' = −2·sin(2x + 1)");
    expect(solver.solve('d/dx(tan(2x))').result).toBe("y' = 2 / cos²(2x)");
    expect(solver.solve('d/dx(cot(2x))').result).toBe("y' = −2 / sin²(2x)");
    expect(solver.solve('d/dx(ln(x^2 + 1))').result).toBe("y' = 2x / (x² + 1)");
    expect(solver.solve('d/dx(e^(2x^2 - 1))').result).toBe("y' = 4x·e^(2x² − 1)");
    expect(solver.solve('d/dx(sqrt(3x + 2))').result).toBe("y' = 3 / (2·√(3x + 2))");
    expect(solver.solve("(sin(x))'").result).toBe("y' = cos(x)");
    expect(solver.solve('d/dx(arctan(2x))').result).toBe("y' = 2 / (1 + (2x)^2)");
    expect(solver.solve('d/dx(arcsin(x))').result).toBe("y' = 1 / √(1 − x²)");
    expect(solver.solve('d/dx(sinh(2x))').result).toBe("y' = 2·cosh(2x)");
    expect(solver.solve('d/dx(x^x)').result).toBe("y' = x^x·(1 + ln(x))");
  });

  it('3. solves Grade 12 Integrals, Diff Equations, Function Study, Conics, 3D Geometry & Probability (PDF)', () => {
    // Integrals (pp. 54–65)
    expect(solver.solve('int[0,2](3x^2 - 2x + 1)dx').result).toBe('6');
    expect(solver.solve('int(1/x)dx').result).toBe('ln|x| + C');
    expect(solver.solve('int(1/(4 + x^2))dx').result).toBe('(1/2)·arctan(x/2) + C');
    expect(solver.solve('int(ln(x))dx').result).toBe('x·ln(x) − x + C');
    expect(solver.solve('int(2^x)dx').result).toBe('2ˣ / ln(2) + C');
    expect(solver.solve('int(sin(2x))dx').result).toBe('−(1/2)·cos(2x) + C');

    // Differential Equations (§1–§8)
    expect(solver.solve("y'' - 5y' + 6y = 0").result).toBe('y = C₁e^(3x) + C₂e^(2x)');
    expect(solver.solve("y'' - 5y' + 6y = 12").result).toBe('y = C₁e^(3x) + C₂e^(2x) + 2');
    expect(solver.solve('dy/dx = 3x^2 - 2x + 1').result).toBe('y = x³ − x² + x + C');

    // Function Study (§31–§33)
    const fnRes = solver.solve('f(x) = x^3 - 3x + 2');
    expect(fnRes.result).toContain("f'(x) = 3x² − 3");
    expect(fnRes.steps.some((s) => s.mathExpression.includes("f''(x) = 6x"))).toBe(true);
    expect(solver.solve('tangent(x^3 - 3x, 2)').result).toBe('y = 9x − 16');

    // Conics (pp. 8–12)
    expect(solver.solve('y^2 = 12x').result).toContain('p=3');
    expect(solver.solve('(y - 2)^2 = 8(x + 1)').result).toContain('V(-1, 2)');
    expect(solver.solve('(x - 1)^2/25 + (y + 2)^2/9 = 1').result).toContain('e=0.8');

    // 3D Space Geometry (§13–§36)
    expect(solver.solve('plane((1, 2, 3), (2, -1, 1))').result).toBe('2x − y + z − 3 = 0');
    expect(solver.solve('sphere((1, -2, 3), 5)').result).toBe('(x − 1)² + (y + 2)² + (z − 3)² = 25');
    expect(solver.solve('dplane((1, 2, 3), (2, -1, 2, -5))').result).toContain('d(M, (P)) = 0.3333');
    expect(solver.solve('centroid((1, 2, 3), (4, -1, 0), (1, 5, 6))').result).toBe('G(2, 2, 3)');
    expect(solver.solve('tetra((0, 0, 0), (2, 0, 0), (0, 3, 0), (0, 0, 4))').result).toContain('V_ABCD = 4');

    // Complex & Probability (§1–§12)
    expect(solver.solve('z^2 - 4z + 5 = 0').result).toBe('z₁ = 2 + i, z₂ = 2 − i');
    expect(solver.solve('C(6, 2) / C(10, 2)').result).toContain('1/3');
    expect(solver.solve('cond(0.18, 0.45)').result).toContain('0.4 (40%)');
    expect(solver.solve('zscore(85, 70, 10)').result).toBe('Z = 1.5');
    expect(solver.solve('B(10, 3, 0.4)').steps.some((s) => s.mathExpression.includes('E(X) = 4'))).toBe(true);
  });

  it('4. rejects non-Grade-12 basic arithmetic and simple linear equations', () => {
    expect(() => solver.solve('2 + 3')).toThrow(Grade12ScopeError);
    expect(() => solver.solve('2x + 6 = 14')).toThrow(Grade12ScopeError);
  });

  it('5. converts textbook limits & fractions into KaTeX LaTeX like A = lim_{x->3} (x^3-5x-12)/(2x^2-5x-3)', () => {
    const expr = 'A = lim(x->3)(x^3 - 5x - 12)/(2x^2 - 5x - 3)';
    const solved = solver.solve(expr);
    expect(solved.topic).toBe('LIMIT');
    expect(Number(solved.result)).toBeCloseTo(22 / 7, 3);

    const latex = plainMathToLatex(expr);
    expect(latex).toContain('\\lim_{x \\to 3}');
    expect(latex).toContain('\\frac{x^3 - 5x - 12}{2x^2 - 5x - 3}');

    const html = renderRichMathHtml(expr, true);
    expect(html).toContain('katex-html');
    expect(html).toContain('mfrac');
    expect(html).not.toContain('katex-mathml');

    const readable = latexToReadableMath('$A = \\lim_{x \\to 3} \\frac{x^3 - 5x - 12}{2x^2 - 5x - 3}$');
    expect(readable).toBe('A = lim(x->3) (x^3 - 5x - 12)/(2x^2 - 5x - 3)');
  });

  it('6. renders part-1.pdf cases systems and variation tables with diagonal arrows via KaTeX', () => {
    const casesText =
      'អនុគមន៍មានន័យពេល : $\\begin{cases} 3 + x \\geq 0 \\\\ 6 - x \\geq 0 \\end{cases} \\Leftrightarrow -3 \\leq x \\leq 6$';
    const casesHtml = renderRichMathHtml(casesText, true);
    expect(casesHtml).toContain('katex-html');
    expect(casesHtml).toContain('mtable');
    expect(casesHtml).not.toContain('katex-mathml');

    const multilineVariationTable = [
      'តារាងអថេរភាព :',
      '$\\begin{array}{c|ccccc}',
      'x & -3 & & \\frac{3}{2} & & 6 \\\\ \\hline',
      "y' & & + & 0 & - & \\\\ \\hline",
      'y & 3 & \\nearrow & 3\\sqrt{2} & \\searrow & 3',
      '\\end{array}$',
      'ដូចនេះ : $I = [3, 3\\sqrt{2}]$',
    ].join('\n');
    const tableHtml = renderRichMathHtml(multilineVariationTable, true);
    expect(tableHtml).toContain('katex-html');
    expect(tableHtml).toContain('mtable');
    expect(tableHtml).toContain('↗');
    expect(tableHtml).toContain('↘');
    expect(tableHtml).not.toContain('katex-mathml');
  });

  it('7. renders Grade 12 Probability textbook combinations, complements & conditional formulas via KaTeX', () => {
    const probSolution = [
      'តាមរូបមន្តគោលនៃប្រូបាប : $P(A) = \\frac{n(A)}{n(S)}$',
      'ចំនួនករណីអាច : $n(S) = C(16, 3) = \\frac{16!}{3!13!} = 560$',
      'ចំនួនករណីស្រប : $n(A) = C(4, 1)C(12, 2) = 264$',
      'ប្រូបាបមានលក្ខខណ្ឌ : $P(A / B) = \\frac{P(A \\cap B)}{P(B)}$ និង $P(\\overline{A}) = 1 - P(A)$',
      'ដូចនេះ : $P(A) = \\frac{264}{560} = \\frac{33}{70}$',
    ].join('\n');

    const probHtml = renderRichMathHtml(probSolution, true);
    expect(probHtml).toContain('katex-html');
    expect(probHtml).toContain('mfrac');
    expect(probHtml).toContain('តាមរូបមន្តគោលនៃប្រូបាប');
    expect(probHtml).toContain('ចំនួនករណីអាច');
    expect(probHtml).not.toContain('katex-mathml');
  });
});

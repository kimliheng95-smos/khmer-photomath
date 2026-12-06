import katex from 'katex';

const KHMER_CHAR_RE = /[\u1780-\u17FF]/;
const DELIMITED_MATH_RE = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\))/g;
const RAW_LATEX_RE = /\\(?:frac|lim|int|sqrt|vec|sum|prod|sin|cos|tan|cot|ln|log|cdot|times|pm|infty|to|Rightarrow|Leftrightarrow|Delta|lambda|theta|pi|mu|sigma|mathbb|left|right|begin|end|hline|nearrow|searrow|forall|exists|emptyset|cap|cup|subset|subseteq|overline|bar|approx|binom)\b/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderKatexFragment(latex: string, displayStyle: boolean): string {
  const cleaned = latex.trim();
  if (!cleaned) return '';
  const expr = displayStyle && !cleaned.startsWith('\\displaystyle') ? `\\displaystyle ${cleaned}` : cleaned;
  try {
    return katex.renderToString(expr, {
      displayMode: false,
      output: 'html',
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return escapeHtml(cleaned);
  }
}

/**
 * Renders mixed Khmer/English text and LaTeX/plain math into clean KaTeX HTML.
 * Supports explicit $...$/$$...$$/\(...\)/\[...\] delimiters AND auto-converts
 * plain textbook expressions like `A = lim(x->3)(x^3 - 5x - 12)/(2x^2 - 5x - 3)`.
 */
export function renderRichMathHtml(raw: string, displayStyle = true): string {
  if (!raw || !raw.trim()) return '';

  // Put comma-separated multi-problem items like "$A = ...$, $B = ...$, $C = ...$" onto separate lines for readability
  // Also collapse internal newlines inside delimited math blocks ($...$, $$...$$, \[...\], \(...\)) so multi-line
  // \begin{cases}...\end{cases} or \begin{array}...\end{array} blocks never break across lines before KaTeX renders.
  const collapsedMath = raw.replace(DELIMITED_MATH_RE, (block) => block.replace(/\r?\n/g, ' '));
  DELIMITED_MATH_RE.lastIndex = 0;
  const normalized = collapsedMath.replace(/\$\s*,\s*(?=\$[A-Z]\s*=)/g, '$\n');
  const lines = normalized.split(/\r?\n/);
  const renderedLines = lines.map((line) => renderLine(line, displayStyle));
  if (renderedLines.length === 1) {
    return renderedLines[0];
  }
  return renderedLines
    .map((html) => `<div class="math-katex-line">${html || '&nbsp;'}</div>`)
    .join('');
}

function renderLine(line: string, displayStyle: boolean): string {
  const trimmed = line.trim();
  if (!trimmed) return '';

  // Case 1: Explicit LaTeX delimiters ($...$, $$...$$, \(...\), \[...\])
  if (DELIMITED_MATH_RE.test(trimmed)) {
    DELIMITED_MATH_RE.lastIndex = 0;
    const parts = trimmed.split(DELIMITED_MATH_RE);
    return parts
      .map((part) => {
        if (!part) return '';
        if (part.startsWith('$$') && part.endsWith('$$')) {
          return renderKatexFragment(part.slice(2, -2), true);
        }
        if (part.startsWith('$') && part.endsWith('$')) {
          return renderKatexFragment(part.slice(1, -1), displayStyle);
        }
        if (part.startsWith('\\[') && part.endsWith('\\]')) {
          return renderKatexFragment(part.slice(2, -2), true);
        }
        if (part.startsWith('\\(') && part.endsWith('\\)')) {
          return renderKatexFragment(part.slice(2, -2), displayStyle);
        }
        return `<span class="math-katex-prose">${escapeHtml(part)}</span>`;
      })
      .join('');
  }

  // Extract optional leading textbook connector prefix (e.g. "សំរាយ :", "យើងមាន :", "ចំនួនករណីអាច :", "ករណីទី១ :", "ដូចនេះ :", "1)")
  const prefixMatch = trimmed.match(
    /^((?:សំរាយ|អនុគមន៍មានន័យពេល|លក្ខខណ្ឌចាំបាច់|លក្ខខណ្ឌគ្រប់គ្រាន់|លក្ខខណ្ឌ|ករណីទី[១២៣៤៥0-9]+|វិធីទី[១២៣៤៥0-9]+|គណនាប្រូបាបនៃព្រឹត្តិការណ៍|រកប្រូបាបនៃព្រឹត្តិការណ៍|តាមរូបមន្តគោលនៃប្រូបាប|តាមរូបមន្តគោល|តាមរូបមន្តផលគុណនៃប្រូបាប|តាមរូបមន្ត|ចំនួនករណីអាច|ចំនួនករណីស្រប|តាងព្រឹត្តិការណ៍|សំណុំព្រឹត្តិការណ៍|លំហសំណាក|ព្រឹត្តិការណ៍|តាមសម្មតិកម្ម|សរុបមក|សម្គាល់|យើងមាន|យើងបាន|គេមាន|គេទាញ|នាំឱ្យ|នាំឲ្យ|តាង|ដោយ|គេបាន|ពេលនោះ|តាមនោះ|ម្យ៉ាងទៀត|ផ្ទៀងផ្ទាត់ឡើងវិញ|ផ្អែកលើតារាងអថេរភាព|តារាងអថេរភាព|តារាងសិក្សាសញ្ញា|ច្បាប់បំលែងកូអរដោនេ|ទំនាក់ទំនងវៀត|សន្និដ្ឋាន|នោះ|ដូចនេះ|តែ|កំណុំ|បន្ទាត់ប្រាប់ទិស\s*D|អ័ក្សឆ្លុះ|អាស៊ីមតូត|ចំណុចរបត់|ប្លង់|មាឌ|ចម្លើយ|វិធី|រូបមន្ត)\s*:\s*|\d+[).]\s*|[កខគឃង]\.\s*|#[0-9]+\s*:\s*)/,
  );
  const prefix = prefixMatch ? prefixMatch[1] : '';
  const body = prefix ? trimmed.slice(prefix.length).trim() : trimmed;
  const prefixHtml = prefix
    ? `<span class="math-katex-prose font-bold mr-1.5">${escapeHtml(prefix)}</span>`
    : '';

  if (!body) {
    return prefixHtml;
  }

  // Case 2: Raw LaTeX without $...$ delimiters (and no Khmer inside the body)
  if (RAW_LATEX_RE.test(body) && !KHMER_CHAR_RE.test(body)) {
    return `${prefixHtml}${renderKatexFragment(body, displayStyle)}`;
  }

  // Case 3: Body contains Khmer prose mixed with inline equations — leave as clean prose unless structured
  if (KHMER_CHAR_RE.test(body)) {
    return `${prefixHtml}<span class="math-katex-prose">${escapeHtml(body)}</span>`;
  }

  // Case 4: Pure English sentence (many words, no math operators)
  if (!looksLikeMath(body)) {
    return `${prefixHtml}<span class="math-katex-prose">${escapeHtml(body)}</span>`;
  }

  // Case 5: Plain math expression -> convert to LaTeX and render via KaTeX!
  const latex = plainMathToLatex(body);
  return `${prefixHtml}${renderKatexFragment(latex, displayStyle)}`;
}

function looksLikeMath(text: string): boolean {
  if (/[=^/√∫∞→⇒⇔±≠≤≥∆Δλθπμσ]/.test(text)) return true;
  if (/\b(?:lim|int|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|sqrt|d\/dx|dy\/dx|dot|cross|plane|dist|C|A|P|B)\s*[(\[]/i.test(text)) {
    return true;
  }
  if (/^[+-]?\d+(?:\.\d+)?%?$/.test(text.trim())) return true;
  return false;
}

export function plainMathToLatex(input: string): string {
  let s = input.trim();

  // Normalize Unicode math characters into clean ASCII/LaTeX precursors
  s = s
    .replace(/−|–/g, '-')
    .replace(/×/g, ' \\times ')
    .replace(/·/g, ' \\cdot ')
    .replace(/÷/g, '/')
    .replace(/±/g, ' \\pm ')
    .replace(/≠/g, ' \\neq ')
    .replace(/≤/g, ' \\leq ')
    .replace(/≥/g, ' \\geq ')
    .replace(/⇒/g, ' \\Rightarrow ')
    .replace(/⇔/g, ' \\Leftrightarrow ')
    .replace(/∈/g, ' \\in ')
    .replace(/ℝ/g, '\\mathbb{R}')
    .replace(/ℂ/g, '\\mathbb{C}')
    .replace(/⊥/g, ' \\perp ')
    .replace(/∥/g, ' \\parallel ')
    .replace(/∩/g, ' \\cap ')
    .replace(/∪/g, ' \\cup ')
    .replace(/△/g, '\\triangle ')
    .replace(/≈/g, ' \\approx ')
    .replace(/π/g, '\\pi ')
    .replace(/Δ/g, '\\Delta ')
    .replace(/λ/g, '\\lambda ')
    .replace(/θ/g, '\\theta ')
    .replace(/α/g, '\\alpha ')
    .replace(/β/g, '\\beta ')
    .replace(/μ/g, '\\mu ')
    .replace(/σ/g, '\\sigma ')
    .replace(/Ω/g, '\\Omega ')
    .replace(/∞/g, '\\infty ')
    .replace(/→/g, '->')
    .replace(/′/g, "'")
    // Unicode superscripts & subscripts
    .replace(/⁰/g, '^0')
    .replace(/¹/g, '^1')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/ⁿ⁻¹/g, '^{n-1}')
    .replace(/ⁿ⁺¹/g, '^{n+1}')
    .replace(/ⁿ⁻ᵏ/g, '^{n-k}')
    .replace(/ⁿ/g, '^n')
    .replace(/ˣ/g, '^x')
    .replace(/ᵘ/g, '^u')
    .replace(/ᵛ/g, '^v')
    .replace(/ᵏ/g, '^k')
    .replace(/ᵐ/g, '^m')
    .replace(/⁺/g, '^{+}')
    .replace(/⁻/g, '^{-}')
    .replace(/₀/g, '_0')
    .replace(/₁/g, '_1')
    .replace(/₂/g, '_2')
    .replace(/₃/g, '_3')
    .replace(/ᵢ/g, '_i')
    .replace(/ₖ/g, '_k')
    // Combining arrow vectors: AB⃗ or u⃗ -> \vec{AB} or \vec{u}
    .replace(/([A-Za-z]{1,2})\u20D7/g, '\\vec{$1}')
    .replace(/([A-Za-z]{1,2})->(?=\s|$|[.,=+\-)])/g, '\\vec{$1}')
    // Bar over letter (Ā, z̄)
    .replace(/([A-Za-z])\u0304/g, '\\bar{$1}')
    // Escape % for LaTeX and format conditional probability P(B/A) -> P(B \mid A)
    .replace(/%/g, '\\%')
    .replace(/\bP\s*\(\s*([A-Za-z0-9_]+)\s*\/\s*([A-Za-z0-9_]+)\s*\)/g, 'P($1 \\mid $2)');

  // 1. Definite integral: int[a,b](expr)dx or ∫[a,b](expr)dx
  s = s.replace(
    /(?:int|∫)\s*\[\s*([^,\]]+)\s*,\s*([^\]]+)\s*\]\s*/gi,
    (_m, a: string, b: string) => `\\int_{${formatSubExpr(a)}}^{${formatSubExpr(b)}} `,
  );

  // 2. Indefinite integral: int(expr)dx or ∫(expr)dx
  s = s.replace(/\bint(?=\s*\()/gi, '\\int ').replace(/∫/g, '\\int ');

  // 3. Limits: lim(x->target) -> \lim_{x \to target}
  s = s.replace(/\blim\s*\(\s*([^)]+?)\s*->\s*([^)]+?)\s*\)/gi, (_m, v: string, target: string) => {
    const cleanTarget = target
      .trim()
      .replace(/^\+?inf$/i, '+\\infty')
      .replace(/^-inf$/i, '-\\infty')
      .replace(/^([+-]?\d+(?:\.\d+)?|\w+)\+$/, '$1^{+}')
      .replace(/^([+-]?\d+(?:\.\d+)?|\w+)-$/, '$1^{-}');
    return `\\lim_{${v.trim()} \\to ${cleanTarget}} `;
  });

  // 4. Derivatives: d/dx(...) -> \frac{d}{dx}(...)
  s = s.replace(/\bd\/dx\b/gi, '\\frac{d}{dx}');
  s = s.replace(/\bdy\/dx\b/gi, '\\frac{dy}{dx}');

  // 5. Square roots: sqrt(...) or √(...) or √x
  s = replaceSqrt(s);

  // 6. Exponents with parentheses: ^(...) -> ^{...}
  s = replaceParenExponents(s);

  // 7. Stacked fractions: A / B -> \frac{A}{B}
  s = convertFractionsToLatex(s);

  // 8. Remaining arrows, infinity, and standard math function names
  s = s
    .replace(/->/g, ' \\to ')
    .replace(/\binf\b/gi, '\\infty ')
    .replace(/\b(arcsin|arccos|arctan|arccot|sinh|cosh|tanh|coth|sin|cos|tan|cot|sec|csc|ln|log)\b/g, '\\$1')
    .replace(/\bdx\b/g, '\\,dx')
    .replace(/\bdy\b/g, '\\,dy')
    .replace(/\s*\*\s*/g, ' \\cdot ');

  return s.trim();
}

function formatSubExpr(str: string): string {
  return str.trim().replace(/\binf\b/gi, '\\infty').replace(/\bpi\b/gi, '\\pi');
}

function replaceSqrt(input: string): string {
  let s = input.replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([a-zA-Z0-9]+)/g, '\\sqrt{$1}');
  let idx = s.toLowerCase().indexOf('sqrt(');
  while (idx !== -1) {
    const open = idx + 4;
    const close = findMatchingParen(s, open);
    if (close === -1) break;
    const inner = s.slice(open + 1, close);
    s = `${s.slice(0, idx)}\\sqrt{${inner}}${s.slice(close + 1)}`;
    idx = s.toLowerCase().indexOf('sqrt(');
  }
  return s;
}

function replaceParenExponents(input: string): string {
  let s = input;
  let i = 0;
  while (i < s.length - 1) {
    if (s[i] === '^' && s[i + 1] === '(') {
      const close = findMatchingParen(s, i + 1);
      if (close !== -1) {
        const inner = s.slice(i + 2, close);
        s = `${s.slice(0, i)}^{${inner}}${s.slice(close + 1)}`;
        i += inner.length + 3;
        continue;
      }
    }
    i++;
  }
  return s;
}

function convertFractionsToLatex(input: string): string {
  let s = input;
  // Iteratively replace simple/parenthesized A / B with \frac{A}{B}
  let guard = 0;
  while (guard++ < 25) {
    const slashIdx = findNextFractionSlash(s);
    if (slashIdx === -1) break;

    const leftBounds = extractLeftOperand(s, slashIdx);
    const rightBounds = extractRightOperand(s, slashIdx);
    if (!leftBounds || !rightBounds) break;

    const num = stripMatchingOuterParens(s.slice(leftBounds.start, leftBounds.end).trim());
    const den = stripMatchingOuterParens(s.slice(rightBounds.start, rightBounds.end).trim());

    s = `${s.slice(0, leftBounds.start)}\\frac{${num}}{${den}}${s.slice(rightBounds.end)}`;
  }
  return s;
}

function findNextFractionSlash(s: string): number {
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '/') {
      // Avoid touching LaTeX commands or empty sides
      if (i > 0 && i < s.length - 1) {
        return i;
      }
    }
  }
  return -1;
}

function extractLeftOperand(s: string, slashIdx: number): { start: number; end: number } | null {
  let end = slashIdx;
  while (end > 0 && s[end - 1] === ' ') end--;
  if (end === 0) return null;

  let start = end;
  while (start > 0) {
    const ch = s[start - 1];
    if (ch === ')') {
      const open = findMatchingParenBackward(s, start - 1);
      if (open === -1) break;
      start = open;
      // Include preceding function name or \sqrt if attached
      while (start > 0 && /[a-zA-Z\\_]/.test(s[start - 1])) start--;
      continue;
    }
    if (ch === '}') {
      const open = findMatchingBraceBackward(s, start - 1);
      if (open === -1) break;
      start = open;
      while (start > 0 && /[a-zA-Z\\^_]/.test(s[start - 1])) start--;
      continue;
    }
    if (/[a-zA-Z0-9.^_\\'|]/.test(ch)) {
      start--;
      continue;
    }
    break;
  }

  return start < end ? { start, end } : null;
}

function extractRightOperand(s: string, slashIdx: number): { start: number; end: number } | null {
  let start = slashIdx + 1;
  while (start < s.length && s[start] === ' ') start++;
  if (start >= s.length) return null;

  let end = start;
  if (s[end] === '-' || s[end] === '+') end++;

  while (end < s.length) {
    const ch = s[end];
    if (ch === '(') {
      const close = findMatchingParen(s, end);
      if (close === -1) break;
      end = close + 1;
      continue;
    }
    if (ch === '{') {
      const close = findMatchingBrace(s, end);
      if (close === -1) break;
      end = close + 1;
      continue;
    }
    if (/[a-zA-Z0-9.^_\\'|]/.test(ch)) {
      end++;
      continue;
    }
    break;
  }

  return end > start ? { start, end } : null;
}

function findMatchingParen(s: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findMatchingParenBackward(s: string, closeIdx: number): number {
  let depth = 0;
  for (let i = closeIdx; i >= 0; i--) {
    if (s[i] === ')') depth++;
    else if (s[i] === '(') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findMatchingBrace(s: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findMatchingBraceBackward(s: string, closeIdx: number): number {
  let depth = 0;
  for (let i = closeIdx; i >= 0; i--) {
    if (s[i] === '}') depth++;
    else if (s[i] === '{') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function stripMatchingOuterParens(s: string): string {
  if (s.startsWith('(') && s.endsWith(')')) {
    if (findMatchingParen(s, 0) === s.length - 1) {
      return s.slice(1, -1).trim();
    }
  }
  return s;
}

/**
 * Converts AI LaTeX strings like `$A = \lim_{x \to 3} \frac{x^3 - 5x - 12}{2x^2 - 5x - 3}$`
 * into clean, readable math text for the editable input box (no raw backslashes or `$`).
 */
export function latexToReadableMath(raw: string): string {
  if (!raw) return '';
  let s = raw
    .replace(/\r?\n+/g, ', ')
    .replace(/\$\$/g, '')
    .replace(/\$/g, '')
    .replace(/\\displaystyle\s*/g, '')
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\\,/g, ' ');

  // Convert \lim_{x \to a} -> lim(x->a)
  s = s.replace(/\\lim_\{([^}]+)\}/g, (_m, sub: string) => {
    const clean = sub
      .replace(/\\to/g, '->')
      .replace(/\\infty/g, 'inf')
      .replace(/\^\{([+-])\}/g, '$1')
      .replace(/\s+/g, '');
    return `lim(${clean})`;
  });

  // Convert \int_{a}^{b} -> int[a,b] and \int -> int
  s = s
    .replace(/\\int_\{([^}]+)\}\^\{([^}]+)\}/g, 'int[$1,$2]')
    .replace(/\\int\b/g, 'int');

  // Iteratively convert \frac{A}{B} -> (A)/(B) and \sqrt{A} -> sqrt(A)
  let guard = 0;
  while (guard++ < 25) {
    const fracIdx = s.indexOf('\\frac{');
    if (fracIdx !== -1) {
      const numOpen = fracIdx + 5;
      const numClose = findMatchingBrace(s, numOpen);
      if (numClose !== -1 && s[numClose + 1] === '{') {
        const denOpen = numClose + 1;
        const denClose = findMatchingBrace(s, denOpen);
        if (denClose !== -1) {
          const num = s.slice(numOpen + 1, numClose).trim();
          const den = s.slice(denOpen + 1, denClose).trim();
          s = `${s.slice(0, fracIdx)}(${num})/(${den})${s.slice(denClose + 1)}`;
          continue;
        }
      }
    }
    const sqrtIdx = s.indexOf('\\sqrt{');
    if (sqrtIdx !== -1) {
      const open = sqrtIdx + 5;
      const close = findMatchingBrace(s, open);
      if (close !== -1) {
        const inner = s.slice(open + 1, close).trim();
        s = `${s.slice(0, sqrtIdx)}sqrt(${inner})${s.slice(close + 1)}`;
        continue;
      }
    }
    break;
  }

  // Convert remaining LaTeX commands into clean readable symbols
  s = s
    .replace(/\^\{([^}]+)\}/g, (_m, exp: string) => (exp.length === 1 ? `^${exp}` : `^(${exp})`))
    .replace(/_\{([^}]+)\}/g, '_$1')
    .replace(/\\vec\{([^}]+)\}/g, '$1')
    .replace(/\\mathbb\{R\}/g, 'R')
    .replace(/\\mathbb\{C\}/g, 'C')
    .replace(/\\(arcsin|arccos|arctan|arccot|sinh|cosh|tanh|coth|sin|cos|tan|cot|sec|csc|ln|log)\b/g, '$1')
    .replace(/\\to\b/g, '->')
    .replace(/\\infty\b/g, 'inf')
    .replace(/\\cdot\b/g, '*')
    .replace(/\\times\b/g, '*')
    .replace(/\\pm\b/g, '±')
    .replace(/\\pi\b/g, 'pi')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\lambda\b/g, 'λ')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\Rightarrow\b/g, '=>')
    .replace(/\\Leftrightarrow\b/g, '<=>')
    .replace(/\\neq\b/g, '!=')
    .replace(/\\leq\b/g, '<=')
    .replace(/\\geq\b/g, '>=')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

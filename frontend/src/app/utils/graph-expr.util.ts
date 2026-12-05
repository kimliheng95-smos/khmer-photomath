/**
 * Tiny, safe math-expression compiler used to draw AI-supplied graphs (សង់ក្រាប).
 * No eval(): supports + - * / ^, parentheses, implicit multiplication (2x, 3(x+1), 2sin x),
 * constants pi/e and common functions (sin, cos, tan, ln, log, sqrt, abs, exp, ...).
 */
export type GraphEvaluator = (vars: Record<string, number>) => number;

type Node = (vars: Record<string, number>) => number;

const FUNCTIONS: Record<string, (v: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  arcsin: Math.asin,
  arccos: Math.acos,
  arctan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  ln: Math.log,
  log: Math.log,
  lg: Math.log10,
  log10: Math.log10,
  sqrt: Math.sqrt,
  abs: Math.abs,
  exp: Math.exp,
};

const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E };

function tokenize(src: string): string[] | null {
  const tokens: string[] = [];
  const re = /\s*(\d+\.?\d*|\.\d+|[A-Za-z_]+|[-+*/^(),|])/y;
  let pos = 0;
  while (pos < src.length) {
    re.lastIndex = pos;
    const m = re.exec(src);
    if (!m) {
      if (/^\s*$/.test(src.slice(pos))) break;
      return null;
    }
    tokens.push(m[1]);
    pos = re.lastIndex;
  }
  return tokens;
}

export function compileGraphExpr(raw: string): GraphEvaluator | null {
  if (!raw) return null;
  const src = raw
    .replace(/\$/g, '')
    .replace(/[−–]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/π/g, 'pi')
    .replace(/\\cdot/g, '*')
    .replace(/\*\*/g, '^')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')');
  const tokens = tokenize(src);
  if (!tokens || tokens.length === 0) return null;

  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  const isNumber = (t?: string) => !!t && /^[\d.]/.test(t);
  const isIdent = (t?: string) => !!t && /^[A-Za-z_]/.test(t);
  const startsFactor = (t?: string) => isNumber(t) || isIdent(t) || t === '(';

  function parseExpr(): Node {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = next();
      const right = parseTerm();
      const l = left;
      left = op === '+' ? (v) => l(v) + right(v) : (v) => l(v) - right(v);
    }
    return left;
  }

  function parseTerm(): Node {
    let left = parseUnary();
    for (;;) {
      const t = peek();
      if (t === '*' || t === '/') {
        next();
        const right = parseUnary();
        const l = left;
        left = t === '*' ? (v) => l(v) * right(v) : (v) => l(v) / right(v);
      } else if (startsFactor(t)) {
        const right = parseUnary();
        const l = left;
        left = (v) => l(v) * right(v);
      } else {
        return left;
      }
    }
  }

  function parseUnary(): Node {
    if (peek() === '-') {
      next();
      const inner = parseUnary();
      return (v) => -inner(v);
    }
    if (peek() === '+') {
      next();
      return parseUnary();
    }
    return parsePower();
  }

  function parsePower(): Node {
    const base = parseAtom();
    if (peek() === '^') {
      next();
      const exponent = parseUnary();
      return (v) => Math.pow(base(v), exponent(v));
    }
    return base;
  }

  function parseAtom(): Node {
    const t = next();
    if (t === undefined) throw new Error('unexpected end');
    if (isNumber(t)) {
      const n = parseFloat(t);
      return () => n;
    }
    if (t === '(') {
      const inner = parseExpr();
      if (next() !== ')') throw new Error('missing )');
      return inner;
    }
    if (t === '|') {
      const inner = parseExpr();
      if (next() !== '|') throw new Error('missing |');
      return (v) => Math.abs(inner(v));
    }
    if (isIdent(t)) {
      const name = t.toLowerCase();
      const fn = FUNCTIONS[name];
      if (fn) {
        // function argument: parenthesised, or a power/atom such as "sin x" / "sin^2" is not supported
        const arg = peek() === '(' ? parseAtom() : parsePower();
        return (v) => fn(arg(v));
      }
      if (name in CONSTANTS) {
        const c = CONSTANTS[name];
        return () => c;
      }
      return (v) => {
        const value = v[name];
        return value === undefined ? NaN : value;
      };
    }
    throw new Error(`unexpected token ${t}`);
  }

  try {
    const ast = parseExpr();
    if (i < tokens.length) return null;
    return ast;
  } catch {
    return null;
  }
}


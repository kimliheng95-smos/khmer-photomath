import { MathStep } from '../models/math.model';

export type FuncName =
  | 'sqrt'
  | 'sin'
  | 'cos'
  | 'tan'
  | 'cot'
  | 'sec'
  | 'csc'
  | 'arcsin'
  | 'arccos'
  | 'arctan'
  | 'arccot'
  | 'sinh'
  | 'cosh'
  | 'tanh'
  | 'coth'
  | 'ln'
  | 'log';

export type ExprNode =
  | { kind: 'num'; value: number }
  | { kind: 'const'; name: 'e' | 'pi' }
  | { kind: 'var'; name: 'x' }
  | { kind: 'unary'; op: '-'; arg: ExprNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { kind: 'func'; name: FuncName; arg: ExprNode };

export interface AppliedRule {
  ruleNo: number;
  formula: string;
  titleKm: string;
  titleEn: string;
}

export interface SymbolicDerivativeResult {
  originalPretty: string;
  derivativeNode: ExprNode;
  derivativePretty: string;
  appliedRules: AppliedRule[];
  steps: MathStep[];
}

type TokType = 'NUM' | 'ID' | 'OP' | 'LP' | 'RP' | 'EOF';
interface Tok {
  type: TokType;
  value: string;
}

const FUNC_ALIASES: Record<string, FuncName> = {
  sqrt: 'sqrt',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  cot: 'cot',
  sec: 'sec',
  csc: 'csc',
  cosec: 'csc',
  arcsin: 'arcsin',
  asin: 'arcsin',
  arccos: 'arccos',
  acos: 'arccos',
  arctan: 'arctan',
  atan: 'arctan',
  arccot: 'arccot',
  acot: 'arccot',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  coth: 'coth',
  ln: 'ln',
  log: 'log',
};

export function parseSymbolicExpr(normalized: string): ExprNode {
  const tokens = tokenize(normalized);
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseAddSub = (): ExprNode => {
    let left = parseMulDiv();
    while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value as '+' | '-';
      const right = parseMulDiv();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  };

  const parseMulDiv = (): ExprNode => {
    let left = parseUnary();
    while (
      (peek().type === 'OP' && (peek().value === '*' || peek().value === '/')) ||
      peek().type === 'LP' ||
      peek().type === 'ID'
    ) {
      if (peek().type === 'OP') {
        const op = consume().value as '*' | '/';
        const right = parseUnary();
        left = { kind: 'binary', op, left, right };
      } else {
        const right = parseUnary();
        left = { kind: 'binary', op: '*', left, right };
      }
    }
    return left;
  };

  const parseUnary = (): ExprNode => {
    if (peek().type === 'OP' && peek().value === '+') {
      consume();
      return parseUnary();
    }
    if (peek().type === 'OP' && peek().value === '-') {
      consume();
      return { kind: 'unary', op: '-', arg: parseUnary() };
    }
    return parsePower();
  };

  const parsePower = (): ExprNode => {
    const base = parsePrimary();
    if (peek().type === 'OP' && peek().value === '^') {
      consume();
      const right = parseUnary();
      return { kind: 'binary', op: '^', left: base, right };
    }
    return base;
  };

  const parsePrimary = (): ExprNode => {
    const tok = peek();
    if (tok.type === 'NUM') {
      consume();
      return { kind: 'num', value: Number(tok.value) };
    }
    if (tok.type === 'ID') {
      consume();
      const lower = tok.value.toLowerCase();
      if (lower === 'x') return { kind: 'var', name: 'x' };
      if (lower === 'e') return { kind: 'const', name: 'e' };
      if (lower === 'pi') return { kind: 'const', name: 'pi' };
      const fnName = FUNC_ALIASES[lower];
      if (fnName) {
        if (peek().type === 'LP') {
          consume();
          const arg = parseAddSub();
          if (peek().type !== 'RP') throw new Error(`Missing ")" after ${fnName}(`);
          consume();
          return { kind: 'func', name: fnName, arg };
        }
        const arg = parsePower();
        return { kind: 'func', name: fnName, arg };
      }
      throw new Error(`Unsupported symbol "${tok.value}" in derivative expression.`);
    }
    if (tok.type === 'LP') {
      consume();
      const inner = parseAddSub();
      if (peek().type !== 'RP') throw new Error('Missing closing ")".');
      consume();
      return inner;
    }
    throw new Error(`Unexpected token "${tok.value || 'end'}".`);
  };

  const ast = parseAddSub();
  if (peek().type !== 'EOF') {
    throw new Error(`Unexpected token "${peek().value}".`);
  }
  return ast;
}

export function differentiateSymbolic(normalized: string): SymbolicDerivativeResult {
  const ast = parseSymbolicExpr(normalized);
  return differentiateAst(ast);
}

export function differentiateAst(ast: ExprNode): SymbolicDerivativeResult {
  const rulesMap = new Map<number, AppliedRule>();
  const addRule = (ruleNo: number, formula: string, titleKm: string, titleEn: string) => {
    if (!rulesMap.has(ruleNo)) {
      rulesMap.set(ruleNo, { ruleNo, formula, titleKm, titleEn });
    }
  };

  const rawDeriv = diffNode(ast, addRule);
  const simplified = simplifyNode(rawDeriv);
  const originalPretty = formatNode(ast);
  const derivativePretty = formatNode(simplified);
  const appliedRules = [...rulesMap.values()].sort((a, b) => a.ruleNo - b.ruleNo);

  const steps: MathStep[] = [
    {
      titleKm: 'កំណត់ទម្រង់អនុគមន៍ និងជ្រើសរូបមន្តដេរីវេថ្នាក់ទី១២',
      titleEn: 'Identify function structure and matching derivative rule(s)',
      detailKm:
        appliedRules.length > 0
          ? `អនុវត្តរូបមន្តដេរីវេលេខ ${appliedRules.map((r) => r.ruleNo).join(', ')} ពីតារាងរូបមន្តដេរីវេថ្នាក់ទី១២។`
          : 'អនុវត្តរូបមន្តដេរីវេមូលដ្ឋាន។',
      detailEn:
        appliedRules.length > 0
          ? `Apply Grade 12 derivative rule(s) #${appliedRules.map((r) => r.ruleNo).join(', #')}.`
          : 'Apply basic differentiation rules.',
      mathExpression: appliedRules.map((r) => `#${r.ruleNo}: ${r.formula}`).join('\n'),
    },
    {
      titleKm: 'អនុវត្តរូបមន្តដេរីវេលើកន្សោម',
      titleEn: 'Differentiate according to the selected rule(s)',
      detailKm:
        appliedRules.length === 1
          ? appliedRules[0].titleKm
          : 'គណនាដេរីវេតាមតួនីមួយៗ និងអនុគមន៍បណ្តាក់ (u′)។',
      detailEn:
        appliedRules.length === 1
          ? appliedRules[0].titleEn
          : 'Differentiate each component and apply the chain rule (u′) where needed.',
      mathExpression: `យើងមាន : y = ${originalPretty}\nគេបាន : y' = (${originalPretty})' = ${formatNode(simplifyNode(rawDeriv))}`,
    },
    {
      titleKm: 'បង្រួមលទ្ធផលដេរីវេចុងក្រោយ',
      titleEn: 'Simplify the final derivative',
      detailKm: 'បង្រួមមេគុណ ស្វ័យគុណ និងតួសូន្យ ដើម្បីទទួលបានទម្រង់ស្អាតបំផុត។',
      detailEn: 'Combine constants and simplify zero/identity factors.',
      mathExpression: `ដូចនេះ : y' = ${derivativePretty}`,
    },
  ];

  return {
    originalPretty,
    derivativeNode: simplified,
    derivativePretty,
    appliedRules,
    steps,
  };
}

export function evalAst(node: ExprNode, xVal: number): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'const':
      return node.name === 'e' ? Math.E : Math.PI;
    case 'var':
      return xVal;
    case 'unary':
      return -evalAst(node.arg, xVal);
    case 'binary': {
      const l = evalAst(node.left, xVal);
      const r = evalAst(node.right, xVal);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return Math.abs(r) < 1e-12 ? Number.NaN : l / r;
        case '^':
          return Math.pow(l, r);
      }
      break;
    }
    case 'func': {
      const a = evalAst(node.arg, xVal);
      switch (node.name) {
        case 'sqrt':
          return a < 0 ? Number.NaN : Math.sqrt(a);
        case 'sin':
          return Math.sin(a);
        case 'cos':
          return Math.cos(a);
        case 'tan':
          return Math.tan(a);
        case 'cot': {
          const t = Math.tan(a);
          return Math.abs(t) < 1e-12 ? Number.NaN : 1 / t;
        }
        case 'sec': {
          const c = Math.cos(a);
          return Math.abs(c) < 1e-12 ? Number.NaN : 1 / c;
        }
        case 'csc': {
          const s = Math.sin(a);
          return Math.abs(s) < 1e-12 ? Number.NaN : 1 / s;
        }
        case 'arcsin':
          return Math.abs(a) > 1 ? Number.NaN : Math.asin(a);
        case 'arccos':
          return Math.abs(a) > 1 ? Number.NaN : Math.acos(a);
        case 'arctan':
          return Math.atan(a);
        case 'arccot':
          return Math.PI / 2 - Math.atan(a);
        case 'sinh':
          return Math.sinh(a);
        case 'cosh':
          return Math.cosh(a);
        case 'tanh':
          return Math.tanh(a);
        case 'coth': {
          const th = Math.tanh(a);
          return Math.abs(th) < 1e-12 ? Number.NaN : 1 / th;
        }
        case 'ln':
          return a <= 0 ? Number.NaN : Math.log(a);
        case 'log':
          return a <= 0 ? Number.NaN : Math.log10(a);
      }
    }
  }
}

function isConstant(node: ExprNode): boolean {
  switch (node.kind) {
    case 'num':
    case 'const':
      return true;
    case 'var':
      return false;
    case 'unary':
    case 'func':
      return isConstant(node.arg);
    case 'binary':
      return isConstant(node.left) && isConstant(node.right);
  }
}

function isVarX(node: ExprNode): boolean {
  return node.kind === 'var' && node.name === 'x';
}

function flattenProduct(node: ExprNode): ExprNode[] {
  if (node.kind === 'binary' && node.op === '*') {
    return [...flattenProduct(node.left), ...flattenProduct(node.right)];
  }
  return [node];
}

function diffNode(
  node: ExprNode,
  addRule: (no: number, formula: string, km: string, en: string) => void,
): ExprNode {
  // Rule 1: (k)' = 0
  if (isConstant(node)) {
    addRule(1, "(k)' = 0", 'ដេរីវេនៃចំនួនថេរស្មើ 0', 'Derivative of a constant is 0');
    return { kind: 'num', value: 0 };
  }

  // Rule 2: (x)' = 1
  if (isVarX(node)) {
    addRule(2, "(x)' = 1", 'ដេរីវេនៃអថេរ x ស្មើ 1', 'Derivative of variable x is 1');
    return { kind: 'num', value: 1 };
  }

  // Unary negation
  if (node.kind === 'unary') {
    return { kind: 'unary', op: '-', arg: diffNode(node.arg, addRule) };
  }

  // Functions: Rules 7, 9-13, 25, 27-31 + PDF pp. 49-53 (sec, csc, inverse trig, hyperbolic, log10)
  if (node.kind === 'func') {
    const u = node.arg;
    const simpleX = isVarX(u);
    const du: ExprNode = simpleX ? { kind: 'num', value: 1 } : diffNode(u, addRule);
    const uSq: ExprNode = { kind: 'binary', op: '^', left: u, right: { kind: 'num', value: 2 } };

    switch (node.name) {
      case 'sqrt':
        if (simpleX) {
          addRule(7, "(√x)' = 1 / (2√x)", 'ប្រើរូបមន្ត (√x)′ = 1 / (2√x)', 'Apply (√x)′ = 1 / (2√x)');
        } else {
          addRule(25, "(√u)' = u' / (2√u)", 'ប្រើរូបមន្ត (√u)′ = u′ / (2√u)', 'Apply chain rule (√u)′ = u′ / (2√u)');
        }
        return {
          kind: 'binary',
          op: '/',
          left: du,
          right: { kind: 'binary', op: '*', left: { kind: 'num', value: 2 }, right: { kind: 'func', name: 'sqrt', arg: u } },
        };

      case 'ln':
        if (simpleX) {
          addRule(9, "(ln x)' = 1 / x", 'ប្រើរូបមន្ត (ln x)′ = 1/x', 'Apply (ln x)′ = 1/x');
        } else {
          addRule(27, "(ln u)' = u' / u", 'ប្រើរូបមន្ត (ln u)′ = u′/u', 'Apply chain rule (ln u)′ = u′/u');
        }
        return { kind: 'binary', op: '/', left: du, right: u };

      case 'log':
        addRule(32, "(log₁₀ u)' = u' / (u·ln 10)", 'ប្រើរូបមន្តដេរីវេលោការីតគោល 10: (log u)′ = u′/(u·ln 10)', 'Apply log₁₀ derivative (log u)′ = u′/(u·ln 10)');
        return {
          kind: 'binary',
          op: '/',
          left: du,
          right: { kind: 'binary', op: '*', left: u, right: { kind: 'func', name: 'ln', arg: { kind: 'num', value: 10 } } },
        };

      case 'sin':
        if (simpleX) {
          addRule(10, "(sin x)' = cos x", 'ប្រើរូបមន្ត (sin x)′ = cos x', 'Apply (sin x)′ = cos x');
        } else {
          addRule(28, "(sin u)' = u'·cos u", 'ប្រើរូបមន្ត (sin u)′ = u′·cos u', 'Apply chain rule (sin u)′ = u′·cos u');
        }
        return { kind: 'binary', op: '*', left: du, right: { kind: 'func', name: 'cos', arg: u } };

      case 'cos':
        if (simpleX) {
          addRule(11, "(cos x)' = −sin x", 'ប្រើរូបមន្ត (cos x)′ = −sin x', 'Apply (cos x)′ = −sin x');
        } else {
          addRule(29, "(cos u)' = −u'·sin u", 'ប្រើរូបមន្ត (cos u)′ = −u′·sin u', 'Apply chain rule (cos u)′ = −u′·sin u');
        }
        return {
          kind: 'unary',
          op: '-',
          arg: { kind: 'binary', op: '*', left: du, right: { kind: 'func', name: 'sin', arg: u } },
        };

      case 'tan':
        if (simpleX) {
          addRule(12, "(tan x)' = 1 / cos²x", 'ប្រើរូបមន្ត (tan x)′ = 1 + tan²x = 1/cos²x', 'Apply (tan x)′ = 1/cos²x');
        } else {
          addRule(30, "(tan u)' = u' / cos²u", 'ប្រើរូបមន្ត (tan u)′ = u′/cos²u', 'Apply chain rule (tan u)′ = u′/cos²u');
        }
        return {
          kind: 'binary',
          op: '/',
          left: du,
          right: { kind: 'binary', op: '^', left: { kind: 'func', name: 'cos', arg: u }, right: { kind: 'num', value: 2 } },
        };

      case 'cot':
        if (simpleX) {
          addRule(13, "(cot x)' = −1 / sin²x", 'ប្រើរូបមន្ត (cot x)′ = −(1 + cot²x) = −1/sin²x', 'Apply (cot x)′ = −1/sin²x');
        } else {
          addRule(31, "(cot u)' = −u' / sin²u", 'ប្រើរូបមន្ត (cot u)′ = −u′/sin²u', 'Apply chain rule (cot u)′ = −u′/sin²u');
        }
        return {
          kind: 'binary',
          op: '/',
          left: { kind: 'unary', op: '-', arg: du },
          right: { kind: 'binary', op: '^', left: { kind: 'func', name: 'sin', arg: u }, right: { kind: 'num', value: 2 } },
        };

      case 'sec':
        addRule(33, "(sec u)' = u'·sec u·tan u", 'ប្រើរូបមន្ត (sec u)′ = u′·sec(u)·tan(u)', 'Apply (sec u)′ = u′·sec(u)·tan(u)');
        return {
          kind: 'binary',
          op: '*',
          left: du,
          right: {
            kind: 'binary',
            op: '*',
            left: { kind: 'func', name: 'sec', arg: u },
            right: { kind: 'func', name: 'tan', arg: u },
          },
        };

      case 'csc':
        addRule(34, "(csc u)' = −u'·csc u·cot u", 'ប្រើរូបមន្ត (csc u)′ = −u′·csc(u)·cot(u)', 'Apply (csc u)′ = −u′·csc(u)·cot(u)');
        return {
          kind: 'unary',
          op: '-',
          arg: {
            kind: 'binary',
            op: '*',
            left: du,
            right: {
              kind: 'binary',
              op: '*',
              left: { kind: 'func', name: 'csc', arg: u },
              right: { kind: 'func', name: 'cot', arg: u },
            },
          },
        };

      case 'arcsin':
        addRule(35, "(arcsin u)' = u' / √(1 − u²)", 'ប្រើរូបមន្តត្រីកោណមាត្រច្រាស (arcsin u)′ = u′ / √(1 − u²)', 'Apply inverse trig rule (arcsin u)′ = u′ / √(1 − u²)');
        return {
          kind: 'binary',
          op: '/',
          left: du,
          right: { kind: 'func', name: 'sqrt', arg: { kind: 'binary', op: '-', left: { kind: 'num', value: 1 }, right: uSq } },
        };

      case 'arccos':
        addRule(36, "(arccos u)' = −u' / √(1 − u²)", 'ប្រើរូបមន្តត្រីកោណមាត្រច្រាស (arccos u)′ = −u′ / √(1 − u²)', 'Apply inverse trig rule (arccos u)′ = −u′ / √(1 − u²)');
        return {
          kind: 'binary',
          op: '/',
          left: { kind: 'unary', op: '-', arg: du },
          right: { kind: 'func', name: 'sqrt', arg: { kind: 'binary', op: '-', left: { kind: 'num', value: 1 }, right: uSq } },
        };

      case 'arctan':
        addRule(37, "(arctan u)' = u' / (1 + u²)", 'ប្រើរូបមន្តត្រីកោណមាត្រច្រាស (arctan u)′ = u′ / (1 + u²)', 'Apply inverse trig rule (arctan u)′ = u′ / (1 + u²)');
        return {
          kind: 'binary',
          op: '/',
          left: du,
          right: { kind: 'binary', op: '+', left: { kind: 'num', value: 1 }, right: uSq },
        };

      case 'arccot':
        addRule(38, "(arccot u)' = −u' / (1 + u²)", 'ប្រើរូបមន្តត្រីកោណមាត្រច្រាស (arccot u)′ = −u′ / (1 + u²)', 'Apply inverse trig rule (arccot u)′ = −u′ / (1 + u²)');
        return {
          kind: 'binary',
          op: '/',
          left: { kind: 'unary', op: '-', arg: du },
          right: { kind: 'binary', op: '+', left: { kind: 'num', value: 1 }, right: uSq },
        };

      case 'sinh':
        addRule(39, "(sinh u)' = u'·cosh u", 'ប្រើរូបមន្តអ៊ីពែបូលីក (sinh u)′ = u′·cosh(u)', 'Apply hyperbolic rule (sinh u)′ = u′·cosh(u)');
        return { kind: 'binary', op: '*', left: du, right: { kind: 'func', name: 'cosh', arg: u } };

      case 'cosh':
        addRule(40, "(cosh u)' = u'·sinh u", 'ប្រើរូបមន្តអ៊ីពែបូលីក (cosh u)′ = u′·sinh(u)', 'Apply hyperbolic rule (cosh u)′ = u′·sinh(u)');
        return { kind: 'binary', op: '*', left: du, right: { kind: 'func', name: 'sinh', arg: u } };

      case 'tanh':
        addRule(41, "(tanh u)' = u' / cosh²u", 'ប្រើរូបមន្តអ៊ីពែបូលីក (tanh u)′ = u′ / cosh²(u)', 'Apply hyperbolic rule (tanh u)′ = u′ / cosh²(u)');
        return {
          kind: 'binary',
          op: '/',
          left: du,
          right: { kind: 'binary', op: '^', left: { kind: 'func', name: 'cosh', arg: u }, right: { kind: 'num', value: 2 } },
        };

      case 'coth':
        addRule(42, "(coth u)' = −u' / sinh²u", 'ប្រើរូបមន្តអ៊ីពែបូលីក (coth u)′ = −u′ / sinh²(u)', 'Apply hyperbolic rule (coth u)′ = −u′ / sinh²(u)');
        return {
          kind: 'binary',
          op: '/',
          left: { kind: 'unary', op: '-', arg: du },
          right: { kind: 'binary', op: '^', left: { kind: 'func', name: 'sinh', arg: u }, right: { kind: 'num', value: 2 } },
        };
    }
  }

  // Binary operations
  if (node.kind === 'binary') {
    const { op, left, right } = node;

    // Rule 3 check: ax + b
    if ((op === '+' || op === '-') && isLinearTerm(left) && isConstant(right)) {
      addRule(3, "(ax + b)' = a", 'ប្រើរូបមន្ត (ax + b)′ = a', 'Apply linear rule (ax + b)′ = a');
      return diffNode(left, () => {});
    }

    // Rule 15 & 16: u + v and u - v
    if (op === '+') {
      addRule(15, "(u + v)' = u' + v'", 'ប្រើរូបមន្តដេរីវេផលបូក (u + v)′ = u′ + v′', 'Apply sum rule (u + v)′ = u′ + v′');
      return { kind: 'binary', op: '+', left: diffNode(left, addRule), right: diffNode(right, addRule) };
    }
    if (op === '-') {
      addRule(16, "(u − v)' = u' − v'", 'ប្រើរូបមន្តដេរីវេផលដក (u − v)′ = u′ − v′', 'Apply difference rule (u − v)′ = u′ − v′');
      return { kind: 'binary', op: '-', left: diffNode(left, addRule), right: diffNode(right, addRule) };
    }

    // Multiplication: Rules 14 (k*u), 17 (u*v), 18 (u*v*w)
    if (op === '*') {
      if (isConstant(left)) {
        addRule(14, "(k·u)' = k·u'", 'ប្រើរូបមន្ត (k·u)′ = k·u′', 'Apply constant multiple rule (k·u)′ = k·u′');
        return { kind: 'binary', op: '*', left, right: diffNode(right, addRule) };
      }
      if (isConstant(right)) {
        addRule(14, "(k·u)' = k·u'", 'ប្រើរូបមន្ត (k·u)′ = k·u′', 'Apply constant multiple rule (k·u)′ = k·u′');
        return { kind: 'binary', op: '*', left: right, right: diffNode(left, addRule) };
      }

      const factors = flattenProduct(node);
      if (factors.length === 3 && factors.every((f) => !isConstant(f))) {
        addRule(
          18,
          "(u·v·w)' = u'vw + v'uw + w'uv",
          'ប្រើរូបមន្តដេរីវេផលគុណបីកត្តា (uvw)′ = u′vw + v′uw + w′uv',
          'Apply triple product rule (uvw)′ = u′vw + v′uw + w′uv',
        );
        const [u, v, w] = factors;
        const du = diffNode(u, addRule);
        const dv = diffNode(v, addRule);
        const dw = diffNode(w, addRule);
        return {
          kind: 'binary',
          op: '+',
          left: {
            kind: 'binary',
            op: '+',
            left: { kind: 'binary', op: '*', left: { kind: 'binary', op: '*', left: du, right: v }, right: w },
            right: { kind: 'binary', op: '*', left: { kind: 'binary', op: '*', left: dv, right: u }, right: w },
          },
          right: { kind: 'binary', op: '*', left: { kind: 'binary', op: '*', left: dw, right: u }, right: v },
        };
      }

      addRule(17, "(u·v)' = u'v + v'u", 'ប្រើរូបមន្តដេរីវេផលគុណ (u·v)′ = u′v + v′u', 'Apply product rule (u·v)′ = u′v + v′u');
      return {
        kind: 'binary',
        op: '+',
        left: { kind: 'binary', op: '*', left: diffNode(left, addRule), right },
        right: { kind: 'binary', op: '*', left: diffNode(right, addRule), right: left },
      };
    }

    // Division: Rules 5, 6, 19, 20, 21, 23, 24
    if (op === '/') {
      if (isConstant(right)) {
        addRule(21, "(u / c)' = u' / c", 'ប្រើរូបមន្ត (u/c)′ = u′/c', 'Apply constant divisor rule (u/c)′ = u′/c');
        return { kind: 'binary', op: '/', left: diffNode(left, addRule), right };
      }

      if (left.kind === 'num' && left.value === 1) {
        if (isVarX(right)) {
          addRule(6, "(1 / x)' = −1 / x²", 'ប្រើរូបមន្ត (1/x)′ = −1/x²', 'Apply (1/x)′ = −1/x²');
          return {
            kind: 'binary',
            op: '/',
            left: { kind: 'num', value: -1 },
            right: { kind: 'binary', op: '^', left: right, right: { kind: 'num', value: 2 } },
          };
        }
        if (right.kind === 'binary' && right.op === '^' && isConstant(right.right)) {
          const base = right.left;
          const n = right.right;
          const nPlus1 = simplifyNode({ kind: 'binary', op: '+', left: n, right: { kind: 'num', value: 1 } });
          if (isVarX(base)) {
            addRule(5, "(1 / xⁿ)' = −n / xⁿ⁺¹", 'ប្រើរូបមន្ត (1/xⁿ)′ = −n / xⁿ⁺¹', 'Apply (1/xⁿ)′ = −n / xⁿ⁺¹');
            return {
              kind: 'binary',
              op: '/',
              left: { kind: 'unary', op: '-', arg: n },
              right: { kind: 'binary', op: '^', left: base, right: nPlus1 },
            };
          }
          addRule(23, "(1 / uⁿ)' = −n·u' / uⁿ⁺¹", 'ប្រើរូបមន្ត (1/uⁿ)′ = −n·u′ / uⁿ⁺¹', 'Apply (1/uⁿ)′ = −n·u′ / uⁿ⁺¹');
          return {
            kind: 'binary',
            op: '/',
            left: { kind: 'unary', op: '-', arg: { kind: 'binary', op: '*', left: n, right: diffNode(base, addRule) } },
            right: { kind: 'binary', op: '^', left: base, right: nPlus1 },
          };
        }
        addRule(24, "(1 / u)' = −u' / u²", 'ប្រើរូបមន្ត (1/u)′ = −u′/u²', 'Apply (1/u)′ = −u′/u²');
        return {
          kind: 'binary',
          op: '/',
          left: { kind: 'unary', op: '-', arg: diffNode(right, addRule) },
          right: { kind: 'binary', op: '^', left: right, right: { kind: 'num', value: 2 } },
        };
      }

      if (isConstant(left)) {
        addRule(20, "(c / v)' = −c·v' / v²", 'ប្រើរូបមន្ត (c/v)′ = −c·v′/v²', 'Apply (c/v)′ = −c·v′/v²');
        return {
          kind: 'binary',
          op: '/',
          left: { kind: 'unary', op: '-', arg: { kind: 'binary', op: '*', left, right: diffNode(right, addRule) } },
          right: { kind: 'binary', op: '^', left: right, right: { kind: 'num', value: 2 } },
        };
      }

      addRule(19, "(u / v)' = (u'v − v'u) / v²", 'ប្រើរូបមន្តដេរីវេផលចែក (u/v)′ = (u′v − v′u)/v²', 'Apply quotient rule (u/v)′ = (u′v − v′u)/v²');
      return {
        kind: 'binary',
        op: '/',
        left: {
          kind: 'binary',
          op: '-',
          left: { kind: 'binary', op: '*', left: diffNode(left, addRule), right },
          right: { kind: 'binary', op: '*', left: diffNode(right, addRule), right: left },
        },
        right: { kind: 'binary', op: '^', left: right, right: { kind: 'num', value: 2 } },
      };
    }

    // Power / Exponential: Rules 4, 8, 22, 26 + a^u + x^x / u^v logarithmic differentiation
    if (op === '^') {
      if (left.kind === 'const' && left.name === 'e') {
        if (isVarX(right)) {
          addRule(8, "(eˣ)' = eˣ", 'ប្រើរូបមន្ត (eˣ)′ = eˣ', 'Apply (eˣ)′ = eˣ');
          return node;
        }
        addRule(26, "(eᵘ)' = u'·eᵘ", 'ប្រើរូបមន្ត (eᵘ)′ = u′·eᵘ', 'Apply chain rule (eᵘ)′ = u′·eᵘ');
        return { kind: 'binary', op: '*', left: diffNode(right, addRule), right: node };
      }

      if (isConstant(left)) {
        addRule(26, "(aᵘ)' = u'·aᵘ·ln(a)", 'ប្រើរូបមន្តដេរីវេអិចស្ប៉ូណង់ស្យែល (aᵘ)′ = u′·aᵘ·ln(a)', 'Apply exponential derivative (aᵘ)′ = u′·aᵘ·ln(a)');
        return {
          kind: 'binary',
          op: '*',
          left: { kind: 'binary', op: '*', left: diffNode(right, addRule), right: node },
          right: { kind: 'func', name: 'ln', arg: left },
        };
      }

      if (isConstant(right)) {
        const expMinus1 = simplifyNode({ kind: 'binary', op: '-', left: right, right: { kind: 'num', value: 1 } });
        if (isVarX(left)) {
          addRule(4, "(xⁿ)' = n·xⁿ⁻¹", 'ប្រើរូបមន្ត (xⁿ)′ = n·xⁿ⁻¹', 'Apply power rule (xⁿ)′ = n·xⁿ⁻¹');
          return {
            kind: 'binary',
            op: '*',
            left: right,
            right: { kind: 'binary', op: '^', left, right: expMinus1 },
          };
        }
        addRule(22, "(uⁿ)' = n·u'·uⁿ⁻¹", 'ប្រើរូបមន្ត (uⁿ)′ = n·u′·uⁿ⁻¹', 'Apply chain power rule (uⁿ)′ = n·u′·uⁿ⁻¹');
        return {
          kind: 'binary',
          op: '*',
          left: { kind: 'binary', op: '*', left: right, right: diffNode(left, addRule) },
          right: { kind: 'binary', op: '^', left, right: expMinus1 },
        };
      }

      // PDF p. 51 special rule: (x^x)' = x^x(1 + ln x) and general (u^v)' = u^v(v'ln u + v·u'/u)
      if (isVarX(left) && isVarX(right)) {
        addRule(43, "(xˣ)' = xˣ·(1 + ln x)", 'ប្រើរូបមន្តដេរីវេលោការីត (xˣ)′ = xˣ(1 + ln x)', 'Apply logarithmic differentiation (xˣ)′ = xˣ(1 + ln x)');
        return {
          kind: 'binary',
          op: '*',
          left: node,
          right: { kind: 'binary', op: '+', left: { kind: 'num', value: 1 }, right: { kind: 'func', name: 'ln', arg: left } },
        };
      }

      addRule(43, "(uᵛ)' = uᵛ·(v'·ln u + v·u'/u)", 'ប្រើរូបមន្តដេរីវេលោការីត (uᵛ)′ = uᵛ(v′ln u + v·u′/u)', 'Apply logarithmic differentiation (uᵛ)′ = uᵛ(v′ln u + v·u′/u)');
      const du = diffNode(left, addRule);
      const dv = diffNode(right, addRule);
      return {
        kind: 'binary',
        op: '*',
        left: node,
        right: {
          kind: 'binary',
          op: '+',
          left: { kind: 'binary', op: '*', left: dv, right: { kind: 'func', name: 'ln', arg: left } },
          right: { kind: 'binary', op: '/', left: { kind: 'binary', op: '*', left: right, right: du }, right: left },
        },
      };
    }
  }

  return { kind: 'num', value: 0 };
}

function isLinearTerm(node: ExprNode): boolean {
  if (isVarX(node)) return true;
  if (node.kind === 'binary' && node.op === '*') {
    return (isConstant(node.left) && isVarX(node.right)) || (isVarX(node.left) && isConstant(node.right));
  }
  return false;
}

export function simplifyNode(node: ExprNode): ExprNode {
  if (node.kind === 'unary') {
    const arg = simplifyNode(node.arg);
    if (arg.kind === 'num') return { kind: 'num', value: -arg.value === 0 ? 0 : -arg.value };
    if (arg.kind === 'unary') return arg.arg;
    return { kind: 'unary', op: '-', arg };
  }

  if (node.kind === 'func') {
    return { kind: 'func', name: node.name, arg: simplifyNode(node.arg) };
  }

  if (node.kind === 'binary') {
    const l = simplifyNode(node.left);
    const r = simplifyNode(node.right);

    if (l.kind === 'num' && r.kind === 'num') {
      if (node.op === '+') return { kind: 'num', value: l.value + r.value };
      if (node.op === '-') return { kind: 'num', value: l.value - r.value };
      if (node.op === '*') return { kind: 'num', value: l.value * r.value };
      if (node.op === '^') return { kind: 'num', value: Math.pow(l.value, r.value) };
      if (node.op === '/' && r.value !== 0 && Number.isInteger(l.value / r.value)) {
        return { kind: 'num', value: l.value / r.value };
      }
    }

    if (node.op === '+') {
      if (l.kind === 'num' && l.value === 0) return r;
      if (r.kind === 'num' && r.value === 0) return l;
      if (r.kind === 'num' && r.value < 0) return { kind: 'binary', op: '-', left: l, right: { kind: 'num', value: -r.value } };
      if (r.kind === 'unary') return { kind: 'binary', op: '-', left: l, right: r.arg };
      return { kind: 'binary', op: '+', left: l, right: r };
    }

    if (node.op === '-') {
      if (r.kind === 'num' && r.value === 0) return l;
      if (l.kind === 'num' && l.value === 0) return simplifyNode({ kind: 'unary', op: '-', arg: r });
      if (r.kind === 'num' && r.value < 0) return { kind: 'binary', op: '+', left: l, right: { kind: 'num', value: -r.value } };
      if (r.kind === 'unary') return { kind: 'binary', op: '+', left: l, right: r.arg };
      return { kind: 'binary', op: '-', left: l, right: r };
    }

    if (node.op === '*') {
      if ((l.kind === 'num' && l.value === 0) || (r.kind === 'num' && r.value === 0)) {
        return { kind: 'num', value: 0 };
      }
      if (l.kind === 'num' && l.value === 1) return r;
      if (r.kind === 'num' && r.value === 1) return l;
      if (l.kind === 'num' && l.value === -1) return simplifyNode({ kind: 'unary', op: '-', arg: r });
      if (r.kind === 'num' && r.value === -1) return simplifyNode({ kind: 'unary', op: '-', arg: l });
      if (l.kind === 'num' && r.kind === 'binary' && r.op === '*' && r.left.kind === 'num') {
        return simplifyNode({ kind: 'binary', op: '*', left: { kind: 'num', value: l.value * r.left.value }, right: r.right });
      }
      if (r.kind === 'num' && l.kind === 'binary' && l.op === '*' && l.left.kind === 'num') {
        return simplifyNode({ kind: 'binary', op: '*', left: { kind: 'num', value: r.value * l.left.value }, right: l.right });
      }
      if (r.kind === 'num' && l.kind !== 'num') {
        return { kind: 'binary', op: '*', left: r, right: l };
      }
      if (l.kind === 'unary' && r.kind === 'unary') {
        return simplifyNode({ kind: 'binary', op: '*', left: l.arg, right: r.arg });
      }
      if (l.kind === 'unary') {
        return simplifyNode({ kind: 'unary', op: '-', arg: { kind: 'binary', op: '*', left: l.arg, right: r } });
      }
      if (r.kind === 'unary') {
        return simplifyNode({ kind: 'unary', op: '-', arg: { kind: 'binary', op: '*', left: l, right: r.arg } });
      }
      return { kind: 'binary', op: '*', left: l, right: r };
    }

    if (node.op === '/') {
      if (l.kind === 'num' && l.value === 0) return { kind: 'num', value: 0 };
      if (r.kind === 'num' && r.value === 1) return l;
      return { kind: 'binary', op: '/', left: l, right: r };
    }

    if (node.op === '^') {
      if (r.kind === 'num' && r.value === 0) return { kind: 'num', value: 1 };
      if (r.kind === 'num' && r.value === 1) return l;
      return { kind: 'binary', op: '^', left: l, right: r };
    }
  }

  return node;
}

export function formatNode(node: ExprNode, parentPrec = 0): string {
  const fmtNum = (n: number) => {
    const r = Math.round(n * 10000) / 10000;
    return r < 0 ? `−${Math.abs(r)}` : String(r);
  };

  switch (node.kind) {
    case 'num':
      return fmtNum(node.value);
    case 'const':
      return node.name === 'pi' ? 'π' : 'e';
    case 'var':
      return 'x';
    case 'unary': {
      const inner = formatNode(node.arg, 2);
      return node.arg.kind === 'binary' && (node.arg.op === '+' || node.arg.op === '-')
        ? `−(${inner})`
        : `−${inner}`;
    }
    case 'func': {
      const inner = formatNode(node.arg, 0);
      if (node.name === 'sqrt') {
        return node.arg.kind === 'var' || node.arg.kind === 'num' ? `√${inner}` : `√(${inner})`;
      }
      return `${node.name}(${inner})`;
    }
    case 'binary': {
      const prec = node.op === '+' || node.op === '-' ? 1 : node.op === '*' || node.op === '/' ? 2 : 4;
      let str: string;

      if (node.op === '+') {
        str = `${formatNode(node.left, 1)} + ${formatNode(node.right, 1)}`;
      } else if (node.op === '-') {
        const rightStr = formatNode(node.right, 2);
        str = `${formatNode(node.left, 1)} − ${rightStr}`;
      } else if (node.op === '*') {
        const lStr = formatNode(node.left, 2);
        const rStr = formatNode(node.right, 2);
        const tight =
          node.left.kind === 'num' &&
          (node.right.kind === 'var' ||
            (node.right.kind === 'binary' && node.right.op === '^' && node.right.left.kind === 'var'));
        str = tight ? `${lStr}${rStr}` : `${lStr}·${rStr}`;
      } else if (node.op === '/') {
        const lStr = formatNode(node.left, 2);
        const rStr = formatNode(node.right, 3);
        str = `${lStr} / ${rStr}`;
      } else {
        if (
          node.left.kind === 'func' &&
          (node.left.name === 'sin' ||
            node.left.name === 'cos' ||
            node.left.name === 'tan' ||
            node.left.name === 'cot' ||
            node.left.name === 'sinh' ||
            node.left.name === 'cosh') &&
          node.right.kind === 'num' &&
          node.right.value === 2
        ) {
          str = `${node.left.name}²(${formatNode(node.left.arg, 0)})`;
        } else if (node.right.kind === 'num' && node.right.value === 2 && (node.left.kind === 'var' || node.left.kind === 'const')) {
          str = `${formatNode(node.left, 4)}²`;
        } else if (node.right.kind === 'num' && node.right.value === 3 && (node.left.kind === 'var' || node.left.kind === 'const')) {
          str = `${formatNode(node.left, 4)}³`;
        } else {
          const lStr = formatNode(node.left, 4);
          const rStr =
            node.right.kind === 'num' || node.right.kind === 'var'
              ? formatNode(node.right, 4)
              : `(${formatNode(node.right, 0)})`;
          str = `${lStr}^${rStr}`;
        }
      }

      return prec < parentPrec ? `(${str})` : str;
    }
  }
}

function tokenize(expr: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let s = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) s += expr[i++];
      out.push({ type: 'NUM', value: s });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let s = '';
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) s += expr[i++];
      out.push({ type: 'ID', value: s });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      out.push({ type: 'OP', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      out.push({ type: 'LP', value: ch });
      i++;
      continue;
    }
    if (ch === ')') {
      out.push({ type: 'RP', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unsupported symbol "${ch}".`);
  }
  out.push({ type: 'EOF', value: '' });
  return out;
}

import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { SolutionViewerComponent } from '../components/solution-viewer/solution-viewer.component';
import { I18nService } from '../services/i18n.service';
import { MathHistoryService } from '../services/math-history.service';

export type FormulaSectionId =
  | 'limits'
  | 'derivatives'
  | 'integrals'
  | 'diffEq'
  | 'functions'
  | 'conics'
  | 'space3d'
  | 'probability';

export interface FormulaCard {
  no: string;
  formula: string;
  noteKm?: string;
  noteEn?: string;
  tryExpr?: string;
  aiPrompt?: string;
}

export interface FormulaTab {
  id: FormulaSectionId;
  labelKm: string;
  labelEn: string;
}

export interface YpTableRow {
  px: string;
  case1: string;
  case2: string;
  case3: string;
}

@Component({
  selector: 'app-formulas-page',
  imports: [CommonModule, SolutionViewerComponent],
  templateUrl: './formulas-page.component.html',
})
export class FormulasPageComponent {
  readonly i18n = inject(I18nService);
  readonly history = inject(MathHistoryService);

  readonly section = signal<FormulaSectionId>('limits');
  readonly activeFormulaKey = signal<string | null>(null);

  readonly tabs: FormulaTab[] = [
    { id: 'limits', labelKm: 'លីមីត', labelEn: 'Limits' },
    { id: 'derivatives', labelKm: 'ដេរីវេ', labelEn: 'Derivatives' },
    { id: 'integrals', labelKm: 'អាំងតេក្រាល', labelEn: 'Integrals' },
    { id: 'diffEq', labelKm: 'ឌីផេរ៉ង់ស្យែល', labelEn: 'Diff. Eq' },
    { id: 'functions', labelKm: 'សិក្សាអនុគមន៍', labelEn: 'Functions' },
    { id: 'conics', labelKm: 'កោនិក', labelEn: 'Conics' },
    { id: 'space3d', labelKm: 'ធរណីមាត្រលំហ', labelEn: '3D Geometry' },
    { id: 'probability', labelKm: 'ប្រូបាប', labelEn: 'Probability' },
  ];

  // =========================================================================
  // 1. LIMITS (PDF pp. 44–48 + 24 Standard Rules)
  // =========================================================================
  readonly expLimits: FormulaCard[] = [
    { no: '1', formula: 'lim(x→−∞) eˣ = 0', tryExpr: 'lim(x->-inf)(e^x)' },
    { no: '2', formula: 'lim(x→+∞) eˣ = +∞', tryExpr: 'lim(x->+inf)(e^x)' },
    { no: '3', formula: 'lim(x→+∞) x / eˣ = 0', tryExpr: 'lim(x->+inf)(x/e^x)' },
    { no: '4', formula: 'lim(x→+∞) xⁿ / eˣ = 0  (n > 0)', tryExpr: 'lim(x->+inf)(x^3/e^x)' },
    { no: '5', formula: 'lim(x→+∞) eˣ / x = +∞', tryExpr: 'lim(x->+inf)(e^x/x)' },
    { no: '6', formula: 'lim(x→+∞) eˣ / xⁿ = +∞  (n > 0)', tryExpr: 'lim(x->+inf)(e^x/x^2)' },
    { no: '7', formula: 'lim(x→0) (eˣ − 1) / x = 1', tryExpr: 'lim(x->0)((e^x - 1)/x)' },
    { no: '8', formula: 'lim(x→0) (e^(ax) − 1) / (ax) = 1', tryExpr: 'lim(x->0)((e^(3x) - 1)/(3x))' },
    { no: '9', formula: 'lim(x→0) (1 + x)^(1/x) = e', tryExpr: 'lim(x->0)((1 + x)^(1/x))' },
    { no: '10', formula: 'lim(x→0) (1 + ax)^(1/(ax)) = e', tryExpr: 'lim(x->0)((1 + 2x)^(1/(2x)))' },
    { no: '11', formula: 'lim(x→±∞) (1 + 1/x)ˣ = e', tryExpr: 'lim(x->inf)((1 + 1/x)^x)' },
    { no: '12', formula: 'lim(x→±∞) (1 + 1/(ax))^(ax) = e', tryExpr: 'lim(x->inf)((1 + 1/(3x))^(3x))' },
    { no: '13', formula: 'lim(x→0) (aˣ − 1) / x = ln a', tryExpr: 'lim(x->0)((3^x - 1)/x)' },
    { no: '14', formula: 'lim(x→0) ((1 + x)ⁿ − 1) / x = n', tryExpr: 'lim(x->0)(((1 + x)^5 - 1)/x)' },
  ];

  readonly logLimits: FormulaCard[] = [
    { no: '1', formula: 'lim(x→0⁺) ln x = −∞', tryExpr: 'lim(x->0+)(ln(x))' },
    { no: '2', formula: 'lim(x→+∞) ln x = +∞', tryExpr: 'lim(x->+inf)(ln(x))' },
    { no: '3', formula: 'lim(x→+∞) ln x / x = 0', tryExpr: 'lim(x->+inf)(ln(x)/x)' },
    { no: '4', formula: 'lim(x→+∞) ln x / xⁿ = 0  (n > 0)', tryExpr: 'lim(x->+inf)(ln(x)/x^2)' },
    { no: '5', formula: 'lim(x→+∞) x / ln x = +∞', tryExpr: 'lim(x->+inf)(x/ln(x))' },
    { no: '6', formula: 'lim(x→+∞) xⁿ / ln x = +∞  (n > 0)', tryExpr: 'lim(x->+inf)(x^2/ln(x))' },
    { no: '7', formula: 'lim(x→0⁺) x·ln x = 0', tryExpr: 'lim(x->0+)(x*ln(x))' },
    { no: '8', formula: 'lim(x→0⁺) xⁿ·ln x = 0  (n > 0)', tryExpr: 'lim(x->0+)(x^2*ln(x))' },
    { no: '9', formula: 'lim(x→0) ln(1 + x) / x = 1', tryExpr: 'lim(x->0)(ln(1 + x)/x)' },
    { no: '10', formula: 'lim(x→0⁺) ln x / xⁿ = −∞', tryExpr: 'lim(x->0+)(ln(x)/x^2)' },
    { no: '11', formula: 'lim(x→+∞) xⁿ·ln x = +∞', tryExpr: 'lim(x->+inf)(x^2*ln(x))' },
  ];

  readonly trigLimits: FormulaCard[] = [
    { no: '1', formula: 'lim(x→0) sin x / x = 1', tryExpr: 'lim(x->0)(sin(x)/x)' },
    { no: '2', formula: 'lim(x→0) sin(ax) / (ax) = 1', tryExpr: 'lim(x->0)(sin(3x)/(3x))' },
    { no: '3', formula: 'lim(x→0) (1 − cos x) / x = 0', tryExpr: 'lim(x->0)((1 - cos(x))/x)' },
    { no: '4', formula: 'lim(x→0) (1 − cos(ax)) / (ax) = 0', tryExpr: 'lim(x->0)((1 - cos(2x))/(2x))' },
    { no: '5', formula: 'lim(x→0) tan(ax) / (ax) = 1', tryExpr: 'lim(x->0)(tan(4x)/(4x))' },
    {
      no: '6',
      formula: "L'Hôpital (0/0, ∞/∞): lim f/g = lim f'/g'",
      aiPrompt: "Apply L'Hôpital's rule to compute lim(x->0) (e^x - 1 - x) / x^2",
    },
  ];

  readonly indeterminateForms = ['0 / 0', '∞ / ∞', '0 · ∞', '+∞ − ∞', '1^∞', '∞^0', '0^0'];

  // =========================================================================
  // 2. DERIVATIVES (PDF pp. 49–53)
  // =========================================================================
  readonly derivativeRules: FormulaCard[] = [
    { no: '1', formula: "(k)' = 0  (k: ថេរ)", tryExpr: 'd/dx(7)' },
    { no: '2', formula: "(x)' = 1  (x: អថេរ)", tryExpr: 'd/dx(x)' },
    { no: '3', formula: "(ax + b)' = a", tryExpr: 'd/dx(5x + 3)' },
    { no: '4', formula: "(xⁿ)' = n·xⁿ⁻¹", tryExpr: 'd/dx(x^4)' },
    { no: '5', formula: "(1 / xⁿ)' = −n / xⁿ⁺¹", tryExpr: 'd/dx(1/x^3)' },
    { no: '6', formula: "(1 / x)' = −1 / x²", tryExpr: 'd/dx(1/x)' },
    { no: '7', formula: "(√x)' = 1 / (2√x)", tryExpr: 'd/dx(sqrt(x))' },
    { no: '8', formula: "(eˣ)' = eˣ", tryExpr: 'd/dx(e^x)' },
    { no: '9', formula: "(ln x)' = 1 / x", tryExpr: 'd/dx(ln(x))' },
    { no: '10', formula: "(sin x)' = cos x", tryExpr: 'd/dx(sin(x))' },
    { no: '11', formula: "(cos x)' = −sin x", tryExpr: 'd/dx(cos(x))' },
    { no: '12', formula: "(tan x)' = 1 + tan²x = 1/cos²x", tryExpr: 'd/dx(tan(x))' },
    { no: '13', formula: "(cot x)' = −(1 + cot²x) = −1/sin²x", tryExpr: 'd/dx(cot(x))' },
    { no: '14', formula: "(k·u)' = k·u'", tryExpr: 'd/dx(5*sin(x))' },
    { no: '15', formula: "(u + v)' = u' + v'", tryExpr: 'd/dx(x^2 + sin(x))' },
    { no: '16', formula: "(u − v)' = u' − v'", tryExpr: 'd/dx(e^x - ln(x))' },
    { no: '17', formula: "(u·v)' = u'v + v'u", tryExpr: 'd/dx(x^2 * sin(x))' },
    { no: '18', formula: "(u·v·w)' = u'vw + v'uw + w'uv", tryExpr: 'd/dx(x * sin(x) * e^x)' },
    { no: '19', formula: "(u / v)' = (u'v − v'u) / v²", tryExpr: 'd/dx((2x + 1)/(x - 3))' },
    { no: '20', formula: "(c / v)' = −c·v' / v²", tryExpr: 'd/dx(5/(x^2 + 1))' },
    { no: '21', formula: "(u / c)' = u' / c", tryExpr: 'd/dx((x^3 + 2x)/4)' },
    { no: '22', formula: "(uⁿ)' = n·u'·uⁿ⁻¹", tryExpr: 'd/dx((2x + 1)^3)' },
    { no: '23', formula: "(1 / uⁿ)' = −n·u' / uⁿ⁺¹", tryExpr: 'd/dx(1/(x^2 + 1)^3)' },
    { no: '24', formula: "(1 / u)' = −u' / u²", tryExpr: 'd/dx(1/(3x + 2))' },
    { no: '25', formula: "(√u)' = u' / (2√u)", tryExpr: 'd/dx(sqrt(3x + 2))' },
    { no: '26', formula: "(eᵘ)' = u'·eᵘ  |  (aᵘ)' = u'·aᵘ·ln a", tryExpr: 'd/dx(e^(2x^2 - 1))' },
    { no: '27', formula: "(ln u)' = u' / u", tryExpr: 'd/dx(ln(x^2 + 1))' },
    { no: '28', formula: "(sin u)' = u'·cos u", tryExpr: 'd/dx(sin(3x^2 + 1))' },
    { no: '29', formula: "(cos u)' = −u'·sin u", tryExpr: 'd/dx(cos(2x + 1))' },
    { no: '30', formula: "(tan u)' = u'(1 + tan²u) = u'/cos²u", tryExpr: 'd/dx(tan(2x))' },
    { no: '31', formula: "(cot u)' = −u'(1 + cot²u) = −u'/sin²u", tryExpr: 'd/dx(cot(2x))' },
  ];

  readonly extendedDerivativeRules: FormulaCard[] = [
    { no: '32', formula: "(log₁₀ u)' = u' / (u·ln 10)", tryExpr: 'd/dx(log(2x + 1))' },
    { no: '33', formula: "(sec u)' = u'·sec u·tan u", tryExpr: 'd/dx(sec(2x))' },
    { no: '34', formula: "(csc u)' = −u'·csc u·cot u", tryExpr: 'd/dx(csc(3x))' },
    { no: '35', formula: "(arcsin u)' = u' / √(1 − u²)", tryExpr: 'd/dx(arcsin(2x))' },
    { no: '36', formula: "(arccos u)' = −u' / √(1 − u²)", tryExpr: 'd/dx(arccos(x))' },
    { no: '37', formula: "(arctan u)' = u' / (1 + u²)", tryExpr: 'd/dx(arctan(2x))' },
    { no: '38', formula: "(arccot u)' = −u' / (1 + u²)", tryExpr: 'd/dx(arccot(3x))' },
    { no: '39', formula: "(sinh u)' = u'·cosh u", tryExpr: 'd/dx(sinh(2x))' },
    { no: '40', formula: "(cosh u)' = u'·sinh u", tryExpr: 'd/dx(cosh(3x))' },
    { no: '41', formula: "(tanh u)' = u' / cosh²u", tryExpr: 'd/dx(tanh(x))' },
    { no: '42', formula: "(coth u)' = −u' / sinh²u", tryExpr: 'd/dx(coth(x))' },
    { no: '43', formula: "(xˣ)' = xˣ·(1 + ln x)", tryExpr: 'd/dx(x^x)' },
  ];

  // =========================================================================
  // 3. INTEGRALS (PDF pp. 54–65)
  // =========================================================================
  readonly integralBasicRules: FormulaCard[] = [
    { no: '1', formula: '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C  (n ≠ −1)', tryExpr: 'int(3x^2 - 2x + 1)dx' },
    { no: '2', formula: '∫ (1 / x) dx = ln|x| + C', tryExpr: 'int(1/x)dx' },
    { no: '3', formula: '∫ dx / (ax + b) = (1/a)·ln|ax + b| + C', tryExpr: 'int(1/(2x + 3))dx' },
    { no: '4', formula: '∫ dx / (a² + x²) = (1/a)·arctan(x/a) + C', tryExpr: 'int(1/(4 + x^2))dx' },
    { no: '5', formula: '∫ dx / √(a² − x²) = arcsin(x/a) + C', tryExpr: 'int(1/sqrt(9 - x^2))dx' },
    { no: '6', formula: '∫ e^(ax) dx = (1/a)·e^(ax) + C', tryExpr: 'int(e^(3x))dx' },
    { no: '7', formula: '∫ aˣ dx = aˣ / ln(a) + C', tryExpr: 'int(2^x)dx' },
    { no: '8', formula: '∫ sin(ax) dx = −(1/a)·cos(ax) + C', tryExpr: 'int(sin(2x))dx' },
    { no: '9', formula: '∫ cos(ax) dx = (1/a)·sin(ax) + C', tryExpr: 'int(cos(3x))dx' },
    { no: '10', formula: '∫ dx / cos²x = tan x + C', tryExpr: 'int(1/cos(x)^2)dx' },
    { no: '11', formula: '∫ dx / sin²x = −cot x + C', tryExpr: 'int(1/sin(x)^2)dx' },
    { no: '12', formula: '∫ ln x dx = x·ln x − x + C', tryExpr: 'int(ln(x))dx' },
    { no: '13', formula: '∫ dx / (x·ln x) = ln|ln x| + C', tryExpr: 'int(1/(x*ln(x)))dx' },
    { no: '14', formula: '∫[a,b] f(x) dx = F(b) − F(a)', tryExpr: 'int[0,2](3x^2 - 2x + 1)dx' },
  ];

  readonly integralMethodCards: FormulaCard[] = [
    {
      no: 'M1',
      formula: "∫ f'(x) / f(x) dx = ln|f(x)| + C   |   ∫ [f(x)]ⁿ f'(x) dx = [f(x)]ⁿ⁺¹/(n+1) + C",
      noteKm: 'វិធីប្តូរអថេរ (Substitution): តាង u = g(x) ⇒ du = g′(x)dx',
      noteEn: 'Substitution: Let u = g(x) ⇒ du = g′(x)dx',
      aiPrompt: 'Solve ∫ (2x + 1)/(x^2 + x + 1) dx using substitution u = g(x)',
    },
    {
      no: 'M2',
      formula: '∫ u dv = u·v − ∫ v du',
      noteKm: 'អាំងតេក្រាលដោយផ្នែក៖ P(x)·{sin,cos,e^(ax)} ជ្រើស u = P(x) | P(x)·{ln,arcsin,arctan} ជ្រើស u = ln / inv-trig',
      noteEn: 'Integration by Parts: choose u = P(x) for P(x){sin,cos,e^ax}; u = ln/arctan for P(x)·log/inv-trig',
      aiPrompt: 'Solve ∫ x·e^(2x) dx using Grade 12 integration by parts',
    },
    {
      no: 'M3',
      formula: '∫ dx / (ax² + bx + c)   (4ac − b² > 0 ⇒ arctan | < 0 ⇒ ln | = 0 ⇒ −1/(u))',
      noteKm: 'អាំងតេក្រាលត្រីធាដឺក្រេទី២ (ទំព័រ 60)',
      noteEn: 'Quadratic denominator cases based on 4ac − b² (PDF p. 60)',
      aiPrompt: 'Solve ∫ dx / (x^2 + 4x + 8) using the Grade 12 quadratic integral format',
    },
    {
      no: 'M4',
      formula: 'P(x) / [(x − a)(x − b)] = A/(x − a) + B/(x − b)',
      noteKm: 'បំបែកជាប្រភាគដោយផ្នែក (Partial Fractions — កត្តាដាច់ និងកត្តាឌុប)',
      noteEn: 'Partial Fractions for distinct and repeated linear factors (PDF p. 65)',
      aiPrompt: 'Solve ∫ (3x + 1) / ((x - 1)(x + 2)) dx using partial fractions',
    },
  ];

  // =========================================================================
  // 4. DIFFERENTIAL EQUATIONS (PDF pp. 1, 3, 5, 7)
  // =========================================================================
  readonly diffEqRules: FormulaCard[] = [
    {
      no: '§2',
      formula: 'dy/dx = f(x)  ⇒  y = ∫ f(x) dx + c',
      noteKm: 'បើមាន y(x₀) = y₀ ⇒ c = y₀ − F(x₀)',
      noteEn: 'With initial condition y(x₀) = y₀ ⇒ c = y₀ − F(x₀)',
      tryExpr: 'dy/dx = 3x^2 - 2x + 1',
    },
    {
      no: '§3',
      formula: 'g(y)·(dy/dx) = f(x)  ⇒  ∫ g(y) dy = ∫ f(x) dx  ⇒  G(y) = F(x) + c',
      noteKm: 'សមីការបំបែកអថេរបាន (Separable)',
      noteEn: 'Separable variables differential equation',
      aiPrompt: 'Solve separable differential equation y·(dy/dx) = 2x with y(0) = 3',
    },
    {
      no: '§4/6',
      formula: "y' + ay = 0  ⇒  y = A·e^(−ax)   (A ∈ ℝ)",
      noteKm: 'សមីការលីនេអ៊ែរអូម៉ូសែនលំដាប់ទី១',
      noteEn: '1st-order homogeneous linear ODE',
      tryExpr: "y' + 3y = 0",
    },
    {
      no: '§5',
      formula: "y' + ay = p(x)  ⇒  y = C·e^(−ax) + e^(−ax)∫e^(ax)p(x)dx",
      noteKm: 'វិធី១: y = y_c + y_p | វិធី២: បម្រែបម្រួលថេរ y = A(x)·e^(−ax)',
      noteEn: 'Method 1: y = y_c + y_p | Method 2: Variation of parameters y = A(x)e^(−ax)',
      tryExpr: "y' + 2y = 6",
    },
    {
      no: '§7a',
      formula: "ay'' + by' + cy = 0,  Δ > 0 (λ₁=α, λ₂=β)  ⇒  y = A·e^(αx) + B·e^(βx)",
      noteKm: 'សមីការសម្គាល់ (E): aλ² + bλ + c = 0 មានឫសពិតពីរផ្សេងគ្នា',
      noteEn: 'Characteristic (E): aλ² + bλ + c = 0 has two distinct real roots',
      tryExpr: "y'' - 5y' + 6y = 0",
    },
    {
      no: '§7b',
      formula: "ay'' + by' + cy = 0,  Δ = 0 (λ₁=λ₂=α)  ⇒  y = (Ax + B)·e^(αx)",
      noteKm: 'សមីការសម្គាល់ (E) មានឫសឌុប α',
      noteEn: 'Characteristic (E) has repeated root α',
      tryExpr: "y'' - 4y' + 4y = 0",
    },
    {
      no: '§7c',
      formula: "ay'' + by' + cy = 0,  Δ < 0 (λ = α ± iβ)  ⇒  y = e^(αx)(A·cos βx + B·sin βx)",
      noteKm: 'សមីការសម្គាល់ (E) មានឫសកុំផ្លិចឆ្លាស់គ្នា',
      noteEn: 'Characteristic (E) has complex conjugate roots',
      tryExpr: "y'' - 2y' + 5y = 0",
    },
    {
      no: '§8',
      formula: "ay'' + by' + cy = p(x)  ⇒  y = y_h + y_p",
      noteKm: 'រកចម្លើយពិសេស y_p តាមតារាងមេគុណមិនកំណត់ខាងក្រោម',
      noteEn: 'Find particular solution y_p using the undetermined-coefficients table below',
      tryExpr: "y'' - 5y' + 6y = 12",
    },
  ];

  readonly ypTable: YpTableRow[] = [
    { px: 'k·e^(αx)', case1: 'λ ≠ α  →  A·e^(αx)', case2: 'λ = α (Δ≠0)  →  A·x·e^(αx)', case3: 'λ = α (Δ=0)  →  A·x²·e^(αx)' },
    { px: 'k·cos(βx) ឬ k·sin(βx)', case1: 'λ ≠ ±iβ  →  A·cos βx + B·sin βx', case2: 'λ = ±iβ  →  x(A·cos βx + B·sin βx)', case3: '—' },
    { px: 'k·xᵐ', case1: 'λ ≠ 0  →  P_m(x)', case2: 'λ = 0 (Δ≠0)  →  x·P_m(x)', case3: 'λ = 0 (Δ=0)  →  x²·P_m(x)' },
    { px: 'k·xᵐ·e^(αx)', case1: 'λ ≠ α  →  e^(αx)·P_m(x)', case2: 'λ = α (Δ≠0)  →  x·e^(αx)·P_m(x)', case3: 'λ = α (Δ=0)  →  x²·e^(αx)·P_m(x)' },
    { px: 'k·e^(αx)·cos/sin(βx)', case1: 'λ ≠ α±iβ  →  e^(αx)(A cos βx + B sin βx)', case2: 'λ = α±iβ  →  x·e^(αx)(A cos βx + B sin βx)', case3: '—' },
  ];

  // =========================================================================
  // 5. FUNCTION STUDY (PDF pp. 2, 4, 6 — §31–§35)
  // =========================================================================
  readonly functionStudyRules: FormulaCard[] = [
    {
      no: '§31',
      formula: "y = f'(x₀)(x − x₀) + f(x₀)   (m = f'(x₀))",
      noteKm: 'សមីការបន្ទាត់ប៉ះខ្សែកោង (C) ត្រង់អាប់ស៊ីស x₀',
      noteEn: 'Equation of tangent line to curve (C) at x = x₀',
      tryExpr: 'tangent(x^3 - 3x, 2)',
    },
    {
      no: '§32',
      formula: 'គូ: f(−x) = f(x) (ឆ្លុះ Oy)   |   សេស: f(−x) = −f(x) (ឆ្លុះ O)',
      noteKm: 'ភាពគូ និងភាពសេសនៃអនុគមន៍',
      noteEn: 'Even (y-axis symmetric) & Odd (origin symmetric) parity test',
      tryExpr: 'f(x) = x^3 - 3x',
    },
    {
      no: '§33',
      formula: "f''(x₀) = 0  និង  f''(x) ប្តូរសញ្ញាឆ្លងកាត់ x₀",
      noteKm: 'ចំណុចរបត់ I(x₀, f(x₀)) នៃខ្សែកោង (C)',
      noteEn: 'Inflection point where f\'\'(x) = 0 and changes sign',
      tryExpr: 'f(x) = x^3 - 3x + 2',
    },
    {
      no: '§34a',
      formula: 'ផ្ចិតឆ្លុះ I(a, b) ⇔ f(2a − x) + f(x) = 2b',
      noteKm: 'វិធី២៖ ប្តូរតម្រុយ x = X + a, y = Y + b ⇒ F(X) = y − b ជាអនុគមន៍សេស',
      noteEn: 'Center of symmetry I(a, b) via f(2a − x) + f(x) = 2b or origin shift',
      aiPrompt: 'Prove that I(0, 2) is the center of symmetry of f(x) = x^3 - 3x + 2 using Grade 12 §34',
    },
    {
      no: '§34b',
      formula: 'អ័ក្សឆ្លុះ x = a ⇔ f(2a − x) = f(x)',
      noteKm: 'បញ្ជាក់បន្ទាត់ឈរ x = a ជាអ័ក្សឆ្លុះនៃខ្សែកោង',
      noteEn: 'Vertical axis of symmetry test x = a',
      aiPrompt: 'Verify the axis of symmetry of f(x) = x^2 - 4x + 5 using §34',
    },
  ];

  readonly studyPlanSteps = [
    {
      stage: '១',
      km: 'ដែនកំណត់ (D)៖ កំណត់លក្ខខណ្ឌភាគបែង ≠ 0, ក្នុងឬស ≥ 0, ក្នុង ln > 0',
      en: '1. Domain (D): denominator ≠ 0, radical ≥ 0, logarithm argument > 0',
    },
    {
      stage: '២',
      km: "អថេរភាព៖ គណនា f'(x), សិក្សាសញ្ញា f'(x) & បរមា, គណនាលីមីត និងអាស៊ីមតូត (ឈរ/ដេក/ទ្រេត), សង់តារាងអថេរភាព",
      en: "2. Variation: compute f'(x), sign & extrema, boundary limits & asymptotes (vertical/horizontal/oblique), variation table",
    },
    {
      stage: '៣',
      km: 'សង់ក្រាហ្វ (C)៖ ចំណុចប្រសព្វ (C∩xx\', C∩yy\'), ទីតាំងធៀបអាស៊ីមតូតទ្រេត, ចំណុចរបត់, ផ្ចិតឆ្លុះ/អ័ក្សឆ្លុះ',
      en: '3. Sketch Graph (C): intercepts (x-axis, y-axis), position vs oblique asymptote, inflection point, symmetry',
    },
    {
      stage: '៤',
      km: 'អនុវត្តក្រាហ្វ៖ ពិភាក្សាចំនួនឫសសមីការ f(x) = m, វិសមីការ, និងគណនាផ្ទៃក្រឡាដោយអាំងតេក្រាល',
      en: '4. Graph Applications: root count of f(x) = m, inequalities, and area via definite integral',
    },
  ];

  // =========================================================================
  // 6. CONICS (PDF pp. 8–12)
  // =========================================================================
  readonly conicRules: FormulaCard[] = [
    {
      no: 'P1',
      formula: 'y² = 4px  ⇒  V(0,0), F(p,0), D: x = −p',
      noteKm: 'ប៉ារ៉ាបូលអ័ក្សដេក កំពូល O(0,0)',
      noteEn: 'Horizontal parabola at origin',
      tryExpr: 'y^2 = 12x',
    },
    {
      no: 'P2',
      formula: 'x² = 4py  ⇒  V(0,0), F(0,p), D: y = −p',
      noteKm: 'ប៉ារ៉ាបូលអ័ក្សឈរ កំពូល O(0,0)',
      noteEn: 'Vertical parabola at origin',
      tryExpr: 'x^2 = -8y',
    },
    {
      no: 'P3',
      formula: '(y − k)² = 4p(x − h)  ⇒  V(h,k), F(h+p,k), D: x = h − p',
      noteKm: 'ប៉ារ៉ាបូលអ័ក្សដេក កំពូល V(h,k)',
      noteEn: 'Shifted horizontal parabola',
      tryExpr: '(y - 2)^2 = 8(x + 1)',
    },
    {
      no: 'P4',
      formula: '(x − h)² = 4p(y − k)  ⇒  V(h,k), F(h,k+p), D: y = k − p',
      noteKm: 'ប៉ារ៉ាបូលអ័ក្សឈរ កំពូល V(h,k)',
      noteEn: 'Shifted vertical parabola',
      tryExpr: '(x - 3)^2 = 12(y - 1)',
    },
    {
      no: 'E1',
      formula: '(x−h)²/a² + (y−k)²/b² = 1   (a > b > 0, c² = a² − b², e = c/a)',
      noteKm: 'អេលីបដេក៖ កំពូល (h±a, k), កំណុំ (h±c, k), អ័ក្សធំ 2a, អ័ក្សតូច 2b',
      noteEn: 'Horizontal Ellipse: vertices (h±a, k), foci (h±c, k), e = c/a',
      tryExpr: '(x - 1)^2/25 + (y + 2)^2/9 = 1',
    },
    {
      no: 'E2',
      formula: '(x−h)²/b² + (y−k)²/a² = 1   (a > b > 0, c² = a² − b²)',
      noteKm: 'អេលីបឈរ៖ កំពូល (h, k±a), កំណុំ (h, k±c)',
      noteEn: 'Vertical Ellipse: vertices (h, k±a), foci (h, k±c)',
      tryExpr: 'x^2/9 + y^2/25 = 1',
    },
    {
      no: 'H1',
      formula: '(x−h)²/a² − (y−k)²/b² = 1   (c² = a² + b², y = k ± (b/a)(x−h))',
      noteKm: 'អ៊ីពែបូលដេក៖ កំពូល (h±a, k), កំណុំ (h±c, k), e = c/a',
      noteEn: 'Horizontal Hyperbola with asymptotes y = k ± (b/a)(x−h)',
      tryExpr: 'x^2/16 - y^2/9 = 1',
    },
    {
      no: 'H2',
      formula: '(y−k)²/a² − (x−h)²/b² = 1   (c² = a² + b², y = k ± (a/b)(x−h))',
      noteKm: 'អ៊ីពែបូលឈរ៖ កំពូល (h, k±a), កំណុំ (h, k±c)',
      noteEn: 'Vertical Hyperbola with asymptotes y = k ± (a/b)(x−h)',
      tryExpr: '(y - 1)^2/9 - (x + 2)^2/16 = 1',
    },
  ];

  // =========================================================================
  // 7. 3D SPACE GEOMETRY (PDF pp. 13–27 — §13–§36)
  // =========================================================================
  readonly space3dRules: FormulaCard[] = [
    {
      no: '§13–15',
      formula: 'AB = √((x₂−x₁)² + (y₂−y₁)² + (z₂−z₁)²)   |   I((x₁+x₂)/2, ...)',
      noteKm: 'វ៉ិចទ័រ AB⃗, ចម្ងាយ AB និងចំណុចកណ្តាល I',
      noteEn: 'Displacement vector, 3D distance AB, and midpoint I',
      tryExpr: 'dist((1, 2, 3), (4, 6, 3))',
    },
    {
      no: '§16–20',
      formula: 'u⃗·v⃗ = x₁x₂ + y₁y₂ + z₁z₂   |   cosθ = (u⃗·v⃗)/(|u⃗||v⃗|)   |   u⃗⊥v⃗ ⇔ u⃗·v⃗ = 0',
      noteKm: 'ផលគុណស្កាលែ មុំរវាងវ៉ិចទ័រ និងលក្ខខណ្ឌកែងគ្នា',
      noteEn: 'Dot product, angle between vectors, orthogonality',
      tryExpr: 'dot((2, -1, 3), (1, 4, -2))',
    },
    {
      no: '§21–22',
      formula: 'u⃗ × v⃗ = (y₁z₂−z₁y₂, z₁x₂−x₁z₂, x₁y₂−y₁x₂)   |   S_△ = ½|AB⃗ × AC⃗|',
      noteKm: 'ផលគុណវ៉ិចទ័រ ត្រង់ជួរ (AB⃗×AC⃗=0⃗) និងផ្ទៃត្រីកោណ',
      noteEn: 'Cross product, collinearity test, and triangle area',
      tryExpr: 'cross((1, 2, 3), (4, 5, 6))',
    },
    {
      no: '§23',
      formula: 'ប្លង់កាត់តាម A, B, C:  n⃗ = AB⃗ × AC⃗',
      noteKm: 'រកសមីការប្លង់កាត់តាម ៣ ចំណុច និងផ្ទៃត្រីកោណ ABC',
      noteEn: 'Plane equation through 3 points via cross product',
      tryExpr: 'plane3((1, 0, 0), (0, 2, 0), (0, 0, 3))',
    },
    {
      no: '§24',
      formula: 'a(x − x₀) + b(y − y₀) + c(z − z₀) = 0',
      noteKm: 'សមីការប្លង់កាត់តាម A(x₀,y₀,z₀) និងមានណរម៉ាល់ n⃗(a,b,c)',
      noteEn: 'Point-normal plane equation',
      tryExpr: 'plane((1, 2, 3), (2, -1, 1))',
    },
    {
      no: '§25',
      formula: 'បន្ទាត់: x=x₀+at, y=y₀+bt, z=z₀+ct   |   (x−x₀)/a = (y−y₀)/b = (z−z₀)/c',
      noteKm: 'សមីការប៉ារ៉ាម៉ែត្រ និងឆ្លុះនៃបន្ទាត់ក្នុងលំហ',
      noteEn: 'Parametric and symmetric equations of a 3D line',
      aiPrompt: 'Find parametric and symmetric equations of the 3D line through A(1, -2, 3) with direction vector u(2, 5, -1)',
    },
    {
      no: '§26',
      formula: '(x − a)² + (y − b)² + (z − c)² = r²',
      noteKm: 'សមីការស្វ៊ែរផ្ចិត I(a,b,c) កាំ r',
      noteEn: 'Sphere equation with center I(a,b,c) and radius r',
      tryExpr: 'sphere((1, -2, 3), 5)',
    },
    {
      no: '§28',
      formula: 'V_ABCD = (1/6)|(AB⃗ × AC⃗)·AD⃗|   |   V_ប្រលេពីប៉ែត = |(AB⃗ × AC⃗)·AD⃗|',
      noteKm: 'មាឌតេត្រាអែត ABCD និងប្រលេពីប៉ែត',
      noteEn: 'Tetrahedron & parallelepiped volume',
      tryExpr: 'tetra((0, 0, 0), (2, 0, 0), (0, 3, 0), (0, 0, 4))',
    },
    {
      no: '§29',
      formula: 'd(M, (P)) = |ax₀ + by₀ + cz₀ + d| / √(a² + b² + c²)',
      noteKm: 'ចម្ងាយពីចំណុច M ទៅប្លង់ (P)',
      noteEn: 'Distance from point M to plane (P)',
      tryExpr: 'dplane((1, 2, 3), (2, -1, 2, -5))',
    },
    {
      no: '§30',
      formula: 'D(P, L) = |PQ⃗ × u⃗| / |u⃗|',
      noteKm: 'ចម្ងាយពីចំណុច P ទៅបន្ទាត់ L',
      noteEn: 'Distance from point P to 3D line L',
      aiPrompt: 'Compute the distance from P(1, 2, 3) to line through Q(0, 1, 1) with direction vector u(1, 2, 2) using §30',
    },
    {
      no: '§31',
      formula: 'G((xA+xB+xC)/3, (yA+yB+yC)/3, (zA+zB+zC)/3)',
      noteKm: 'ទីប្រជុំទម្ងន់ត្រីកោណ ABC (GA⃗ + GB⃗ + GC⃗ = 0⃗)',
      noteEn: 'Triangle centroid G',
      tryExpr: 'centroid((1, 2, 3), (4, -1, 0), (1, 5, 6))',
    },
    {
      no: '§34–36',
      formula: 'cosθ = |n⃗₁·n⃗₂|/(|n⃗₁||n⃗₂|)   |   ចែកក្នុង m:n: c⃗ = (mb⃗+na⃗)/(m+n)',
      noteKm: 'មុំរវាងប្លង់ពីរ ប្រសព្វប្លង់ (z=t) និងរូបមន្តចែកអង្កត់តាមផលធៀប m:n',
      noteEn: 'Angle between two planes & internal/external ratio division m:n',
      aiPrompt: 'Find the angle between planes x + 2y - 2z + 1 = 0 and 2x - y + 2z - 3 = 0 using Grade 12 §34',
    },
  ];

  // =========================================================================
  // 8. PROBABILITY (PDF pp. 28–43 — §1–§12)
  // =========================================================================
  readonly probabilityRules: FormulaCard[] = [
    {
      no: '§1–4',
      formula: 'P(A) = n(A)/n(S)   |   P(Ā) = 1 − P(A)   |   P(A∪B) = P(A)+P(B)−P(A∩B)',
      noteKm: 'ប្រូបាបមូលដ្ឋាន ព្រឹត្តិការណ៍ផ្ទុយ និងប្រជុំព្រឹត្តិការណ៍',
      noteEn: 'Classical probability, complement, and union rule',
      tryExpr: 'P(A) = 12 / 52',
    },
    {
      no: '§7',
      formula: 'C(n,r) = n! / [(n−r)!r!]   |   P(n,r) = A(n,r) = n! / (n−r)!',
      noteKm: 'បន្សំ ចម្លាស់ និងហ្វាក់តូរីយ៉ែល',
      noteEn: 'Combinations, Permutations / Arrangements, Factorials',
      tryExpr: 'C(6, 2) / C(10, 2)',
    },
    {
      no: '§8a',
      formula: 'P(B/A) = P(A∩B) / P(A)   |   ឯករាជ្យ: P(A∩B) = P(A)·P(B)',
      noteKm: 'ប្រូបាបមានលក្ខខណ្ឌ និងព្រឹត្តិការណ៍ឯករាជ្យ',
      noteEn: 'Conditional probability & independence',
      tryExpr: 'cond(0.18, 0.45)',
    },
    {
      no: '§8b',
      formula: 'Bayes: P(Aₖ/B) = [P(B/Aₖ)P(Aₖ)] / [Σ P(B/Aᵢ)P(Aᵢ)]',
      noteKm: 'រូបមន្តប្រូបាបសរុប និងទ្រឹស្តីបទបាយែស (Bayes Theorem)',
      noteEn: 'Law of Total Probability & Bayes Theorem',
      aiPrompt: 'A factory has 2 machines: M1 makes 60% of items (2% defective) and M2 makes 40% (5% defective). Given an item is defective, find P(M1|defective) using Bayes Theorem (§8).',
    },
    {
      no: '§9–10',
      formula: 'E(X) = Σ xᵢpᵢ   |   Var(X) = E(X²) − [E(X)]²   |   σ = √Var(X)',
      noteKm: 'E(aX+b) = aE(X)+b  និង  Var(aX+b) = a²Var(X)',
      noteEn: 'Expectation, Variance, Std Dev & linear transforms',
      aiPrompt: 'A discrete random variable X takes values 0, 1, 2 with probabilities 0.2, 0.5, 0.3. Find E(X), Var(X), σ, and E(3X+2) using Grade 12 §9–§10.',
    },
    {
      no: '§11',
      formula: 'X ~ Bin(n,p): P(X=k) = C(n,k)pᵏ(1−p)ⁿ⁻ᵏ  |  E(X)=np, Var(X)=np(1−p)',
      noteKm: 'របាយទ្វេធា (Binomial Distribution)',
      noteEn: 'Binomial probability, mean np, variance np(1−p)',
      tryExpr: 'B(10, 3, 0.4)',
    },
    {
      no: '§12',
      formula: 'N(μ,σ²): Z = (X−μ)/σ  |  68% (μ±σ), 95% (μ±2σ), 99.73% (μ±3σ)',
      noteKm: 'របាយណរម៉ាល់៖ f(μ) = 1/(σ√(2π)) និងអថេរស្តង់ដារ Z',
      noteEn: 'Normal distribution density peak, empirical rule & Z-score',
      tryExpr: 'zscore(85, 70, 10)',
    },
  ];

  tryFormula(key: string, expr: string): void {
    this.activeFormulaKey.set(key);
    this.history.solveAndSave(expr, 'KEYBOARD', null).subscribe();
  }

  tryAiFormula(key: string, prompt: string): void {
    this.activeFormulaKey.set(key);
    this.history.solveWithAiText(prompt, 'KEYBOARD', this.i18n.lang()).subscribe();
  }
}

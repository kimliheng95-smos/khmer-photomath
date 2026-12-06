import { compileGraphExpr } from './graph-expr.util';

describe('compileGraphExpr (សង់ក្រាប plot expressions)', () => {
  it('evaluates the exam function (x^2 + ln(x)) / x^2 and the tangent y = x', () => {
    const f = compileGraphExpr('(x^2 + ln(x)) / x^2');
    expect(f).not.toBeNull();
    expect(f!({ x: 1 })).toBeCloseTo(1, 6);
    expect(f!({ x: 0.5 })).toBeCloseTo((0.25 + Math.log(0.5)) / 0.25, 6);
    expect(compileGraphExpr('x')!({ x: 3 })).toBe(3);
    expect(compileGraphExpr('1')!({ x: 9 })).toBe(1);
  });

  it('supports ellipse parametric form, implicit multiplication, powers and unary minus', () => {
    const fx = compileGraphExpr('4 + 5*cos(t)');
    const fy = compileGraphExpr('3sin(t)');
    expect(fx!({ t: 0 })).toBeCloseTo(9, 6);
    expect(fy!({ t: Math.PI / 2 })).toBeCloseTo(3, 6);
    expect(compileGraphExpr('-x^2')!({ x: 3 })).toBe(-9);
    expect(compileGraphExpr('2x(x+1)')!({ x: 2 })).toBe(12);
    expect(compileGraphExpr('sqrt(9) + pi - pi')!({})).toBeCloseTo(3, 6);
  });

  it('rejects malformed or unsafe input without throwing', () => {
    expect(compileGraphExpr('alert(1); x')).toBeNull();
    expect(compileGraphExpr('(x + ')).toBeNull();
    expect(compileGraphExpr('')).toBeNull();
  });
});


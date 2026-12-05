import { Grade12ScopeError, MathSolverService } from './math-solver.service';

describe('MathSolverService (Grade 12 Only)', () => {
  const solver = new MathSolverService();

  it('1. solves លីមីត (LIMIT) indeterminate 0/0 and infinity limits', () => {
    const res1 = solver.solve('lim(x->2)(x^2 - 4)/(x - 2)');
    expect(res1.topic).toBe('LIMIT');
    expect(res1.result).toBe('4');

    const res2 = solver.solve('lim(x->inf)(3x^2 + 2x - 1)/(x^2 + 5)');
    expect(res2.topic).toBe('LIMIT');
    expect(res2.result).toBe('3');
  });

  it('2. solves ប្រូបាប៊ីលីតេ (PROBABILITY) combinations and binomial', () => {
    const res = solver.solve('C(6, 2) / C(10, 2)');
    expect(res.topic).toBe('PROBABILITY');
    expect(res.result).toContain('1/3');

    const bin = solver.solve('B(5, 2, 0.5)');
    expect(bin.topic).toBe('PROBABILITY');
    expect(bin.result).toContain('0.3125');
  });

  it('3. solves ចំនួនកុំផ្លិច (COMPLEX) equations, arithmetic, and modulus', () => {
    const eq = solver.solve('z^2 - 4z + 5 = 0');
    expect(eq.topic).toBe('COMPLEX');
    expect(eq.result).toBe('z₁ = 2 + i, z₂ = 2 − i');

    const mul = solver.solve('(2 + 3i)(1 - i)');
    expect(mul.topic).toBe('COMPLEX');
    expect(mul.result).toBe('5 + i');

    const mod = solver.solve('|3 + 4i|');
    expect(mod.topic).toBe('COMPLEX');
    expect(mod.result).toContain('|z| = 5');
  });

  it('4. solves អាំងតេក្រាល (INTEGRAL) definite and indefinite', () => {
    const def = solver.solve('int[0,2](3x^2 - 2x + 1)dx');
    expect(def.topic).toBe('INTEGRAL');
    expect(def.result).toBe('6');

    const indef = solver.solve('int(3x^2 - 2x + 1)dx');
    expect(indef.topic).toBe('INTEGRAL');
    expect(indef.result).toBe('x³ − x² + x + C');
  });

  it('5. solves សមីការឌីផេរ៉ង់ស្យែល (DIFFERENTIAL_EQUATION) 1st and 2nd order', () => {
    const first = solver.solve("y' + 2y = 6");
    expect(first.topic).toBe('DIFFERENTIAL_EQUATION');
    expect(first.result).toBe('y = Ce^(-2x) + 3');

    const second = solver.solve("y'' - 5y' + 6y = 0");
    expect(second.topic).toBe('DIFFERENTIAL_EQUATION');
    expect(second.result).toBe('y = C₁e^(3x) + C₂e^(2x)');
  });

  it('6. solves អនុគមន៍ (FUNCTION) study, derivative, and graph', () => {
    const fn = solver.solve('f(x) = x^3 - 3x + 2');
    expect(fn.topic).toBe('FUNCTION');
    expect(fn.result).toContain("f'(x) = 3x² − 3");
    expect(fn.graph).not.toBeNull();
  });

  it('7. solves ធរណីមាត្រ (GEOMETRY) 3D vectors, distance, plane, and conics', () => {
    const dot = solver.solve('dot((2, -1, 3), (1, 4, -2))');
    expect(dot.topic).toBe('GEOMETRY');
    expect(dot.result).toContain('-8');

    const dist = solver.solve('dist((1, 2, 3), (4, 6, 3))');
    expect(dist.topic).toBe('GEOMETRY');
    expect(dist.result).toContain('AB = 5');

    const plane = solver.solve('plane((1, 2, 3), (2, -1, 1))');
    expect(plane.topic).toBe('GEOMETRY');
    expect(plane.result).toBe('2x − y + z − 3 = 0');
  });

  it('rejects non-Grade-12 basic arithmetic and simple linear equations', () => {
    expect(() => solver.solve('2 + 3')).toThrow(Grade12ScopeError);
    expect(() => solver.solve('2x + 6 = 14')).toThrow(Grade12ScopeError);
    expect(() => solver.solve('sqrt(144) + 3^2 * 2')).toThrow(Grade12ScopeError);
  });
});

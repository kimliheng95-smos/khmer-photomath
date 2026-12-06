import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type PhysicsChapter =
  | 'THERMODYNAMICS'
  | 'ELECTRICITY'
  | 'WAVES_OPTICS'
  | 'MECHANICS';

export interface PhysicsField {
  key: string;
  labelKm: string;
  labelEn: string;
  unit: string;
  placeholder: string;
  defaultValue: number;
}

export interface PhysicsFormula {
  id: string;
  chapter: PhysicsChapter;
  titleKm: string;
  titleEn: string;
  equation: string;
  targetSymbol: string;
  targetUnit: string;
  fields: PhysicsField[];
  solve: (inputs: Record<string, number>) => PhysicsSolution;
}

export interface PhysicsStep {
  titleKm: string;
  titleEn: string;
  expression: string;
  explanationKm: string;
  explanationEn: string;
}

export interface PhysicsSolution {
  formulaId: string;
  chapter: PhysicsChapter;
  titleKm: string;
  titleEn: string;
  equation: string;
  finalValue: string;
  unit: string;
  steps: PhysicsStep[];
}

export const PHYSICS_CHAPTERS: {
  id: PhysicsChapter;
  labelKm: string;
  labelEn: string;
}[] = [
  { id: 'THERMODYNAMICS', labelKm: 'ទែម៉ូឌីណាមិច', labelEn: 'Thermodynamics' },
  { id: 'ELECTRICITY', labelKm: 'អគ្គិសនី និងម៉ាញេទិច', labelEn: 'Electricity & Magnetism' },
  { id: 'WAVES_OPTICS', labelKm: 'រលក និងអុបទិក', labelEn: 'Waves & Optics' },
  { id: 'MECHANICS', labelKm: 'មេកានិច និងលំយោល', labelEn: 'Mechanics & Oscillations' },
];

function fmt(n: number): string {
  if (!Number.isFinite(n)) return 'NaN';
  if (Math.abs(n) >= 1e5 || (Math.abs(n) > 0 && Math.abs(n) < 1e-3)) {
    return n.toExponential(3);
  }
  return Number(n.toFixed(4)).toString();
}

export const PHYSICS_FORMULAS: PhysicsFormula[] = [
  {
    id: 'ideal-gas-pressure',
    chapter: 'THERMODYNAMICS',
    titleKm: 'ច្បាប់ឧស្ម័នបរិសុទ្ធ (រកសម្ពាធ P)',
    titleEn: 'Ideal Gas Law (Find Pressure P)',
    equation: 'P = (n · R · T) / V',
    targetSymbol: 'P',
    targetUnit: 'Pa',
    fields: [
      { key: 'n', labelKm: 'ចំនួនម៉ូល (n)', labelEn: 'Moles (n)', unit: 'mol', placeholder: '2', defaultValue: 2 },
      { key: 'T', labelKm: 'សីតុណ្ហភាពដាច់ខាត (T)', labelEn: 'Temperature (T)', unit: 'K', placeholder: '300', defaultValue: 300 },
      { key: 'V', labelKm: 'មាឌ (V)', labelEn: 'Volume (V)', unit: 'm³', placeholder: '0.05', defaultValue: 0.05 },
    ],
    solve: ({ n, T, V }) => {
      const R = 8.314;
      if (V <= 0) {
        throw new Error('Volume V must be greater than 0.');
      }
      const p = (n * R * T) / V;
      return {
        formulaId: 'ideal-gas-pressure',
        chapter: 'THERMODYNAMICS',
        titleKm: 'ច្បាប់ឧស្ម័នបរិសុទ្ធ (រកសម្ពាធ P)',
        titleEn: 'Ideal Gas Law (Find Pressure P)',
        equation: 'PV = nRT  ⇒  P = nRT / V',
        finalValue: `P = ${fmt(p)}`,
        unit: 'Pa',
        steps: [
          {
            titleKm: 'រូបមន្តឧស្ម័នបរិសុទ្ធ',
            titleEn: 'State Ideal Gas Law',
            expression: 'PV = nRT  ⇒  P = (n · R · T) / V',
            explanationKm: 'ប្រើថេរឧស្ម័នសកល R = 8.314 J/(mol·K)',
            explanationEn: 'Using universal gas constant R = 8.314 J/(mol·K)',
          },
          {
            titleKm: 'ជំនួសតម្លៃលេខ',
            titleEn: 'Substitute Values',
            expression: `P = (${fmt(n)} × 8.314 × ${fmt(T)}) / ${fmt(V)}`,
            explanationKm: 'ជំនួស n, R, T និង V ជាខ្នាត SI',
            explanationEn: 'Substitute n, R, T, and V in SI units',
          },
          {
            titleKm: 'គណនាលទ្ធផល',
            titleEn: 'Compute Pressure',
            expression: `P = ${fmt(p)} Pa`,
            explanationKm: 'សម្ពាធគិតជាប៉ាស្កាល់ (Pa)',
            explanationEn: 'Pressure is expressed in Pascals (Pa)',
          },
        ],
      };
    },
  },
  {
    id: 'thermo-first-law',
    chapter: 'THERMODYNAMICS',
    titleKm: 'ច្បាប់ទី១ ទែម៉ូឌីណាមិច (ΔU)',
    titleEn: 'First Law of Thermodynamics (ΔU)',
    equation: 'ΔU = Q - W',
    targetSymbol: 'ΔU',
    targetUnit: 'J',
    fields: [
      { key: 'Q', labelKm: 'បរិមាណកម្តៅ (Q)', labelEn: 'Heat Added (Q)', unit: 'J', placeholder: '1200', defaultValue: 1200 },
      { key: 'W', labelKm: 'កម្មន្ត (W)', labelEn: 'Work Done (W)', unit: 'J', placeholder: '450', defaultValue: 450 },
    ],
    solve: ({ Q, W }) => {
      const dU = Q - W;
      return {
        formulaId: 'thermo-first-law',
        chapter: 'THERMODYNAMICS',
        titleKm: 'ច្បាប់ទី១ ទែម៉ូឌីណាមិច (ΔU)',
        titleEn: 'First Law of Thermodynamics (ΔU)',
        equation: 'ΔU = Q - W',
        finalValue: `ΔU = ${fmt(dU)}`,
        unit: 'J',
        steps: [
          {
            titleKm: 'រូបមន្តច្បាប់ទី១ ទែម៉ូឌីណាមិច',
            titleEn: 'First Law Formula',
            expression: 'ΔU = Q - W',
            explanationKm: 'បម្រែបម្រួលថាមពលក្នុងស្មើនឹងកម្តៅដកកម្មន្ត',
            explanationEn: 'Change in internal energy equals heat minus work done by the system',
          },
          {
            titleKm: 'ជំនួសតម្លៃ និងគណនា',
            titleEn: 'Substitute & Calculate',
            expression: `ΔU = ${fmt(Q)} - ${fmt(W)} = ${fmt(dU)} J`,
            explanationKm: 'លទ្ធផលគិតជាស៊ូល (J)',
            explanationEn: 'Internal energy change in Joules (J)',
          },
        ],
      };
    },
  },
  {
    id: 'ohms-law-power',
    chapter: 'ELECTRICITY',
    titleKm: 'ច្បាប់អូម និងអានុភាពអគ្គិសនី',
    titleEn: "Ohm's Law & Electrical Power",
    equation: 'I = V / R,  P = V · I',
    targetSymbol: 'I',
    targetUnit: 'A',
    fields: [
      { key: 'V', labelKm: 'តង់ស្យុង (V)', labelEn: 'Voltage (V)', unit: 'V', placeholder: '220', defaultValue: 220 },
      { key: 'R', labelKm: 'រេស៊ីស្តង់ (R)', labelEn: 'Resistance (R)', unit: 'Ω', placeholder: '44', defaultValue: 44 },
    ],
    solve: ({ V, R }) => {
      if (R <= 0) {
        throw new Error('Resistance R must be greater than 0.');
      }
      const I = V / R;
      const P = V * I;
      return {
        formulaId: 'ohms-law-power',
        chapter: 'ELECTRICITY',
        titleKm: 'ច្បាប់អូម និងអានុភាពអគ្គិសនី',
        titleEn: "Ohm's Law & Electrical Power",
        equation: 'I = V / R,   P = V · I',
        finalValue: `I = ${fmt(I)} A  |  P = ${fmt(P)} W`,
        unit: '',
        steps: [
          {
            titleKm: 'គណនាចរន្តអគ្គិសនី (ច្បាប់អូម)',
            titleEn: "Calculate Current (Ohm's Law)",
            expression: `I = V / R = ${fmt(V)} / ${fmt(R)} = ${fmt(I)} A`,
            explanationKm: 'អាំងតង់ស៊ីតេចរន្តគិតជាអំពែ (A)',
            explanationEn: 'Electric current in Amperes (A)',
          },
          {
            titleKm: 'គណនាអានុភាពអគ្គិសនី',
            titleEn: 'Calculate Electrical Power',
            expression: `P = V · I = ${fmt(V)} × ${fmt(I)} = ${fmt(P)} W`,
            explanationKm: 'អានុភាពអគ្គិសនីគិតជាវ៉ាត់ (W)',
            explanationEn: 'Electrical power in Watts (W)',
          },
        ],
      };
    },
  },
  {
    id: 'magnetic-force',
    chapter: 'ELECTRICITY',
    titleKm: 'កម្លាំងម៉ាញេទិច (ឡាប្លាស F = BIL sinθ)',
    titleEn: 'Magnetic Force on Conductor (F = BIL sinθ)',
    equation: 'F = B · I · L · sin(θ)',
    targetSymbol: 'F',
    targetUnit: 'N',
    fields: [
      { key: 'B', labelKm: 'ដែនម៉ាញេទិច (B)', labelEn: 'Magnetic Field (B)', unit: 'T', placeholder: '0.5', defaultValue: 0.5 },
      { key: 'I', labelKm: 'ចរន្តអគ្គិសនី (I)', labelEn: 'Current (I)', unit: 'A', placeholder: '4', defaultValue: 4 },
      { key: 'L', labelKm: 'ប្រវែងខ្សែចម្លង (L)', labelEn: 'Length (L)', unit: 'm', placeholder: '0.8', defaultValue: 0.8 },
      { key: 'theta', labelKm: 'មុំ (θ)', labelEn: 'Angle (θ)', unit: '°', placeholder: '90', defaultValue: 90 },
    ],
    solve: ({ B, I, L, theta }) => {
      const rad = (theta * Math.PI) / 180;
      const sinTheta = Math.sin(rad);
      const F = B * I * L * sinTheta;
      return {
        formulaId: 'magnetic-force',
        chapter: 'ELECTRICITY',
        titleKm: 'កម្លាំងម៉ាញេទិច (F = BIL sinθ)',
        titleEn: 'Magnetic Force (F = BIL sinθ)',
        equation: 'F = B · I · L · sin(θ)',
        finalValue: `F = ${fmt(F)}`,
        unit: 'N',
        steps: [
          {
            titleKm: 'រកតម្លៃ sin(θ)',
            titleEn: 'Compute sin(θ)',
            expression: `sin(${fmt(theta)}°) = ${fmt(sinTheta)}`,
            explanationKm: 'បម្លែងមុំពីដឺក្រេទៅរ៉ាដ្យង់សម្រាប់គណនា sin',
            explanationEn: 'Evaluate trigonometric sine for angle θ',
          },
          {
            titleKm: 'គណនាកម្លាំងម៉ាញេទិច F',
            titleEn: 'Compute Magnetic Force F',
            expression: `F = ${fmt(B)} × ${fmt(I)} × ${fmt(L)} × ${fmt(sinTheta)} = ${fmt(F)} N`,
            explanationKm: 'កម្លាំងម៉ាញេទិចគិតជាញូតុន (N)',
            explanationEn: 'Magnetic force in Newtons (N)',
          },
        ],
      };
    },
  },
  {
    id: 'wave-speed',
    chapter: 'WAVES_OPTICS',
    titleKm: 'ល្បឿនរលក (v = λ · f)',
    titleEn: 'Wave Speed (v = λ · f)',
    equation: 'v = λ · f',
    targetSymbol: 'v',
    targetUnit: 'm/s',
    fields: [
      { key: 'lambda', labelKm: 'ជំហានរលក (λ)', labelEn: 'Wavelength (λ)', unit: 'm', placeholder: '0.25', defaultValue: 0.25 },
      { key: 'f', labelKm: 'ប្រេកង់ (f)', labelEn: 'Frequency (f)', unit: 'Hz', placeholder: '60', defaultValue: 60 },
    ],
    solve: ({ lambda, f }) => {
      const v = lambda * f;
      const T = f !== 0 ? 1 / f : 0;
      return {
        formulaId: 'wave-speed',
        chapter: 'WAVES_OPTICS',
        titleKm: 'ល្បឿនរលក (v = λ · f)',
        titleEn: 'Wave Speed (v = λ · f)',
        equation: 'v = λ · f',
        finalValue: `v = ${fmt(v)}`,
        unit: 'm/s',
        steps: [
          {
            titleKm: 'គណនាល្បឿនរលក',
            titleEn: 'Calculate Wave Speed',
            expression: `v = ${fmt(lambda)} × ${fmt(f)} = ${fmt(v)} m/s`,
            explanationKm: 'ល្បឿនដំណាលរលកស្មើនឹងផលគុណជំហានរលក និងប្រេកង់',
            explanationEn: 'Wave speed equals wavelength multiplied by frequency',
          },
          ...(f > 0
            ? [
                {
                  titleKm: 'ខួបនៃរលក (T)',
                  titleEn: 'Wave Period (T)',
                  expression: `T = 1 / f = 1 / ${fmt(f)} = ${fmt(T)} s`,
                  explanationKm: 'ខួបជាច្រាសនៃប្រេកង់',
                  explanationEn: 'Period is the reciprocal of frequency',
                },
              ]
            : []),
        ],
      };
    },
  },
  {
    id: 'thin-lens',
    chapter: 'WAVES_OPTICS',
    titleKm: 'រូបមន្តឡង់ទីស្តើង (រកចម្ងាយរូបភាព dᵢ)',
    titleEn: 'Thin Lens Equation (Find Image Distance dᵢ)',
    equation: '1/f = 1/dₒ + 1/dᵢ',
    targetSymbol: 'dᵢ',
    targetUnit: 'cm',
    fields: [
      { key: 'f', labelKm: 'ចម្ងាយកំណុំ (f)', labelEn: 'Focal Length (f)', unit: 'cm', placeholder: '10', defaultValue: 10 },
      { key: 'do', labelKm: 'ចម្ងាយវត្ថុ (dₒ)', labelEn: 'Object Distance (dₒ)', unit: 'cm', placeholder: '15', defaultValue: 15 },
    ],
    solve: ({ f, do: dObj }) => {
      if (f === 0 || dObj === 0) {
        throw new Error('Focal length f and object distance dₒ must be non-zero.');
      }
      if (f === dObj) {
        throw new Error('When dₒ = f, the image is formed at infinity (dᵢ → ∞).');
      }
      const invDi = 1 / f - 1 / dObj;
      const di = 1 / invDi;
      const magnification = -di / dObj;
      return {
        formulaId: 'thin-lens',
        chapter: 'WAVES_OPTICS',
        titleKm: 'រូបមន្តឡង់ទីស្តើង (រក dᵢ)',
        titleEn: 'Thin Lens Equation (Find dᵢ)',
        equation: '1/dᵢ = 1/f - 1/dₒ',
        finalValue: `dᵢ = ${fmt(di)}`,
        unit: 'cm',
        steps: [
          {
            titleKm: 'ទាញរក 1/dᵢ',
            titleEn: 'Isolate 1/dᵢ',
            expression: `1/dᵢ = 1/${fmt(f)} - 1/${fmt(dObj)} = ${fmt(invDi)}`,
            explanationKm: 'ប្រើរូបមន្ត 1/f = 1/dₒ + 1/dᵢ',
            explanationEn: 'Apply thin lens formula 1/f = 1/dₒ + 1/dᵢ',
          },
          {
            titleKm: 'រកចម្ងាយរូបភាព dᵢ និងពង្រីក k',
            titleEn: 'Find dᵢ and Magnification',
            expression: `dᵢ = ${fmt(di)} cm,   k = -dᵢ/dₒ = ${fmt(magnification)}`,
            explanationKm: di > 0 ? 'dᵢ > 0 ជារូបភាពពិត' : 'dᵢ < 0 ជារូបភាពមិនពិត',
            explanationEn: di > 0 ? 'dᵢ > 0 indicates a real image' : 'dᵢ < 0 indicates a virtual image',
          },
        ],
      };
    },
  },
  {
    id: 'pendulum-period',
    chapter: 'MECHANICS',
    titleKm: 'ខួបប៉ោលទោល (T = 2π√(L/g))',
    titleEn: 'Simple Pendulum Period (T)',
    equation: 'T = 2π √(L / g)',
    targetSymbol: 'T',
    targetUnit: 's',
    fields: [
      { key: 'L', labelKm: 'ប្រវែងខ្សែប៉ោល (L)', labelEn: 'Pendulum Length (L)', unit: 'm', placeholder: '1.0', defaultValue: 1.0 },
      { key: 'g', labelKm: 'សំទុះទំនាញដី (g)', labelEn: 'Gravity (g)', unit: 'm/s²', placeholder: '9.81', defaultValue: 9.81 },
    ],
    solve: ({ L, g }) => {
      if (L < 0 || g <= 0) {
        throw new Error('Length L must be ≥ 0 and gravity g must be > 0.');
      }
      const T = 2 * Math.PI * Math.sqrt(L / g);
      return {
        formulaId: 'pendulum-period',
        chapter: 'MECHANICS',
        titleKm: 'ខួបប៉ោលទោល (T = 2π√(L/g))',
        titleEn: 'Simple Pendulum Period (T)',
        equation: 'T = 2π √(L / g)',
        finalValue: `T = ${fmt(T)}`,
        unit: 's',
        steps: [
          {
            titleKm: 'ជំនួសតម្លៃ L និង g',
            titleEn: 'Substitute L and g',
            expression: `T = 2π × √(${fmt(L)} / ${fmt(g)})`,
            explanationKm: 'គណនាផលធៀប L / g មុននឹងដកឫសការេ',
            explanationEn: 'Compute L / g before taking the square root',
          },
          {
            titleKm: 'គណនាខួប T',
            titleEn: 'Calculate Period T',
            expression: `T = ${fmt(T)} s`,
            explanationKm: 'ខួបនៃលំយោលគិតជាវិនាទី (s)',
            explanationEn: 'Oscillation period in seconds (s)',
          },
        ],
      };
    },
  },
  {
    id: 'kinetic-energy',
    chapter: 'MECHANICS',
    titleKm: 'ថាមពលស៊ីនេទិច (Eₖ = ½mv²)',
    titleEn: 'Kinetic Energy (Eₖ = ½mv²)',
    equation: 'Eₖ = ½ · m · v²',
    targetSymbol: 'Eₖ',
    targetUnit: 'J',
    fields: [
      { key: 'm', labelKm: 'ម៉ាស (m)', labelEn: 'Mass (m)', unit: 'kg', placeholder: '5', defaultValue: 5 },
      { key: 'v', labelKm: 'ល្បឿន (v)', labelEn: 'Velocity (v)', unit: 'm/s', placeholder: '12', defaultValue: 12 },
    ],
    solve: ({ m, v }) => {
      if (m < 0) {
        throw new Error('Mass m cannot be negative.');
      }
      const ek = 0.5 * m * v * v;
      return {
        formulaId: 'kinetic-energy',
        chapter: 'MECHANICS',
        titleKm: 'ថាមពលស៊ីនេទិច (Eₖ = ½mv²)',
        titleEn: 'Kinetic Energy (Eₖ = ½mv²)',
        equation: 'Eₖ = 0.5 · m · v²',
        finalValue: `Eₖ = ${fmt(ek)}`,
        unit: 'J',
        steps: [
          {
            titleKm: 'រូបមន្តថាមពលស៊ីនេទិច',
            titleEn: 'Kinetic Energy Formula',
            expression: `Eₖ = 0.5 × ${fmt(m)} × (${fmt(v)})²`,
            explanationKm: 'លើកល្បឿន v ជាការេ រួចគុណនឹង 0.5 × m',
            explanationEn: 'Square velocity v and multiply by 0.5 × m',
          },
          {
            titleKm: 'លទ្ធផល',
            titleEn: 'Final Result',
            expression: `Eₖ = ${fmt(ek)} J`,
            explanationKm: 'ថាមពលគិតជាស៊ូល (J)',
            explanationEn: 'Energy in Joules (J)',
          },
        ],
      };
    },
  },
  {
    id: 'vector-displacement',
    chapter: 'MECHANICS',
    titleKm: 'វ៉ិចទ័របម្លាស់ទី និងល្បឿនមធ្យម 3D (Δr⃗, v⃗)',
    titleEn: '3D Displacement & Average Velocity (Δr⃗, v⃗)',
    equation: 'Δr⃗ = r⃗₂ - r⃗₁,  v⃗ = Δr⃗ / Δt',
    targetSymbol: 'Δr⃗',
    targetUnit: 'm',
    fields: [
      { key: 'x1', labelKm: 'x₁', labelEn: 'x₁', unit: 'm', placeholder: '3', defaultValue: 3 },
      { key: 'y1', labelKm: 'y₁', labelEn: 'y₁', unit: 'm', placeholder: '-7', defaultValue: -7 },
      { key: 'z1', labelKm: 'z₁', labelEn: 'z₁', unit: 'm', placeholder: '4', defaultValue: 4 },
      { key: 'x2', labelKm: 'x₂', labelEn: 'x₂', unit: 'm', placeholder: '-2', defaultValue: -2 },
      { key: 'y2', labelKm: 'y₂', labelEn: 'y₂', unit: 'm', placeholder: '3', defaultValue: 3 },
      { key: 'z2', labelKm: 'z₂', labelEn: 'z₂', unit: 'm', placeholder: '-1', defaultValue: -1 },
      { key: 'dt', labelKm: 'រយៈពេល (Δt)', labelEn: 'Time (Δt)', unit: 's', placeholder: '5', defaultValue: 5 },
    ],
    solve: ({ x1, y1, z1, x2, y2, z2, dt }) => {
      if (dt <= 0) {
        throw new Error('Time interval Δt must be greater than 0.');
      }
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;
      const magDr = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const vx = dx / dt;
      const vy = dy / dt;
      const vz = dz / dt;
      const vAvg = magDr / dt;
      const fmtVec = (a: number, b: number, c: number) =>
        `${fmt(a)}i⃗ ${b >= 0 ? '+' : '-'} ${fmt(Math.abs(b))}j⃗ ${c >= 0 ? '+' : '-'} ${fmt(Math.abs(c))}k⃗`;

      return {
        formulaId: 'vector-displacement',
        chapter: 'MECHANICS',
        titleKm: 'វ៉ិចទ័របម្លាស់ទី និងល្បឿនមធ្យមក្នុងលំហ',
        titleEn: '3D Vector Displacement & Average Velocity',
        equation: 'Δr⃗ = r⃗₂ - r⃗₁,   v⃗_avg = Δr⃗ / Δt',
        finalValue: `Δr⃗ = (${fmtVec(dx, dy, dz)}) m  |  |v⃗| = ${fmt(vAvg)} m/s`,
        unit: '',
        steps: [
          {
            titleKm: 'គណនាវ៉ិចទ័របម្លាស់ទី Δr⃗',
            titleEn: 'Compute Displacement Vector Δr⃗',
            expression: `Δr⃗ = (${fmt(x2)}-${fmt(x1)})i⃗ + (${fmt(y2)}-${fmt(y1)})j⃗ + (${fmt(z2)}-${fmt(z1)})k⃗ = (${fmtVec(dx, dy, dz)}) m`,
            explanationKm: 'ដកកូអរដោនេទីតាំងចុងដកទីតាំងដើមតាមអ័ក្ស i⃗, j⃗, k⃗',
            explanationEn: 'Subtract initial coordinates from final coordinates along i⃗, j⃗, k⃗',
          },
          {
            titleKm: 'គណនាតម្លៃដាច់ខាត |Δr⃗| និងល្បឿនមធ្យម',
            titleEn: 'Compute |Δr⃗| and Average Speed',
            expression: `|Δr⃗| = √(${fmt(dx)}² + ${fmt(dy)}² + ${fmt(dz)}²) = ${fmt(magDr)} m,   |v⃗| = ${fmt(magDr)} / ${fmt(dt)} = ${fmt(vAvg)} m/s`,
            explanationKm: `វ៉ិចទ័រល្បឿនមធ្យម v⃗ = (${fmtVec(vx, vy, vz)}) m/s`,
            explanationEn: `Average velocity vector v⃗ = (${fmtVec(vx, vy, vz)}) m/s`,
          },
        ],
      };
    },
  },
  {
    id: 'vector-magnitude-3d',
    chapter: 'MECHANICS',
    titleKm: 'តម្លៃដាច់ខាតវ៉ិចទ័រទីតាំង |r⃗| ក្នុងលំហ',
    titleEn: '3D Position Vector Magnitude |r⃗|',
    equation: '|r⃗| = √(x² + y² + z²)',
    targetSymbol: '|r⃗|',
    targetUnit: 'm',
    fields: [
      { key: 'x', labelKm: 'កូអរដោនេ x', labelEn: 'x component', unit: 'm', placeholder: '5.0', defaultValue: 5.0 },
      { key: 'y', labelKm: 'កូអរដោនេ y', labelEn: 'y component', unit: 'm', placeholder: '-3.0', defaultValue: -3.0 },
      { key: 'z', labelKm: 'កូអរដោនេ z', labelEn: 'z component', unit: 'm', placeholder: '2.0', defaultValue: 2.0 },
    ],
    solve: ({ x, y, z }) => {
      const mag = Math.sqrt(x * x + y * y + z * z);
      return {
        formulaId: 'vector-magnitude-3d',
        chapter: 'MECHANICS',
        titleKm: 'តម្លៃដាច់ខាតវ៉ិចទ័រទីតាំង |r⃗|',
        titleEn: '3D Position Vector Magnitude |r⃗|',
        equation: '|r⃗| = √(x² + y² + z²)',
        finalValue: `|r⃗| = ${fmt(mag)}`,
        unit: 'm',
        steps: [
          {
            titleKm: 'ជំនួសកូអរដោនេ x, y, z',
            titleEn: 'Substitute x, y, z components',
            expression: `|r⃗| = √((${fmt(x)})² + (${fmt(y)})² + (${fmt(z)})²) = √(${fmt(x * x + y * y + z * z)})`,
            explanationKm: 'លើកកូអរដោនេនីមួយៗជាការេរួចបូកបញ្ចូលគ្នា',
            explanationEn: 'Square each component and sum them',
          },
          {
            titleKm: 'គណនាឫសការេ',
            titleEn: 'Compute Square Root',
            expression: `|r⃗| = ${fmt(mag)} m`,
            explanationKm: 'ចម្ងាយពីគល់តម្រុយគិតជាម៉ែត្រ (m)',
            explanationEn: 'Magnitude from origin in meters (m)',
          },
        ],
      };
    },
  },
  {
    id: 'kinematics-poly-vector',
    chapter: 'MECHANICS',
    titleKm: 'វ៉ិចទ័រទីតាំង ល្បឿន និងសំទុះ r⃗(t) = at i⃗ + bt² j⃗ + c k⃗',
    titleEn: 'Vector Kinematics r⃗(t), v⃗(t), a⃗(t)',
    equation: 'v⃗ = dr⃗/dt,  a⃗ = dv⃗/dt',
    targetSymbol: 'v⃗, a⃗',
    targetUnit: '',
    fields: [
      { key: 'a', labelKm: 'មេគុណ a (នៃ t i⃗)', labelEn: 'Coeff a (t i⃗)', unit: 'm/s', placeholder: '3', defaultValue: 3 },
      { key: 'b', labelKm: 'មេគុណ b (នៃ t² j⃗)', labelEn: 'Coeff b (t² j⃗)', unit: 'm/s²', placeholder: '-2', defaultValue: -2 },
      { key: 'c', labelKm: 'ថេរ c (នៃ k⃗)', labelEn: 'Const c (k⃗)', unit: 'm', placeholder: '2', defaultValue: 2 },
      { key: 't', labelKm: 'ខណៈពេល (t)', labelEn: 'Time (t)', unit: 's', placeholder: '2', defaultValue: 2 },
    ],
    solve: ({ a, b, c, t }) => {
      const rx = a * t;
      const ry = b * t * t;
      const rz = c;
      const magR = Math.sqrt(rx * rx + ry * ry + rz * rz);

      const vx = a;
      const vy = 2 * b * t;
      const magV = Math.sqrt(vx * vx + vy * vy);

      const ay = 2 * b;
      const magA = Math.abs(ay);

      return {
        formulaId: 'kinematics-poly-vector',
        chapter: 'MECHANICS',
        titleKm: 'ចលនាក្នុងលំហ r⃗(t), v⃗(t), a⃗(t)',
        titleEn: 'Vector Kinematics r⃗(t), v⃗(t), a⃗(t)',
        equation: `r⃗(t) = ${fmt(a)}t i⃗ ${b >= 0 ? '+' : '-'} ${fmt(Math.abs(b))}t² j⃗ ${c >= 0 ? '+' : '-'} ${fmt(Math.abs(c))} k⃗`,
        finalValue: `|r⃗|=${fmt(magR)}m | |v⃗|=${fmt(magV)}m/s | |a⃗|=${fmt(magA)}m/s²`,
        unit: '',
        steps: [
          {
            titleKm: `ក. រកវ៉ិចទ័រទីតាំង r⃗ នៅ t = ${fmt(t)} s`,
            titleEn: `a. Position vector r⃗ at t = ${fmt(t)} s`,
            expression: `r⃗(${fmt(t)}) = ${fmt(rx)}i⃗ ${ry >= 0 ? '+' : '-'} ${fmt(Math.abs(ry))}j⃗ ${rz >= 0 ? '+' : '-'} ${fmt(Math.abs(rz))}k⃗,   |r⃗| = ${fmt(magR)} m`,
            explanationKm: `ជំនួស t = ${fmt(t)} s ចូលក្នុងសមីការ r⃗(t)`,
            explanationEn: `Substitute t = ${fmt(t)} s into r⃗(t)`,
          },
          {
            titleKm: `ខ. រកវ៉ិចទ័រល្បឿន v⃗(t) = dr⃗/dt នៅ t = ${fmt(t)} s`,
            titleEn: `b. Velocity vector v⃗(t) = dr⃗/dt at t = ${fmt(t)} s`,
            expression: `v⃗(t) = ${fmt(a)}i⃗ ${2 * b >= 0 ? '+' : '-'} ${fmt(Math.abs(2 * b))}t j⃗  ⇒  v⃗(${fmt(t)}) = ${fmt(vx)}i⃗ ${vy >= 0 ? '+' : '-'} ${fmt(Math.abs(vy))}j⃗,  |v⃗| = ${fmt(magV)} m/s`,
            explanationKm: 'ដេរីវេទី១ នៃវ៉ិចទ័រទីតាំងធៀបនឹងពេល t',
            explanationEn: 'First derivative of position vector with respect to time t',
          },
          {
            titleKm: 'គ. រកវ៉ិចទ័រសំទុះ a⃗(t) = dv⃗/dt',
            titleEn: 'c. Acceleration vector a⃗(t) = dv⃗/dt',
            expression: `a⃗ = ${fmt(ay)}j⃗ m/s²,   |a⃗| = ${fmt(magA)} m/s²`,
            explanationKm: 'ដេរីវេទី១ នៃវ៉ិចទ័រល្បឿនធៀបនឹងពេល t',
            explanationEn: 'First derivative of velocity vector with respect to time t',
          },
        ],
      };
    },
  },
];

export interface SamplePhysicsProblem {
  id: string;
  chapter: PhysicsChapter;
  titleKm: string;
  titleEn: string;
  problemText: string;
  formulaId: string;
  confidence: number;
}

export interface ParsedPhysicsProblem {
  formula: PhysicsFormula;
  inputs: Record<string, number>;
}

export const SAMPLE_PHYSICS_PROBLEMS: SamplePhysicsProblem[] = [
  {
    id: 'sample-vec-disp',
    chapter: 'MECHANICS',
    titleKm: 'លំហាត់ទី៤៖ បម្លាស់ទីមេអំបៅ 3D',
    titleEn: 'Ex 4: 3D Butterfly Displacement',
    problemText: 'x1=3, y1=-7, z1=4, x2=-2, y2=3, z2=-1, dt=5',
    formulaId: 'vector-displacement',
    confidence: 98,
  },
  {
    id: 'sample-vec-mag',
    chapter: 'MECHANICS',
    titleKm: 'លំហាត់ទី៥៖ តម្លៃវ៉ិចទ័រ |r⃗|',
    titleEn: 'Ex 5: 3D Vector Magnitude |r⃗|',
    problemText: 'x=5.0, y=-3.0, z=2.0',
    formulaId: 'vector-magnitude-3d',
    confidence: 97,
  },
  {
    id: 'sample-poly-vec',
    chapter: 'MECHANICS',
    titleKm: 'លំហាត់ទី៦៖ r⃗(t) = 3t i⃗ - 2t² j⃗ + 2 k⃗',
    titleEn: 'Ex 6: Vector Kinematics r⃗(t)',
    problemText: 'a=3, b=-2, c=2, t=2',
    formulaId: 'kinematics-poly-vector',
    confidence: 98,
  },
  {
    id: 'sample-ohm',
    chapter: 'ELECTRICITY',
    titleKm: 'ច្បាប់អូម (I, P)',
    titleEn: "Ohm's Law & Power",
    problemText: 'V = 220 V, R = 44 ohm',
    formulaId: 'ohms-law-power',
    confidence: 98,
  },
];

export interface PhysicsAiResult {
  physics?: boolean;
  scopeMessageKm?: string;
  scopeMessageEn?: string;
  chapter: PhysicsChapter;
  titleKm: string;
  titleEn: string;
  problemText: string;
  equation: string;
  finalValue: string;
  unit: string;
  confidence: number;
  steps: PhysicsStep[];
}

@Injectable({ providedIn: 'root' })
export class PhysicsSolverService {
  private readonly http = inject(HttpClient);

  readonly chapters = PHYSICS_CHAPTERS;
  readonly formulas = PHYSICS_FORMULAS;
  readonly sampleProblems = SAMPLE_PHYSICS_PROBLEMS;

  analyzeImage(imageBase64: string, language: 'km' | 'en'): Observable<PhysicsAiResult> {
    return this.http.post<PhysicsAiResult>('/api/physics/analyze', {
      imageBase64,
      language,
    });
  }

  getFormulasByChapter(chapter: PhysicsChapter | 'ALL'): PhysicsFormula[] {
    if (chapter === 'ALL') return this.formulas;
    return this.formulas.filter((f) => f.chapter === chapter);
  }

  /**
   * Parses scanned/typed physics problem text (e.g. "V = 220 V, R = 44 ohm")
   * and matches it to the best Grade 12 Physics formula with extracted numbers.
   */
  parseProblemText(text: string): ParsedPhysicsProblem | null {
    const normalized = text
      .replace(/λ/g, 'lambda')
      .replace(/θ/g, 'theta')
      .replace(/ΔU/gi, 'dU')
      .replace(/d[₀o]/gi, 'do');

    const extracted: Record<string, number> = {};
    const pairRegex = /([a-zA-Z]+)\s*=\s*(-?\d+(?:\.\d+)?)/g;
    let match: RegExpExecArray | null;
    while ((match = pairRegex.exec(normalized)) !== null) {
      extracted[match[1]] = Number(match[2]);
    }

    const has = (...keys: string[]) => keys.every((k) => k in extracted);

    let matchedFormula: PhysicsFormula | undefined;
    if (has('x1', 'y1', 'z1', 'x2', 'y2', 'z2')) {
      matchedFormula = this.formulas.find((f) => f.id === 'vector-displacement');
    } else if (has('x', 'y', 'z')) {
      matchedFormula = this.formulas.find((f) => f.id === 'vector-magnitude-3d');
    } else if (has('a', 'b', 'c', 't')) {
      matchedFormula = this.formulas.find((f) => f.id === 'kinematics-poly-vector');
    } else if (has('n', 'T', 'V')) {
      matchedFormula = this.formulas.find((f) => f.id === 'ideal-gas-pressure');
    } else if (has('Q', 'W')) {
      matchedFormula = this.formulas.find((f) => f.id === 'thermo-first-law');
    } else if (has('B', 'I', 'L')) {
      matchedFormula = this.formulas.find((f) => f.id === 'magnetic-force');
    } else if (has('V', 'R')) {
      matchedFormula = this.formulas.find((f) => f.id === 'ohms-law-power');
    } else if (has('lambda', 'f')) {
      matchedFormula = this.formulas.find((f) => f.id === 'wave-speed');
    } else if (has('f', 'do')) {
      matchedFormula = this.formulas.find((f) => f.id === 'thin-lens');
    } else if (has('L', 'g')) {
      matchedFormula = this.formulas.find((f) => f.id === 'pendulum-period');
    } else if (has('m', 'v')) {
      matchedFormula = this.formulas.find((f) => f.id === 'kinetic-energy');
    }

    if (!matchedFormula) return null;

    const inputs: Record<string, number> = {};
    for (const field of matchedFormula.fields) {
      inputs[field.key] = field.key in extracted ? extracted[field.key] : field.defaultValue;
    }

    return { formula: matchedFormula, inputs };
  }
}

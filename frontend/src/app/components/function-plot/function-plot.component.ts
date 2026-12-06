import { Component, computed, inject, input } from '@angular/core';
import { AiGraphCurve, AiGraphSpec } from '../../models/math.model';
import { I18nService } from '../../services/i18n.service';
import { compileGraphExpr } from '../../utils/graph-expr.util';

interface PlotPath {
  d: string;
  color: string;
  width: number;
  dash: string | null;
  label: string;
}

interface PlotTick {
  pos: number;
  text: string;
}

interface PlotPoint {
  cx: number;
  cy: number;
  label: string;
}

const WIDTH = 640;
const PAD_L = 38;
const PAD_R = 18;
const PAD_T = 16;
const PAD_B = 28;
const CURVE_COLORS = ['#1e3a8a', '#7c3aed', '#0d9488', '#ea580c'];

function niceStep(range: number, targetTicks: number): number {
  const rough = range / targetTicks;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const frac = rough / pow;
  const nice = frac < 1.5 ? 1 : frac < 3.5 ? 2 : frac < 7.5 ? 5 : 10;
  return nice * pow;
}

function fmt(n: number): string {
  const r = Math.round(n * 1000) / 1000;
  return Object.is(r, -0) ? '0' : String(r);
}

@Component({
  selector: 'app-function-plot',
  template: `
    @if (plot(); as p) {
      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
        <svg
          [attr.viewBox]="'0 0 ' + p.width + ' ' + p.height"
          class="h-auto w-full"
          role="img"
          [attr.aria-label]="p.title"
        >
          <defs>
            <clipPath id="plot-clip">
              <rect [attr.x]="p.left" [attr.y]="p.top" [attr.width]="p.right - p.left" [attr.height]="p.bottom - p.top" />
            </clipPath>
          </defs>

          <rect [attr.x]="p.left" [attr.y]="p.top" [attr.width]="p.right - p.left" [attr.height]="p.bottom - p.top" fill="#ffffff" stroke="#e2e8f0" />

          @for (t of p.xTicks; track t.pos) {
            <line [attr.x1]="t.pos" [attr.x2]="t.pos" [attr.y1]="p.top" [attr.y2]="p.bottom" stroke="#e2e8f0" stroke-width="1" />
            <text [attr.x]="t.pos" [attr.y]="p.bottom + 16" text-anchor="middle" font-size="11" fill="#64748b">{{ t.text }}</text>
          }
          @for (t of p.yTicks; track t.pos) {
            <line [attr.x1]="p.left" [attr.x2]="p.right" [attr.y1]="t.pos" [attr.y2]="t.pos" stroke="#e2e8f0" stroke-width="1" />
            <text [attr.x]="p.left - 6" [attr.y]="t.pos + 4" text-anchor="end" font-size="11" fill="#64748b">{{ t.text }}</text>
          }

          @if (p.axisY !== null) {
            <line [attr.x1]="p.left" [attr.x2]="p.right" [attr.y1]="p.axisY" [attr.y2]="p.axisY" stroke="#334155" stroke-width="1.5" />
          }
          @if (p.axisX !== null) {
            <line [attr.x1]="p.axisX" [attr.x2]="p.axisX" [attr.y1]="p.top" [attr.y2]="p.bottom" stroke="#334155" stroke-width="1.5" />
          }

          <g clip-path="url(#plot-clip)">
            @for (v of p.verticals; track $index) {
              <line
                [attr.x1]="v.pos"
                [attr.x2]="v.pos"
                [attr.y1]="p.top"
                [attr.y2]="p.bottom"
                [attr.stroke]="v.color"
                stroke-width="1.8"
                stroke-dasharray="6 5"
              />
            }
            @for (c of p.paths; track $index) {
              <path
                [attr.d]="c.d"
                fill="none"
                [attr.stroke]="c.color"
                [attr.stroke-width]="c.width"
                [attr.stroke-dasharray]="c.dash"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            }
          </g>

          @for (pt of p.points; track $index) {
            <circle [attr.cx]="pt.cx" [attr.cy]="pt.cy" r="4.5" fill="#f59e0b" stroke="#ffffff" stroke-width="1.8" />
            <text [attr.x]="pt.cx + 7" [attr.y]="pt.cy - 7" font-size="12" font-weight="600" fill="#0f172a">{{ pt.label }}</text>
          }
        </svg>

        <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-slate-600">
          @for (l of p.legend; track $index) {
            <span class="inline-flex items-center gap-1.5">
              <span class="inline-block h-0.5 w-5" [style.background]="l.color"></span>
              <span class="font-math">{{ l.label }}</span>
            </span>
          }
        </div>
      </div>
    }
  `,
})
export class FunctionPlotComponent {
  readonly spec = input<AiGraphSpec | null | undefined>(null);
  readonly i18n = inject(I18nService);

  readonly plot = computed(() => {
    const s = this.spec();
    if (!s) return null;

    const xMin = Number.isFinite(s.xMin) ? (s.xMin as number) : -5;
    let xMax = Number.isFinite(s.xMax) ? (s.xMax as number) : 5;
    const yMin = Number.isFinite(s.yMin) ? (s.yMin as number) : -5;
    let yMax = Number.isFinite(s.yMax) ? (s.yMax as number) : 5;
    if (xMax <= xMin) xMax = xMin + 10;
    if (yMax <= yMin) yMax = yMin + 10;

    const xRange = xMax - xMin;
    const yRange = yMax - yMin;
    const innerW = WIDTH - PAD_L - PAD_R;
    const innerH = Math.max(240, Math.min(440, (innerW * yRange) / xRange));
    const height = innerH + PAD_T + PAD_B;
    const left = PAD_L;
    const right = WIDTH - PAD_R;
    const top = PAD_T;
    const bottom = PAD_T + innerH;

    const mapX = (x: number) => left + ((x - xMin) / xRange) * innerW;
    const mapY = (y: number) => bottom - ((y - yMin) / yRange) * innerH;

    const xStep = niceStep(xRange, 8);
    const yStep = niceStep(yRange, 6);
    const xTicks: PlotTick[] = [];
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax + 1e-9; x += xStep) {
      xTicks.push({ pos: mapX(x), text: fmt(x) });
    }
    const yTicks: PlotTick[] = [];
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax + 1e-9; y += yStep) {
      yTicks.push({ pos: mapY(y), text: fmt(y) });
    }

    const styleOf = (c: { style?: string | null }, idx: number) => {
      switch (c.style) {
        case 'asymptote':
          return { color: '#dc2626', width: 1.8, dash: '6 5' };
        case 'tangent':
          return { color: '#16a34a', width: 2.2, dash: null as string | null };
        default:
          return { color: CURVE_COLORS[idx % CURVE_COLORS.length], width: 2.8, dash: null as string | null };
      }
    };

    const paths: PlotPath[] = [];
    let curveIdx = 0;
    for (const c of s.curves ?? []) {
      const st = styleOf(c, c.style === 'asymptote' || c.style === 'tangent' ? 0 : curveIdx++);
      const d = this.buildPath(c, xMin, xMax, yMin, yMax, mapX, mapY);
      if (d) {
        paths.push({ d, color: st.color, width: st.width, dash: st.dash, label: c.label ?? '' });
      }
    }

    const verticals = (s.verticals ?? [])
      .filter((v) => Number.isFinite(v.x))
      .map((v) => ({
        pos: mapX(v.x as number),
        color: v.style === 'tangent' ? '#16a34a' : '#dc2626',
        label: v.label ?? '',
      }));

    const points: PlotPoint[] = (s.points ?? [])
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
      .map((p) => ({ cx: mapX(p.x as number), cy: mapY(p.y as number), label: p.label ?? '' }));

    const legend = [
      ...paths.filter((p) => p.label).map((p) => ({ color: p.color, label: p.label })),
      ...verticals.filter((v) => v.label).map((v) => ({ color: v.color, label: v.label })),
    ];

    return {
      title: s.title || 'Graph',
      width: WIDTH,
      height,
      left,
      right,
      top,
      bottom,
      xTicks,
      yTicks,
      axisX: xMin <= 0 && xMax >= 0 ? mapX(0) : null,
      axisY: yMin <= 0 && yMax >= 0 ? mapY(0) : null,
      paths,
      verticals,
      points,
      legend,
    };
  });

  private buildPath(
    c: AiGraphCurve,
    xMin: number,
    xMax: number,
    yMin: number,
    yMax: number,
    mapX: (x: number) => number,
    mapY: (y: number) => number,
  ): string {
    const SAMPLES = 700;
    const yRange = yMax - yMin;
    const xRange = xMax - xMin;
    const samples: Array<[number, number] | null> = [];

    if (c.xExpr && c.yExpr) {
      const fx = compileGraphExpr(c.xExpr);
      const fy = compileGraphExpr(c.yExpr);
      if (!fx || !fy) return '';
      const t0 = Number.isFinite(c.tMin) ? (c.tMin as number) : 0;
      const t1 = Number.isFinite(c.tMax) ? (c.tMax as number) : 2 * Math.PI;
      for (let i = 0; i <= SAMPLES; i++) {
        const t = t0 + ((t1 - t0) * i) / SAMPLES;
        const x = fx({ t });
        const y = fy({ t });
        samples.push(Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null);
      }
    } else if (c.expr) {
      const f = compileGraphExpr(c.expr);
      if (!f) return '';
      for (let i = 0; i <= SAMPLES; i++) {
        const x = xMin + (xRange * i) / SAMPLES;
        const y = f({ x });
        samples.push(Number.isFinite(y) ? [x, y] : null);
      }
    } else {
      return '';
    }

    const parts: string[] = [];
    let drawing = false;
    let prevY: number | null = null;
    for (const smp of samples) {
      if (!smp) {
        drawing = false;
        prevY = null;
        continue;
      }
      const [x, y] = smp;
      // break the line across vertical asymptotes (huge jumps) and keep values drawable
      const offscreen = y > yMax + yRange * 4 || y < yMin - yRange * 4;
      const jump = prevY !== null && Math.abs(y - prevY) > yRange * 1.2 && (y > yMax || y < yMin || prevY > yMax || prevY < yMin);
      if (offscreen || jump) {
        drawing = false;
      }
      prevY = y;
      if (offscreen) continue;
      const px = mapX(x).toFixed(1);
      const py = mapY(y).toFixed(1);
      parts.push(`${drawing ? 'L' : 'M'}${px},${py}`);
      drawing = true;
    }
    return parts.join(' ');
  }
}


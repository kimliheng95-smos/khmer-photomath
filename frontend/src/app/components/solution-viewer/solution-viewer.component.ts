import { CommonModule, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GRADE12_TOPICS, MathGraphData, MathProblem, MathTopic } from '../../models/math.model';
import { I18nService } from '../../services/i18n.service';
import { MathHistoryService } from '../../services/math-history.service';
import { MathDisplayComponent } from '../math-display/math-display.component';
import { FunctionPlotComponent } from '../function-plot/function-plot.component';

@Component({
  selector: 'app-solution-viewer',
  imports: [CommonModule, DatePipe, RouterLink, MathDisplayComponent, FunctionPlotComponent],
  templateUrl: './solution-viewer.component.html',
})
export class SolutionViewerComponent {
  readonly i18n = inject(I18nService);
  readonly history = inject(MathHistoryService);
  readonly grade12Topics = GRADE12_TOPICS;

  readonly expandedSteps = signal<Set<number>>(new Set([0, 1, 2]));
  readonly copied = signal<boolean>(false);

  readonly problem = computed<MathProblem | null>(() => this.history.selectedProblem());
  readonly allExpanded = computed(() => {
    const p = this.problem();
    if (!p || p.steps.length === 0) return false;
    return this.expandedSteps().size >= p.steps.length;
  });

  readonly svgWidth = 420;
  readonly svgHeight = 220;
  readonly svgPad = 24;

  constructor() {
    effect(() => {
      const p = this.problem();
      if (p) {
        this.expandedSteps.set(new Set(p.steps.map((_, idx) => idx)));
      }
    });
  }

  toggleStep(index: number): void {
    this.expandedSteps.update((current) => {
      const next = new Set(current);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  toggleExpandAll(): void {
    const p = this.problem();
    if (!p) return;
    if (this.allExpanded()) {
      this.expandedSteps.set(new Set());
    } else {
      this.expandedSteps.set(new Set(p.steps.map((_, idx) => idx)));
    }
  }

  isStepExpanded(index: number): boolean {
    return this.expandedSteps().has(index);
  }

  copyAnswer(text: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  topicBadgeClass(topic: MathTopic): string {
    switch (topic) {
      case 'LIMIT':
        return 'bg-sky-50 text-sky-800 ring-sky-200';
      case 'PROBABILITY':
        return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
      case 'COMPLEX':
        return 'bg-violet-50 text-violet-800 ring-violet-200';
      case 'INTEGRAL':
        return 'bg-gold-50 text-gold-700 ring-gold-200';
      case 'DIFFERENTIAL_EQUATION':
        return 'bg-rose-50 text-rose-800 ring-rose-200';
      case 'FUNCTION':
        return 'bg-angkor-50 text-angkor-800 ring-angkor-200';
      case 'GEOMETRY':
        return 'bg-teal-50 text-teal-800 ring-teal-200';
    }
  }

  mapX(graph: MathGraphData, x: number): number {
    const usable = this.svgWidth - this.svgPad * 2;
    return this.svgPad + ((x - graph.xMin) / (graph.xMax - graph.xMin || 1)) * usable;
  }

  mapY(graph: MathGraphData, y: number): number {
    const usable = this.svgHeight - this.svgPad * 2;
    return this.svgHeight - this.svgPad - ((y - graph.yMin) / (graph.yMax - graph.yMin || 1)) * usable;
  }

  buildPolyline(graph: MathGraphData): string {
    return graph.points
      .map((pt) => `${this.mapX(graph, pt.x).toFixed(1)},${this.mapY(graph, pt.y).toFixed(1)}`)
      .join(' ');
  }

  formatNumber(n: number): string {
    const rounded = Math.round(n * 100) / 100;
    return this.i18n.formatDigits(rounded);
  }
}

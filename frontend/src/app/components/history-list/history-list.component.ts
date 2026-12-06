import { CommonModule, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GRADE12_TOPICS, MathProblem, MathTopic } from '../../models/math.model';
import { I18nService } from '../../services/i18n.service';
import { MathHistoryService } from '../../services/math-history.service';
import { MathDisplayComponent } from '../math-display/math-display.component';
import { SolutionViewerComponent } from '../solution-viewer/solution-viewer.component';

type TopicFilter = MathTopic | 'ALL';

@Component({
  selector: 'app-history-list',
  imports: [CommonModule, DatePipe, FormsModule, RouterLink, SolutionViewerComponent, MathDisplayComponent],
  templateUrl: './history-list.component.html',
})
export class HistoryListComponent {
  readonly i18n = inject(I18nService);
  readonly history = inject(MathHistoryService);

  readonly savedOnly = input<boolean>(false);

  readonly searchQuery = signal<string>('');
  readonly topicFilter = signal<TopicFilter>('ALL');
  readonly confirmDeleteId = signal<number | null>(null);

  readonly topicTabs: TopicFilter[] = ['ALL', ...GRADE12_TOPICS];

  readonly filteredProblems = computed<MathProblem[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const topic = this.topicFilter();
    const onlySaved = this.savedOnly();

    return this.history.problems().filter((p) => {
      if (onlySaved && !p.bookmarked) return false;
      if (topic !== 'ALL' && p.topic !== topic) return false;
      if (query) {
        const matchExpr = p.expression.toLowerCase().includes(query);
        const matchRes = p.result.toLowerCase().includes(query);
        if (!matchExpr && !matchRes) return false;
      }
      return true;
    });
  });

  select(problem: MathProblem): void {
    this.history.selectProblem(problem);
  }

  requestDelete(id: number, event: Event): void {
    event.stopPropagation();
    this.confirmDeleteId.set(id);
  }

  cancelDelete(event: Event): void {
    event.stopPropagation();
    this.confirmDeleteId.set(null);
  }

  confirmDelete(id: number, event: Event): void {
    event.stopPropagation();
    this.confirmDeleteId.set(null);
    this.history.deleteProblem(id);
  }

  toggleBookmark(problem: MathProblem, event: Event): void {
    event.stopPropagation();
    this.history.toggleBookmark(problem);
  }

  isSelected(id: number): boolean {
    return this.history.selectedProblem()?.id === id;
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
}

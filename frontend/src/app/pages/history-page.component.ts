import { Component } from '@angular/core';
import { HistoryListComponent } from '../components/history-list/history-list.component';

@Component({
  selector: 'app-history-page',
  imports: [HistoryListComponent],
  template: `<app-history-list [savedOnly]="false" />`,
})
export class HistoryPageComponent {}


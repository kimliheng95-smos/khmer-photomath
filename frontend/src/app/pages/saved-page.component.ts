import { Component } from '@angular/core';
import { HistoryListComponent } from '../components/history-list/history-list.component';

@Component({
  selector: 'app-saved-page',
  imports: [HistoryListComponent],
  template: `<app-history-list [savedOnly]="true" />`,
})
export class SavedPageComponent {}


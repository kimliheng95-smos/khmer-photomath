import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { GRADE12_TOPICS } from './models/math.model';
import { I18nService } from './services/i18n.service';
import { MathHistoryService } from './services/math-history.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  readonly i18n = inject(I18nService);
  readonly history = inject(MathHistoryService);
  readonly grade12Topics = GRADE12_TOPICS;

  ngOnInit(): void {
    this.history.loadHistory();
  }
}

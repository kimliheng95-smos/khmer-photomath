import { Component } from '@angular/core';
import { ScannerPanelComponent } from '../components/scanner-panel/scanner-panel.component';
import { SolutionViewerComponent } from '../components/solution-viewer/solution-viewer.component';

@Component({
  selector: 'app-scan-page',
  imports: [ScannerPanelComponent, SolutionViewerComponent],
  template: `
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <div class="lg:col-span-5">
        <app-scanner-panel />
      </div>
      <div class="result-scroll lg:col-span-7 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-1.5">
        <app-solution-viewer />
      </div>
    </div>
  `,
})
export class ScanPageComponent {}

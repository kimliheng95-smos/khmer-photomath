import { Component } from '@angular/core';
import { ScannerPanelComponent } from '../components/scanner-panel/scanner-panel.component';
import { SolutionViewerComponent } from '../components/solution-viewer/solution-viewer.component';

@Component({
  selector: 'app-scan-page',
  imports: [ScannerPanelComponent, SolutionViewerComponent],
  template: `
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="lg:col-span-6">
        <app-scanner-panel />
      </div>
      <div class="lg:col-span-6">
        <app-solution-viewer />
      </div>
    </div>
  `,
})
export class ScanPageComponent {}


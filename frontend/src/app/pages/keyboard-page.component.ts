import { Component } from '@angular/core';
import { MathKeyboardComponent } from '../components/math-keyboard/math-keyboard.component';
import { SolutionViewerComponent } from '../components/solution-viewer/solution-viewer.component';

@Component({
  selector: 'app-keyboard-page',
  imports: [MathKeyboardComponent, SolutionViewerComponent],
  template: `
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="lg:col-span-6">
        <app-math-keyboard />
      </div>
      <div class="lg:col-span-6">
        <app-solution-viewer />
      </div>
    </div>
  `,
})
export class KeyboardPageComponent {}


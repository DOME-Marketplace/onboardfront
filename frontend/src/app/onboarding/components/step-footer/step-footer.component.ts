import { Component, ViewEncapsulation, EventEmitter, Input, Output } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-step-footer',
  standalone: true,
  imports: [NgClass],
  template: `
    @if (variant === 'v2') {
      <!-- The buttons' text at "Register as a Provider"'s button size, 14/500 (ticket 24444f6c). -->
      <footer class="fixed bottom-0 left-0 w-full bg-[#F7F9FD] border-t border-[#B6CAEC] px-6 pt-[23px] pb-6 z-40">
        <div class="max-w-[846px] mx-auto flex items-center" [ngClass]="showBack ? 'justify-between' : 'justify-end'">
          @if (showBack) {
            <button
              type="button"
              class="min-w-[120px] h-12 px-5 text-sm font-medium tracking-[0.5px] text-primary-100 rounded-md hover:underline cursor-pointer"
              (click)="back.emit()">
              Back
            </button>
          }
          <button
            type="button"
            class="min-w-[120px] h-12 px-5 text-sm font-medium tracking-[0.5px] text-white rounded-md bg-primary-100 transition-colors"
            [ngClass]="nextDisabled ? 'opacity-60 cursor-not-allowed' : 'hover:bg-primary-50 cursor-pointer'"
            [disabled]="nextDisabled"
            (click)="next.emit()">
            {{ nextLabel }}
          </button>
        </div>
      </footer>
    } @else {
      <footer class="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 px-8 py-4 z-40">
        <div class="max-w-3xl mx-auto flex items-center" [ngClass]="showBack ? 'justify-between' : 'justify-end'">
          @if (showBack) {
            <button
              type="button"
              class="text-sm font-medium text-primary-100 hover:underline cursor-pointer"
              (click)="back.emit()">
              Back
            </button>
          }
          <button
            type="button"
            class="px-5 py-3 text-sm font-medium text-white rounded-md bg-primary-100 hover:bg-primary-50 transition-colors"
            [ngClass]="nextDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'"
            [disabled]="nextDisabled"
            (click)="next.emit()">
            {{ nextLabel }}
          </button>
        </div>
      </footer>
    }
  `
})
export class StepFooterComponent {
  @Input() showBack = true;
  @Input() nextLabel = 'Continue';
  @Input() nextDisabled = false;
  @Input() variant: 'default' | 'v2' = 'default';

  @Output() back = new EventEmitter<void>();
  @Output() next = new EventEmitter<void>();
}

import { Component, ViewEncapsulation, Input, ElementRef, AfterViewInit, OnDestroy, HostBinding } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  template: `
    @if (variant === 'v2') {
      <div class="flex items-center justify-between mb-[7px]">
        <!-- "Step x of y" at "Register as a Provider"'s size, as in the default variant (ticket 24444f6c). -->
        <span class="text-sm text-[#4C5A6B]">@if (counted) {Step {{ currentStep }} of {{ totalSteps }}}</span>
        <span class="text-base font-semibold leading-6 tracking-[0.5px] text-[#111827]">{{ stepTitle }}</span>
      </div>
      <div class="w-full bg-[#DDE6F6] rounded-full h-2">
        <div
          class="bg-[#339988] h-2 rounded-full transition-all duration-300"
          [style.width.%]="(currentStep / totalSteps) * 100">
        </div>
      </div>
    } @else {
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm text-gray-500">@if (counted) {Step {{ currentStep }} of {{ totalSteps }}}</span>
        <span class="text-base font-semibold leading-6 tracking-[0.5px] text-[#111827]">{{ stepTitle }}</span>
      </div>
      <div class="w-full bg-gray-200 rounded-full h-1.5">
        <div
          class="bg-[#339988] h-1.5 rounded-full transition-all duration-300"
          [style.width.%]="(currentStep / totalSteps) * 100">
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
    }
    :host:not(.plain) {
      position: sticky;
      top: 0;
      z-index: 10;
      background-color: rgb(249 250 251);
      padding: 2rem 0 1rem;
      border-bottom: 1px solid transparent;
      transition: border-color 0.15s;
    }
    /* "Registration step 2 (after email) v2" design (ticket 0953875f). */
    :host(.v2):not(.plain) {
      background-color: #F7F9FD;
      padding-top: 49px;
    }
  `]
})
export class ProgressBarComponent implements AfterViewInit, OnDestroy {
  @Input() currentStep = 1;
  @Input() totalSteps = 3;
  @Input() stepTitle = '';
  @Input() counted = true;
  @Input() plain = false;
  @Input() variant: 'default' | 'v2' = 'default';

  @HostBinding('class.plain')
  get isPlain(): boolean { return this.plain; }

  @HostBinding('class.v2')
  get isV2(): boolean { return this.variant === 'v2'; }

  @HostBinding('style.border-bottom-color')
  borderColor = 'transparent';

  private scrollParent: HTMLElement | null = null;
  private scrollHandler = () => {
    if (this.scrollParent) {
      this.borderColor = this.scrollParent.scrollTop > 0 ? '#B6CAEC' : 'transparent';
    }
  };

  constructor(private el: ElementRef) {}

  ngAfterViewInit(): void {
    if (this.plain) return;
    this.scrollParent = this.findScrollParent(this.el.nativeElement);
    if (this.scrollParent) {
      this.scrollParent.addEventListener('scroll', this.scrollHandler, { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (this.scrollParent) {
      this.scrollParent.removeEventListener('scroll', this.scrollHandler);
    }
  }

  private findScrollParent(el: HTMLElement): HTMLElement | null {
    let parent = el.parentElement;
    while (parent) {
      const style = getComputedStyle(parent);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
        return parent;
      }
      parent = parent.parentElement;
    }
    return null;
  }
}

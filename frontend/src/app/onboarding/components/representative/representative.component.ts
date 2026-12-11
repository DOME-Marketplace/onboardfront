import { Component, ViewEncapsulation, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { ProgressBarComponent } from '../progress-bar/progress-bar.component';
import { StepFooterComponent } from '../step-footer/step-footer.component';
import { JourneyPosition } from '../../journey-progress';

@Component({
  selector: 'app-representative',
  standalone: true,
  imports: [ReactiveFormsModule, NgClass, ProgressBarComponent, StepFooterComponent],
  templateUrl: './representative.component.html',
  styleUrl: './representative.component.css',
  encapsulation: ViewEncapsulation.None
})
export class RepresentativeComponent {
  @Input() formGroup!: FormGroup;
  @Input() heading = 'Company representative';
  @Input() subtitle = 'Tell us who will act on behalf of your organisation on the DOME Marketplace.';
  @Input() confirmText = 'I confirm I am authorised to use this account for procurement-related actions.';
  @Input() isLoading = false;
  @Input() errorMessage = '';
  @Input() progress: JourneyPosition | null = null;
  @Input() variant: 'default' | 'v2' = 'default';
  @Output() next = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();

  onNext(): void {
    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      return;
    }
    this.next.emit();
  }
}

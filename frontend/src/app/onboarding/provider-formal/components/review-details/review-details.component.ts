import { Component, ViewEncapsulation, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { CountrySelectComponent, Country } from '../../../components/country-select/country-select.component';
import { EU_EFTA_COUNTRIES } from '../../../components/company-info/company-info.component';
import { ProgressBarComponent } from '../../../components/progress-bar/progress-bar.component';
import { StepFooterComponent } from '../../../components/step-footer/step-footer.component';
import { JourneyPosition } from '../../../journey-progress';

@Component({
  selector: 'app-review-details',
  standalone: true,
  imports: [ReactiveFormsModule, NgClass, CountrySelectComponent, ProgressBarComponent, StepFooterComponent],
  templateUrl: './review-details.component.html',
  encapsulation: ViewEncapsulation.None,
  styles: [`:host { display: block; height: 100%; }`]
})
export class ReviewDetailsComponent {
  @Input() representativeGroup!: FormGroup;
  @Input() companyGroup!: FormGroup;
  @Input({ required: true }) progress!: JourneyPosition;
  @Input() isLoading = false;
  @Input() loaded = false;
  @Input() isSaving = false;
  @Input() errorMessage = '';
  @Input() countries: Country[] = EU_EFTA_COUNTRIES;
  @Output() confirm = new EventEmitter<void>();

  get isInvalid(): boolean {
    return this.representativeGroup.invalid || this.companyGroup.invalid;
  }

  get isInert(): boolean {
    return !this.loaded || this.isSaving;
  }

  get buttonLabel(): string {
    if (this.isLoading) return 'Loading...';
    if (this.isSaving) return 'Saving...';
    return 'Confirm and proceed';
  }

  onConfirm(): void {
    if (this.isInert) return;
    if (this.isInvalid) {
      this.representativeGroup.markAllAsTouched();
      this.companyGroup.markAllAsTouched();
      return;
    }
    this.confirm.emit();
  }
}

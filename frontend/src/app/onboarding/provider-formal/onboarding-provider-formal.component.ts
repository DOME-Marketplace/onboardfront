import { Component, ViewEncapsulation, inject, ChangeDetectorRef, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { finalize } from 'rxjs';
import { latinOnly } from '../validators/latin-only.validator';
import { RegistrationContextService } from '../services/registration-context.service';
import { RegistrationDetailsService, RegistrationDetailsUpdate } from '../services/registration-details.service';
import { JourneyPosition, JourneyScreen, journeyPosition } from '../journey-progress';
import { ReviewDetailsComponent } from './components/review-details/review-details.component';
import { LegalRepresentativeComponent } from './components/legal-representative/legal-representative.component';
import { LearComponent } from './components/lear/lear.component';
import { ContractualDocumentsComponent } from './components/contractual-documents/contractual-documents.component';
import { FormalThankYouComponent } from './components/thank-you/formal-thank-you.component';
import { AppointmentLetter } from './appointment-letter';

export const FORMAL_STEP = {
  REVIEW: 0,
  LEGAL_REP: 1,
  ACCOUNT_ADMIN: 2,
  DOCUMENTS: 3,
  COMPLETED: 4,
} as const;

const LOAD_ERROR = "We couldn't load your registration details. Please try again later.";
const SAVE_ERROR = "We couldn't save your changes. Please try again.";

type EditableDetails = Pick<RegistrationDetailsUpdate, 'firstName' | 'lastName' | 'companyName' | 'streetAddress' | 'city' | 'postalCode'>;

@Component({
  selector: 'app-onboarding-provider-formal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ReviewDetailsComponent,
    LegalRepresentativeComponent,
    LearComponent,
    ContractualDocumentsComponent,
    FormalThankYouComponent,
  ],
  templateUrl: './onboarding-provider-formal.component.html',
  styleUrl: './onboarding-provider-formal.component.css',
  encapsulation: ViewEncapsulation.None
})
export class OnboardingProviderFormalComponent implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private registrationContext = inject(RegistrationContextService);
  private registrationDetails = inject(RegistrationDetailsService);

  readonly Step = FORMAL_STEP;

  currentStep: number = FORMAL_STEP.REVIEW;

  isSubmitting = false;
  submitError = '';

  private readonly qrStep = this.registrationContext.getContext().qrStep;

  progress(screen: JourneyScreen): JourneyPosition {
    return journeyPosition(screen, this.qrStep);
  }

  reviewForm = new FormGroup({
    representative: new FormGroup({
      firstName: new FormControl('', [Validators.required, latinOnly]),
      lastName: new FormControl('', [Validators.required, latinOnly]),
      email: new FormControl(''),
    }),
    company: new FormGroup({
      legalName: new FormControl('', [Validators.required, latinOnly]),
      vatNumber: new FormControl(''),
      country: new FormControl(''),
      city: new FormControl('', [Validators.required, latinOnly]),
      street: new FormControl('', [Validators.required, latinOnly]),
      postalCode: new FormControl('', [Validators.required, latinOnly]),
    }),
  });

  isLoadingDetails = false;
  detailsLoaded = false;
  isSavingDetails = false;
  reviewError = '';
  private savedDetails: EditableDetails | null = null;

  get reviewRepresentativeGroup(): FormGroup {
    return this.reviewForm.get('representative') as FormGroup;
  }

  get reviewCompanyGroup(): FormGroup {
    return this.reviewForm.get('company') as FormGroup;
  }

  formalForm = new FormGroup({
    legalRepresentative: new FormGroup({
      firstName: new FormControl('', [Validators.required, latinOnly]),
      lastName: new FormControl('', [Validators.required, latinOnly]),
      email: new FormControl('', [Validators.required, Validators.email]),
      nationality: new FormControl(''),
      idCardNumber: new FormControl('', [latinOnly]),
    }),
    lear: new FormGroup({
      firstName: new FormControl('', [Validators.required, latinOnly]),
      lastName: new FormControl('', [Validators.required, latinOnly]),
      email: new FormControl('', [Validators.required, Validators.email]),
      nationality: new FormControl(''),
      professionalAddress: new FormControl('', [latinOnly]),
      idCardNumber: new FormControl('', [latinOnly]),
      mobilePhone: new FormControl('', [latinOnly]),
      isAuthorised: new FormControl(false, [Validators.requiredTrue]),
    }),
    contractualDocuments: new FormGroup({
      hasEidasCertificate: new FormControl<boolean | null>(null, [Validators.required]),
    }),
  });

  get legalRepGroup(): FormGroup {
    return this.formalForm.get('legalRepresentative') as FormGroup;
  }

  get learGroup(): FormGroup {
    return this.formalForm.get('lear') as FormGroup;
  }

  get contractualGroup(): FormGroup {
    return this.formalForm.get('contractualDocuments') as FormGroup;
  }

  legalRepIsRegistrant = new FormControl<boolean | null>(null);
  learIsRegistrant = new FormControl<boolean | null>(null);

  goNext(): void {
    this.currentStep++;
  }

  goBack(): void {
    if (this.isSubmitting) {
      return;
    }
    this.currentStep--;
  }

  ngOnInit(): void {
    this.loadDetails();
  }

  private loadDetails(): void {
    const { email, code } = this.registrationContext.getContext();
    this.isLoadingDetails = true;
    this.reviewError = '';

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    });

    this.http.post<any>('/api/verify-code', { email, code }, { headers })
      .pipe(finalize(() => {
        this.isLoadingDetails = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res: any) => {
          const d = res?.data;
          if (res && res.success === true && d && typeof d === 'object' && !Array.isArray(d)) {
            this.reviewForm.patchValue({
              representative: {
                firstName: d.firstName || '',
                lastName: d.lastName || '',
                email: d.email || email,
              },
              company: {
                legalName: d.companyName || '',
                vatNumber: d.vatId || '',
                country: d.country || '',
                city: d.city || '',
                street: d.streetAddress || '',
                postalCode: d.postalCode || '',
              },
            });
            this.savedDetails = this.editedDetails();
            this.detailsLoaded = true;
          } else {
            this.reviewError = res && res.success === false && res.message ? res.message : LOAD_ERROR;
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.reviewError = err.error?.message || LOAD_ERROR;
          this.cdr.detectChanges();
        }
      });
  }

  private editedDetails(): EditableDetails {
    const rep = this.reviewRepresentativeGroup.value;
    const company = this.reviewCompanyGroup.value;
    return {
      firstName: rep.firstName ?? '',
      lastName: rep.lastName ?? '',
      companyName: company.legalName ?? '',
      streetAddress: company.street ?? '',
      city: company.city ?? '',
      postalCode: company.postalCode ?? '',
    };
  }

  confirmDetails(): void {
    if (!this.detailsLoaded || this.isSavingDetails || this.reviewForm.invalid) {
      return;
    }
    const edited = this.editedDetails();
    const saved = this.savedDetails;
    const changed = !saved || (Object.keys(edited) as (keyof EditableDetails)[]).some((k) => edited[k] !== saved[k]);
    if (!changed) {
      this.currentStep = FORMAL_STEP.LEGAL_REP;
      return;
    }

    const context = this.registrationContext.getContext();
    this.isSavingDetails = true;
    this.reviewError = '';

    this.registrationDetails.update({ email: context.email, code: context.code, vatId: context.vatId, ...edited })
      .pipe(finalize(() => {
        this.isSavingDetails = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res) => {
          if (res && res.success === true) {
            this.savedDetails = edited;
            this.registrationContext.setContext({ firstName: edited.firstName, lastName: edited.lastName });
            this.currentStep = FORMAL_STEP.LEGAL_REP;
          } else {
            this.reviewError = res?.message || SAVE_ERROR;
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.reviewError = err?.error?.message || SAVE_ERROR;
          this.cdr.detectChanges();
        }
      });
  }

  private registrant() {
    const { firstName, lastName, email } = this.registrationContext.getContext();
    return { firstName, lastName, email };
  }

  private legalRepValue() {
    return this.legalRepIsRegistrant.value === true
      ? { ...this.registrant(), nationality: '', idCardNumber: '' }
      : this.legalRepGroup.value;
  }

  private learValue() {
    return this.learIsRegistrant.value === true
      ? { ...this.registrant(), nationality: '', professionalAddress: '', idCardNumber: '', mobilePhone: '' }
      : this.learGroup.value;
  }

  readonly appointmentLetter = (): AppointmentLetter => {
    const legalRep = this.legalRepValue();
    const lear = this.learValue();
    const company = this.reviewCompanyGroup.value;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const address = [company.street, company.postalCode, company.city].every((v) => !!v?.trim());
    return {
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      legalRep: { name: legalRep.firstName ?? '', surname: legalRep.lastName ?? '', idNumber: legalRep.idCardNumber ?? '', email: legalRep.email ?? '' },
      company: {
        legalName: company.legalName ?? '',
        registeredAddress: address ? `${company.street}, ${company.postalCode} - ${company.city}, ${company.country ?? ''}` : '',
        countryCode: company.country ?? '',
        taxId: company.vatNumber ?? '',
      },
      accountAdmin: { name: lear.firstName ?? '', surname: lear.lastName ?? '', idNumber: lear.idCardNumber ?? '', postalAddress: lear.professionalAddress ?? '', email: lear.email ?? '' },
    };
  };

  onComplete(): void {
    if (this.isSubmitting) {
      return;
    }
    this.isSubmitting = true;
    this.submitError = '';

    const context = this.registrationContext.getContext();
    const legalRep = this.legalRepValue();
    const lear = this.learValue();

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    });

    const body = {
      vatId: context.vatId,
      email: context.email,
      code: context.code,
      lr_first_name: legalRep.firstName,
      lr_last_name: legalRep.lastName,
      lr_email: legalRep.email,
      lr_country: legalRep.nationality,
      lr_id_card: legalRep.idCardNumber,
      lear_first_name: lear.firstName,
      lear_last_name: lear.lastName,
      lear_email: lear.email,
      lear_country: lear.nationality,
      lear_address: lear.professionalAddress,
      lear_id_card: lear.idCardNumber,
      lear_mobile_number: lear.mobilePhone,
    };

    this.http.post<any>('/api/representatives', body, { headers })
      .pipe(finalize(() => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res: any) => {
          if (res && res.success === true) {
            this.registrationContext.clearContext();
            this.currentStep = FORMAL_STEP.COMPLETED;
          } else {
            this.submitError = res?.message || 'Submission failed. Please try again.';
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.submitError = err.error?.message || 'An error occurred. Please try again.';
          this.cdr.detectChanges();
        }
      });
  }
}

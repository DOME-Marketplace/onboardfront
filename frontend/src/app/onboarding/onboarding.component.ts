import { Component, ViewEncapsulation, inject, ChangeDetectorRef } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { latinOnly } from './validators/latin-only.validator';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { finalize } from 'rxjs';
import { LandingComponent } from './components/landing/landing.component';
import { RepresentativeComponent } from './components/representative/representative.component';
import { CompanyInfoComponent, WORLD_COUNTRIES } from './components/company-info/company-info.component';
import { EmailVerificationComponent } from './components/email-verification/email-verification.component';
import { ROLES } from './constants';
import { SuccessComponent } from './components/success/success.component';
import { ProviderQrComponent, isCredentialOfferPage } from './provider/components/qr/provider-qr.component';
import { CUSTOMER_JOURNEY, JourneyPosition, JourneyScreen, journeyPosition } from './journey-progress';

const START_STEP = 0;
const CONTACT_STEP = 2;
const COMPANY_STEP = 4;
const QR_STEP = 5;
const SUCCESS_STEP = 6;

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LandingComponent,
    RepresentativeComponent,
    CompanyInfoComponent,
    EmailVerificationComponent,
    ProviderQrComponent,
    SuccessComponent
  ],
  templateUrl: './onboarding.component.html',
  styleUrl: './onboarding.component.css',
  encapsulation: ViewEncapsulation.None
})
export class OnboardingComponent {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  worldCountries = WORLD_COUNTRIES;
  currentStep = 0;
  showVerificationModal = false;
  showAlreadyRegisteredModal = false;
  showCompanyRegisteredModal = false;
  isValidatingEmail = false;
  emailError = '';
  isVerifyingCode = false;
  verifyError = '';
  isRegistering = false;
  registerError = '';
  verifiedCode = '';
  credentialOfferPage = '';
  private registeredRequest = '';

  onboardingForm = new FormGroup({
    isCompany: new FormControl(false, [Validators.requiredTrue]),
    acceptTerms: new FormControl(false, [Validators.requiredTrue]),
    representative: new FormGroup({
      firstName: new FormControl('', [Validators.required, latinOnly]),
      lastName: new FormControl('', [Validators.required, latinOnly]),
      email: new FormControl('', [Validators.required, Validators.email]),
      isAuthorised: new FormControl(false, [Validators.requiredTrue]),
    }),
    company: new FormGroup({
      legalName: new FormControl('', [Validators.required, latinOnly]),
      vatNumber: new FormControl('', [Validators.required, latinOnly]),
      country: new FormControl('', [Validators.required]),
      city: new FormControl('', [Validators.required, latinOnly]),
      street: new FormControl('', [Validators.required, latinOnly]),
      postalCode: new FormControl('', [Validators.required, latinOnly]),
    }),
  });

  get isCompanyControl(): FormControl {
    return this.onboardingForm.get('isCompany') as FormControl;
  }

  get acceptTermsControl(): FormControl {
    return this.onboardingForm.get('acceptTerms') as FormControl;
  }

  get representativeGroup(): FormGroup {
    return this.onboardingForm.get('representative') as FormGroup;
  }

  get companyGroup(): FormGroup {
    return this.onboardingForm.get('company') as FormGroup;
  }

  acceptAndContinue(): void {
    this.isCompanyControl.setValue(true);
    this.acceptTermsControl.setValue(true);
    this.currentStep = CONTACT_STEP;
  }

  backToStart(): void {
    this.currentStep = START_STEP;
  }

  goBackToRepresentative(): void {
    this.verifiedCode = '';
    this.currentStep = 2;
    this.isRegistering = false;
    this.registerError = '';
    this.showCompanyRegisteredModal = false;
    this.showAlreadyRegisteredModal = false;
  }

  progress(screen: JourneyScreen): JourneyPosition {
    const registered = this.currentStep >= QR_STEP;
    return journeyPosition(screen, !registered || isCredentialOfferPage(this.credentialOfferPage), CUSTOMER_JOURNEY);
  }

  get walletReady(): boolean {
    return isCredentialOfferPage(this.credentialOfferPage);
  }

  continueFromQr(): void {
    this.currentStep = SUCCESS_STEP;
  }

  backFromQr(): void {
    this.currentStep = COMPANY_STEP;
  }

  validateEmailAndNext(): void {
    const email = this.representativeGroup.get('email')?.value;
    this.isValidatingEmail = true;
    this.emailError = '';

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    });

    this.http.post<any>('/api/validate-email', { email }, { headers })
      .pipe(finalize(() => {
        this.isValidatingEmail = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res: any) => {
          this.isValidatingEmail = false;
          if (res && res.success === true) {
            if (res.data?.alreadyVerified && res.data?.code) {
              this.onVerify(res.data.code);
            } else {
              this.showVerificationModal = true;
            }
          } else {
            this.emailError = res?.message || 'Failed to validate email. Please try again.';
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.isValidatingEmail = false;
          this.emailError = err.error?.message || 'Failed to validate email. Please try again.';
          this.cdr.detectChanges();
        }
      });
  }

  onEditEmail(): void {
    this.showVerificationModal = false;
    this.verifyError = '';
    this.isValidatingEmail = false;
    this.emailError = '';
  }

  onVerify(code: string): void {
    const email = this.representativeGroup.get('email')?.value;
    this.isVerifyingCode = true;
    this.verifyError = '';

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    });

    this.http.post<any>('/api/verify-code', { email, code }, { headers })
      .subscribe({
        next: (res: any) => {
          this.isVerifyingCode = false;
          if (res && res.success === true) {
            this.verifiedCode = code;
            this.showVerificationModal = false;
            const d = res.data;
            this.companyGroup.patchValue({
              legalName: d?.companyName || '',
              vatNumber: d?.vatId || '',
              country: d?.country || '',
              city: d?.city || '',
              street: d?.streetAddress || '',
              postalCode: d?.postalCode || '',
            });
            this.currentStep = 4;
          } else {
            this.verifyError = res?.message || 'Invalid verification code. Please try again.';
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.isVerifyingCode = false;
          this.verifyError = err.error?.message || 'Invalid verification code. Please try again.';
          this.cdr.detectChanges();
        }
      });
  }

  onResendCode(): void {
    const email = this.representativeGroup.get('email')?.value;
    this.verifyError = '';

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    });

    this.http.post<any>('/api/validate-email', { email, resend: true }, { headers })
      .subscribe({
        next: () => this.cdr.detectChanges(),
        error: (err: any) => {
          this.verifyError = err.error?.message || 'Failed to resend code. Please try again.';
          this.cdr.detectChanges();
        }
      });
  }

  onComplete(): void {
    const rep = this.representativeGroup.value;
    const company = this.companyGroup.value;
    this.isRegistering = true;
    this.registerError = '';

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    });

    const body = {
      firstName: rep.firstName,
      lastName: rep.lastName,
      email: rep.email,
      companyName: company.legalName,
      vatId: company.vatNumber,
      country: company.country,
      city: company.city,
      streetAddress: company.street,
      postalCode: company.postalCode,
      code: this.verifiedCode,
      role: ROLES.BUYER,
    };

    const request = JSON.stringify(body);
    if (request === this.registeredRequest) {
      this.isRegistering = false;
      this.currentStep = isCredentialOfferPage(this.credentialOfferPage) ? QR_STEP : SUCCESS_STEP;
      return;
    }

    this.http.post<any>('/api/register', body, { headers })
      .pipe(finalize(() => {
        this.isRegistering = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res: any) => {
          this.isRegistering = false;
          if (res && res.success === true) {
            this.credentialOfferPage = typeof res.data === 'string' ? res.data : '';
            this.registeredRequest = request;
            this.currentStep = isCredentialOfferPage(this.credentialOfferPage) ? QR_STEP : SUCCESS_STEP;
          } else {
            this.registeredRequest = '';
            this.registerError = res?.message || 'Registration failed. Please try again.';
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.isRegistering = false;
          if (err?.status !== 400 && err?.status !== 409) {
            this.registeredRequest = '';
          }
          const message: string = err.error?.message || '';
          if (message.toLowerCase().includes('email already registered')) {
            this.showAlreadyRegisteredModal = true;
          } else if (message.toLowerCase().includes('company already registered')) {
            this.showCompanyRegisteredModal = true;
          } else {
            this.registerError = message || 'Registration failed. Please try again.';
          }
          this.cdr.detectChanges();
        }
      });
  }
}

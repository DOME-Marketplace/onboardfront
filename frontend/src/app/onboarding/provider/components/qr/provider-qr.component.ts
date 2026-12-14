import { ChangeDetectorRef, Component, EventEmitter, Input, OnDestroy, Output, ViewEncapsulation, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { CredentialOfferQr, buildCredentialOfferQr, readCredentialOfferFromQrPage } from './credential-offer-qr';
import { ProgressBarComponent } from '../../../components/progress-bar/progress-bar.component';
import { JourneyPosition } from '../../../journey-progress';

export const WALLET_SETUP_GUIDE_URL = 'https://knowledgebase.dome-marketplace.eu/books/obtaining-the-verifiable-credentials-during-onboarding';

export function isCredentialOfferPage(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('/qr?');
}

@Component({
  selector: 'app-provider-qr',
  standalone: true,
  imports: [ProgressBarComponent],
  templateUrl: './provider-qr.component.html',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'block h-full overflow-y-auto' }
})
export class ProviderQrComponent implements OnDestroy {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private page = '';
  private request?: Subscription;

  readonly walletSetupGuideUrl = WALLET_SETUP_GUIDE_URL;

  qr: CredentialOfferQr | null = null;

  @Input() set credentialOfferPage(value: string) {
    this.page = isCredentialOfferPage(value) ? value : '';
    this.loadQr();
  }

  @Input({ required: true }) progress!: JourneyPosition;

  @Output() next = new EventEmitter<void>();

  @Output() back = new EventEmitter<void>();

  private loadQr(): void {
    this.request?.unsubscribe();
    this.qr = null;
    if (!this.page) return;
    this.request = this.http.get(this.page, { responseType: 'text' }).subscribe({
      next: (html) => {
        const text = readCredentialOfferFromQrPage(html);
        this.qr = text === null ? null : buildCredentialOfferQr(text);
        this.cdr.detectChanges();
      },
      error: () => { }
    });
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }
}

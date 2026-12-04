import { Component, Input, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { ProgressBarComponent } from '../../../components/progress-bar/progress-bar.component';
import { JourneyPosition } from '../../../journey-progress';

@Component({
  selector: 'app-provider-success',
  standalone: true,
  imports: [ProgressBarComponent],
  templateUrl: './provider-success.component.html',
  styleUrl: './provider-success.component.css',
  encapsulation: ViewEncapsulation.None
})
export class ProviderSuccessComponent {
  @Input({ required: true }) progress!: JourneyPosition;

  constructor(private router: Router) {}

  completeOnboarding(): void {
    this.router.navigate(['/onboard-provider']);
  }

  loginToMarketplace(): void {
    window.location.href = 'https://dome-marketplace-sbx.org/';
  }
}

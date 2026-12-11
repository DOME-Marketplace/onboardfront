import { Component, ViewEncapsulation } from '@angular/core';
import { EndingCardComponent } from '../../../components/ending-card/ending-card.component';

@Component({
  selector: 'app-formal-thank-you',
  standalone: true,
  imports: [EndingCardComponent],
  templateUrl: './formal-thank-you.component.html',
  styleUrl: './formal-thank-you.component.css',
  encapsulation: ViewEncapsulation.None
})
export class FormalThankYouComponent {
  logIntoDome(): void {
    window.location.href = 'https://dome-marketplace-sbx.org/';
  }
}

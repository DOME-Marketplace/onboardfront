import { Component, ViewEncapsulation } from '@angular/core';
import { EndingCardComponent } from '../ending-card/ending-card.component';

@Component({
  selector: 'app-success',
  standalone: true,
  imports: [EndingCardComponent],
  templateUrl: './success.component.html',
  styleUrl: './success.component.css',
  encapsulation: ViewEncapsulation.None
})
export class SuccessComponent {
  goHome(): void {
    window.location.href = 'https://dome-marketplace-sbx.org/';
  }
}

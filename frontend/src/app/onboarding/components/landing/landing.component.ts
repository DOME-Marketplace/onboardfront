import { Component, ViewEncapsulation, EventEmitter, Output } from '@angular/core';
import { StepFooterComponent } from '../step-footer/step-footer.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [StepFooterComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
  encapsulation: ViewEncapsulation.None
})
export class LandingComponent {
  @Output() next = new EventEmitter<void>();
}

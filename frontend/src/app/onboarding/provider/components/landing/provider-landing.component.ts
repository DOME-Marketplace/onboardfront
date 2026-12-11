import { Component, ViewEncapsulation, EventEmitter, Output } from '@angular/core';
import { StepFooterComponent } from '../../../components/step-footer/step-footer.component';

@Component({
  selector: 'app-provider-landing',
  standalone: true,
  imports: [StepFooterComponent],
  templateUrl: './provider-landing.component.html',
  encapsulation: ViewEncapsulation.None,
  styles: [`:host { display: block; height: 100%; overflow-y: auto; }`]
})
export class ProviderLandingComponent {
  @Output() next = new EventEmitter<void>();
}

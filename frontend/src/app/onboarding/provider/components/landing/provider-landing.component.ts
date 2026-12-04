import { Component, ViewEncapsulation, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-provider-landing',
  standalone: true,
  templateUrl: './provider-landing.component.html',
  encapsulation: ViewEncapsulation.None,
  styles: [`:host { display: block; height: 100%; overflow-y: auto; }`]
})
export class ProviderLandingComponent {
  @Output() next = new EventEmitter<void>();
}

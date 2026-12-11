import { Component, EventEmitter, Input, Output, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-ending-card',
  standalone: true,
  templateUrl: './ending-card.component.html',
  styleUrl: './ending-card.component.css',
  encapsulation: ViewEncapsulation.None
})
export class EndingCardComponent {
  @Input({ required: true }) item!: string;
  @Input({ required: true }) status!: string;
  @Input() done = false;
  @Input({ required: true }) heading!: string;
  @Input() thanks = '';
  @Input({ required: true }) actionLabel!: string;
  @Output() action = new EventEmitter<void>();
}

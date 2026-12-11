import { Component, ViewEncapsulation, EventEmitter, Input, Output, ChangeDetectorRef, inject } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { ProgressBarComponent } from '../../../components/progress-bar/progress-bar.component';
import { StepFooterComponent } from '../../../components/step-footer/step-footer.component';
import { JourneyPosition } from '../../../journey-progress';
import { ContractualDocumentsUploadService } from '../../../services/contractual-documents-upload.service';
import { AppointmentLetter, buildAppointmentLetterPdf, isAppointmentLetterComplete } from '../../appointment-letter';

export const UPLOAD_SUPPORTED = false;

@Component({
  selector: 'app-contractual-documents',
  standalone: true,
  imports: [ReactiveFormsModule, NgClass, ProgressBarComponent, StepFooterComponent],
  templateUrl: './contractual-documents.component.html',
  styleUrl: './contractual-documents.component.css',
  encapsulation: ViewEncapsulation.None
})
export class ContractualDocumentsComponent {
  @Input() formGroup!: FormGroup;
  @Input({ required: true }) progress!: JourneyPosition;
  @Input({ required: true }) appointmentLetter!: () => AppointmentLetter;
  @Output() complete = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();

  private uploadService = inject(ContractualDocumentsUploadService);
  private cdr = inject(ChangeDetectorRef);

  readonly uploadSupported = UPLOAD_SUPPORTED;
  isDragging = false;
  uploadedFiles: File[] = [];
  appointmentError = '';

  get hasEidas(): boolean | null {
    return this.formGroup.get('hasEidasCertificate')?.value;
  }

  async downloadLearAppointment(): Promise<void> {
    const letter = this.appointmentLetter();
    this.appointmentError = isAppointmentLetterComplete(letter) ? '' : 'Some required details are missing. Go back and complete them to download the appointment.';
    if (this.appointmentError) {
      return;
    }
    const url = URL.createObjectURL(await buildAppointmentLetterPdf(letter));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'account_admin_appointment_letter.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url));
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(): void {
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    const files = event.dataTransfer?.files;
    if (files) {
      this.addFiles(files);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.addFiles(input.files);
      input.value = '';
    }
  }

  removeFile(index: number): void {
    this.uploadedFiles.splice(index, 1);
  }

  onComplete(): void {
    if (this.formGroup.get('hasEidasCertificate')?.value === null) {
      this.formGroup.get('hasEidasCertificate')?.markAsTouched();
      return;
    }
    this.complete.emit();
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  private readonly allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  private addFiles(fileList: FileList): void {
    const filtered = Array.from(fileList).filter(f => this.allowedTypes.includes(f.type));
    if (filtered.length === 0) {
      return;
    }
    this.uploadService.upload(filtered).subscribe(() => {
      this.uploadedFiles.push(...filtered);
      this.cdr.markForCheck();
    });
  }
}

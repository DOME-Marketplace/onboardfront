import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ContractualDocumentsUploadService {
  upload(files: File[]): Observable<void> {
    void files;
    return of(undefined);
  }
}

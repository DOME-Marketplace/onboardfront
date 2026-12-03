import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export interface RegistrationDetailsUpdate {
  email: string;
  code: string;
  vatId: string;
  firstName: string;
  lastName: string;
  companyName: string;
  streetAddress: string;
  city: string;
  postalCode: string;
}

export interface RegistrationDetailsResponse {
  success: boolean;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class RegistrationDetailsService {
  update(body: RegistrationDetailsUpdate): Observable<RegistrationDetailsResponse> {
    void body;
    return of({ success: true });
  }
}

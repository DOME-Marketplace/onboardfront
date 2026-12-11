export type JourneyScreen =
  | 'register'
  | 'contact'
  | 'company'
  | 'qr'
  | 'registered'
  | 'review'
  | 'legalRepresentative'
  | 'accountAdmin'
  | 'contractualDocuments';

export const JOURNEY: ReadonlyArray<{ screen: JourneyScreen; label: string; counted: boolean }> = [
  { screen: 'register', label: 'Terms and Conditions', counted: false },
  { screen: 'contact', label: 'Your contact details', counted: true },
  { screen: 'company', label: 'Company information', counted: true },
  { screen: 'qr', label: 'DOME wallet', counted: true },
  { screen: 'registered', label: 'Registration complete', counted: false },
  { screen: 'review', label: 'Review details', counted: true },
  { screen: 'legalRepresentative', label: 'Legal representative', counted: true },
  { screen: 'accountAdmin', label: 'Account Admin', counted: true },
  { screen: 'contractualDocuments', label: 'Contractual documents', counted: true },
];

export const CUSTOMER_JOURNEY: typeof JOURNEY = [
  { screen: 'contact', label: 'Company representative', counted: true },
  { screen: 'company', label: 'Company information', counted: true },
  { screen: 'qr', label: 'DOME wallet', counted: true },
];

export interface JourneyPosition {
  step: number;
  total: number;
  label: string;
  counted: boolean;
}

export function journeyPosition(screen: JourneyScreen, withQrStep: boolean, journey = JOURNEY): JourneyPosition {
  const screens = journey.filter((s) => withQrStep || s.screen !== 'qr');
  const index = screens.findIndex((s) => s.screen === screen);
  if (index < 0) {
    throw new Error(`"${screen}" is not on the journey${withQrStep ? '' : ' without the QR step'}`);
  }
  const { label, counted } = screens[index];
  const step = screens.slice(0, index + 1).filter((s) => s.counted).length;
  const total = screens.filter((s) => s.counted).length;
  return { step, total, label, counted };
}

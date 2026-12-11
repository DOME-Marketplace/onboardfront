import type { PDFFont } from 'pdf-lib';

export interface AppointmentLetter {
  date: string;
  legalRep: { name: string; surname: string; idNumber: string; email: string };
  company: { legalName: string; registeredAddress: string; countryCode: string; taxId: string };
  accountAdmin: { name: string; surname: string; idNumber: string; postalAddress: string; email: string };
}

interface Slot { x: number; y: number; width: number }
interface Box { x: number; y: number; width: number; height: number }
interface Field { page: number; value: string; slots: Slot[]; dense?: Slot[]; cover?: Box[] }

const TEMPLATE = 'CSP Account administrator appointment Form v.March 2026.pdf';
const FONT = 'assets/fonts/NotoSans-Regular.ttf';
const SIZE = 11;
const MIN_SIZE = 6;
const DENSE_SIZE = 7;
const DENSE_MIN_SIZE = 4;

const cell = (page: number, value: string, x: number, right: number, top: number, y: number): Field => ({
  page,
  value,
  slots: [{ x, y, width: right - x }],
  dense: [{ x, y: top + 8.6, width: right - x }, { x, y: top + 16.4, width: right - x }],
});

export function isAppointmentLetterComplete(l: AppointmentLetter): boolean {
  return [l.legalRep.name, l.legalRep.surname, l.legalRep.email, l.company.legalName, l.company.registeredAddress,
    l.accountAdmin.name, l.accountAdmin.surname, l.accountAdmin.email].every((v) => !!v?.trim());
}

function fields(l: AppointmentLetter): Field[] {
  const legalRep = `${l.legalRep.name} ${l.legalRep.surname}`;
  const admin = `${l.accountAdmin.name} ${l.accountAdmin.surname}`;
  return [
    { page: 0, value: l.date, slots: [{ x: 111.41, y: 437.61, width: 165 }], cover: [{ x: 110.5, y: 428.6, width: 167.5, height: 12.6 }] },
    cell(0, l.legalRep.name, 253.72, 504.5, 507, 523.79),
    cell(0, l.legalRep.surname, 253.72, 504.5, 527, 543.71),
    cell(0, l.legalRep.idNumber, 253.72, 504.5, 547, 563.66),
    cell(0, l.legalRep.email, 253.72, 504.5, 566.75, 583.58),
    cell(0, l.company.legalName, 253.72, 504.5, 657.5, 674.32),
    cell(0, l.company.registeredAddress, 253.72, 504.5, 677.5, 694.24),
    cell(1, l.company.countryCode, 253.72, 504.5, 92.5, 109.19),
    cell(1, l.company.taxId, 253.72, 504.5, 112.25, 129.14),
    cell(1, l.accountAdmin.name, 225.22, 498, 317.25, 333.91),
    cell(1, l.accountAdmin.surname, 225.22, 498, 337, 353.83),
    cell(1, l.accountAdmin.idNumber, 225.22, 498, 357, 373.75),
    { page: 1, value: l.accountAdmin.postalAddress, slots: [{ x: 225.22, y: 393.69, width: 272.78 }, { x: 225.22, y: 407.13, width: 272.78 }] },
    cell(1, l.accountAdmin.email, 225.22, 498, 410.5, 427.05),
    {
      page: 2,
      value: legalRep,
      slots: [{ x: 176.23, y: 508.43, width: 81.5 }, { x: 84.98, y: 521.87, width: 172.75 }, { x: 84.98, y: 535.31, width: 172.75 }],
      cover: [{ x: 175.7, y: 499.6, width: 82.6, height: 12.8 }, { x: 84.4, y: 512.4, width: 173.9, height: 26.6 }],
    },
    {
      page: 2,
      value: admin,
      slots: [{ x: 374.54, y: 527.87, width: 136 }, { x: 296.04, y: 541.31, width: 214.5 }],
      cover: [{ x: 374, y: 519.1, width: 137.5, height: 12.6 }, { x: 295.5, y: 532.6, width: 126.5, height: 12.6 }],
    },
  ];
}

function wrap(font: PDFFont, text: string, size: number, slots: Slot[]): string[] | null {
  const lines: string[] = [];
  let line = '';
  const tokens = text.split(/\s+/).filter((w) => w).flatMap((w) => w.split(/(?<=-)/).map((t, i) => (i ? t : ` ${t}`)));
  for (const token of tokens) {
    const next = line ? line + token : token.trimStart();
    if ((line || lines.length < slots.length - 1) && font.widthOfTextAtSize(next, size) > slots[lines.length].width) {
      lines.push(line);
      if (lines.length === slots.length) return null;
      line = token.trimStart();
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.every((t, i) => font.widthOfTextAtSize(t, size) <= slots[i].width) ? lines : null;
}

function fit(font: PDFFont, value: string, f: Field): { size: number; slots: Slot[]; lines: string[] } {
  const tries: [Slot[], number, number][] = [[f.slots, SIZE, MIN_SIZE]];
  if (f.dense) tries.push([f.dense, DENSE_SIZE, DENSE_MIN_SIZE]);
  for (const [slots, max, min] of tries) {
    for (let size = max; size >= min; size -= 0.25) {
      const lines = wrap(font, value, size, slots);
      if (lines) return { size, slots, lines };
    }
  }
  const [slots, , min] = tries[tries.length - 1];
  return { size: Math.min(min, slots[0].width / font.widthOfTextAtSize(value, 1)), slots, lines: [value] };
}

async function load(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.arrayBuffer();
}

export async function buildAppointmentLetterPdf(l: AppointmentLetter): Promise<Blob> {
  const [{ PDFDocument, rgb }, { default: fontkit }, template, fontBytes] = await Promise.all([
    import('pdf-lib'),
    import('@pdf-lib/fontkit'),
    load(TEMPLATE),
    load(FONT),
  ]);
  const doc = await PDFDocument.load(template);
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const pages = doc.getPages();
  for (const f of fields(l)) {
    const page = pages[f.page];
    const h = page.getHeight();
    for (const b of f.cover ?? []) {
      page.drawRectangle({ x: b.x, y: h - b.y - b.height, width: b.width, height: b.height, color: rgb(1, 1, 1) });
    }
    const value = f.value.trim();
    if (!value) continue;
    const { size, slots, lines } = fit(font, value, f);
    lines.forEach((text, i) => {
      if (text) page.drawText(text, { x: slots[i].x, y: h - slots[i].y, size, font, color: rgb(0, 0, 0) });
    });
  }
  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

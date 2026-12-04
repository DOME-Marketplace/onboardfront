import qrcode from 'qrcode-generator';

const STRING_LITERAL = /("(?:[^"\\\r\n\u2028\u2029]|\\[\s\S])*"|'(?:[^'\\\r\n\u2028\u2029]|\\[\s\S])*')/.source;
const UPSTREAM_QR_SCRIPT = new RegExp(
  '^\\s*window\\.addEventListener\\(\\s*\'load\'\\s*,\\s*\\(\\)\\s*=>\\s*\\{' +
  '\\s*const\\s+qrContainer\\s*=\\s*document\\.getElementById\\(\\s*\'qrcode\'\\s*\\)\\s*;' +
  '\\s*qrCodeInstance\\s*=\\s*new\\s+QRCode\\(\\s*qrContainer\\s*,\\s*\\{' +
  '\\s*text\\s*:\\s*' + STRING_LITERAL + '\\s*,' +
  '\\s*width\\s*:\\s*\\d+\\s*,\\s*height\\s*:\\s*\\d+\\s*,' +
  '\\s*colorDark\\s*:\\s*"#[0-9a-fA-F]{3,8}"\\s*,\\s*colorLight\\s*:\\s*"#[0-9a-fA-F]{3,8}"\\s*,' +
  '\\s*correctLevel\\s*:\\s*QRCode\\.CorrectLevel\\.M\\s*\\}\\s*\\)\\s*;' +
  '\\s*\\}\\s*\\)\\s*;?\\s*$'
);

function tagAt(lower: string, tag: string, from: number): number {
  let at = lower.indexOf(tag, from);
  while (at >= 0 && !/[\s/>]/.test(lower[at + tag.length] ?? '')) at = lower.indexOf(tag, at + tag.length);
  return at;
}

function inlineScriptBodies(html: string): string[] | null {
  const lower = html.toLowerCase();
  const bodies: string[] = [];
  let i = 0;
  while (i < lower.length) {
    const comment = lower.indexOf('<!--', i);
    const script = tagAt(lower, '<script', i);
    if (script < 0) break;
    if (comment >= 0 && comment < script) {
      const quick = lower.startsWith('>', comment + 4) ? comment + 5 : lower.startsWith('->', comment + 4) ? comment + 6 : -1;
      const close = lower.indexOf('-->', comment + 4);
      if (quick < 0 && close < 0) break;
      i = quick >= 0 ? quick : close + 3;
      continue;
    }
    const open = lower.indexOf('>', script);
    const close = open < 0 ? -1 : tagAt(lower, '</script', open);
    if (close < 0) return null;
    if (!/\bsrc\s*=/.test(lower.slice(script + 7, open))) bodies.push(html.slice(open + 1, close));
    i = close + 8;
  }
  return bodies;
}

export function readCredentialOfferFromQrPage(html: string): string | null {
  const withQr = (inlineScriptBodies(html) ?? []).filter((body) => body.includes('QRCode'));
  if (withQr.length !== 1) return null;
  const match = UPSTREAM_QR_SCRIPT.exec(withQr[0]);
  const text = match ? decodeJsStringLiteral(match[1]) : null;
  return text ? text : null;
}

export function decodeJsStringLiteral(literal: string): string | null {
  const body = literal.slice(1, -1);
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c !== '\\') { out += c; continue; }
    const e = body[++i];
    switch (e) {
      case 'n': out += '\n'; break;
      case 'r': out += '\r'; break;
      case 't': out += '\t'; break;
      case 'b': out += '\b'; break;
      case 'f': out += '\f'; break;
      case 'v': out += '\v'; break;
      case '0':
        if (/[0-9]/.test(body[i + 1] ?? '')) return null;
        out += '\0';
        break;
      case 'x': {
        const hex = body.slice(i + 1, i + 3);
        if (!/^[0-9a-fA-F]{2}$/.test(hex)) return null;
        out += String.fromCharCode(parseInt(hex, 16));
        i += 2;
        break;
      }
      case 'u': {
        let hex: string;
        if (body[i + 1] === '{') {
          const end = body.indexOf('}', i + 2);
          hex = end < 0 ? '' : body.slice(i + 2, end);
          if (!/^[0-9a-fA-F]{1,6}$/.test(hex) || parseInt(hex, 16) > 0x10ffff) return null;
          i = end;
        } else {
          hex = body.slice(i + 1, i + 5);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) return null;
          i += 4;
        }
        out += String.fromCodePoint(parseInt(hex, 16));
        break;
      }
      case '\r':
        if (body[i + 1] === '\n') i++;
        break;
      case '\n': case '\u2028': case '\u2029':
        break;
      default:
        if (e === undefined || /[1-9]/.test(e)) return null;
        out += e;
    }
  }
  return out;
}

export interface CredentialOfferQr {
  size: number;
  path: string;
}

const MAX_QR_BYTES = 2331;
const UPSTREAM_M_CAPACITY = [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666,
  711, 779, 857, 911, 997, 1059, 1125, 1190, 1264, 1370, 1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331];

export function upstreamQrVersion(text: string): number | null {
  let estimate: number;
  try {
    const counted = encodeURI(text).replace(/%[0-9a-fA-F]{2}/g, 'a');
    estimate = counted.length + (counted.length !== Number(text) ? 3 : 0);
  } catch {
    return null;
  }
  const version = UPSTREAM_M_CAPACITY.findIndex((capacity) => capacity >= estimate) + 1;
  return version > 0 ? version : null;
}

export function upstreamQrBytes(text: string): number[] {
  const out: number[] = [];
  const b: number[] = [];
  for (let d = 0; d < text.length; d++) {
    const f = text.charCodeAt(d);
    if (f > 65536) {
      b[0] = 240 | (1835008 & f) >>> 18; b[1] = 128 | (258048 & f) >>> 12; b[2] = 128 | (4032 & f) >>> 6; b[3] = 128 | 63 & f;
    } else if (f > 2048) {
      b[0] = 224 | (61440 & f) >>> 12; b[1] = 128 | (4032 & f) >>> 6; b[2] = 128 | 63 & f;
    } else if (f > 128) {
      b[0] = 192 | (1984 & f) >>> 6; b[1] = 128 | 63 & f;
    } else {
      b[0] = f;
    }
    out.push(...b);
  }
  if (out.length !== text.length) out.unshift(239, 187, 191);
  return out;
}

export function buildCredentialOfferQr(text: string): CredentialOfferQr | null {
  if (!text) return null;
  const version = upstreamQrVersion(text);
  const bytes = upstreamQrBytes(text);
  if (version === null || bytes.length > MAX_QR_BYTES) return null;
  const qr = qrcode(version as Parameters<typeof qrcode>[0], 'M');
  try {
    qr.addData(String.fromCharCode(...bytes), 'Byte');
    qr.make();
  } catch {
    return null;
  }
  const size = qr.getModuleCount();
  let path = '';
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; ) {
      if (!qr.isDark(row, col)) { col++; continue; }
      let run = 1;
      while (col + run < size && qr.isDark(row, col + run)) run++;
      path += `M${col} ${row}h${run}v1h-${run}z`;
      col += run;
    }
  }
  return { size, path };
}

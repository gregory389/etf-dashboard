// Zahlen, Geld und Datum auf Deutsch (Schweiz): Tausendertrennung mit Apostroph, Dezimalkomma.
// Beispiel: 1’234,56. Datum dd.mm.yyyy, Zeit in Europe/Zurich.
import type { AnyCurrency } from '../types';

export const TZ = 'Europe/Zurich';
const THIN = '’';
const MINUS = '−';

export function fmtNum(x: number | null | undefined, decimals = 2): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return 'n. v.';
  const neg = x < 0;
  const fixed = Math.abs(x).toFixed(decimals);
  const [int, frac] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, THIN);
  const isZero = Number(fixed) === 0;
  return (neg && !isZero ? MINUS : '') + grouped + (frac ? ',' + frac : '');
}

/** Prozent aus einem Anteil (0.05 = 5 %). sign: Plus-Zeichen bei positiven Werten. */
export function fmtPct(x: number | null | undefined, decimals = 1, sign = true): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return 'n. v.';
  const s = fmtNum(x * 100, decimals);
  return (sign && x > 0 && Number((x * 100).toFixed(decimals)) !== 0 ? '+' : '') + s + ' %';
}

export function currencySymbol(c: AnyCurrency | string): string {
  return c === 'GBp' ? 'GBX' : c;
}

export function fmtMoney(x: number | null | undefined, cur: AnyCurrency | string, decimals = 2): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return 'n. v.';
  return `${currencySymbol(cur)} ${fmtNum(x, decimals)}`;
}

/** Kompakte Beträge: 1,2 Mio., 3,4 Mrd. */
export function fmtCompact(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return 'n. v.';
  const a = Math.abs(x);
  if (a >= 1e9) return fmtNum(x / 1e9, 1) + ' Mrd.';
  if (a >= 1e6) return fmtNum(x / 1e6, 1) + ' Mio.';
  if (a >= 1e4) return fmtNum(x / 1e3, 1) + ' Tsd.';
  return fmtNum(x, 0);
}

function parts(d: Date, opts: Intl.DateTimeFormatOptions): Record<string, string> {
  return Object.fromEntries(
    new Intl.DateTimeFormat('de-CH', { timeZone: TZ, ...opts }).formatToParts(d).map((p) => [p.type, p.value]),
  );
}

function toDate(v: string | Date): Date | null {
  if (v instanceof Date) return v;
  // Reines Datum als Kalendertag behandeln (Mittag UTC, damit keine Zeitzone den Tag verschiebt)
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T12:00:00Z') : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDate(v: string | Date | null | undefined): string {
  if (!v) return 'n. v.';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-');
    return `${d}.${m}.${y}`;
  }
  const d = toDate(v);
  if (!d) return 'n. v.';
  const p = parts(d, { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${p.day}.${p.month}.${p.year}`;
}

export function fmtTime(v: string | Date | null | undefined): string {
  if (!v) return 'n. v.';
  const d = toDate(v);
  if (!d) return 'n. v.';
  const p = parts(d, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${p.hour}:${p.minute}`;
}

export function fmtDateTime(v: string | Date | null | undefined): string {
  if (!v) return 'n. v.';
  return `${fmtDate(v)}, ${fmtTime(v)} Uhr`;
}

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** 'YYYY-MM' oder 'YYYY-MM-DD' zu 'Mär 2026' */
export function fmtMonth(ym: string, long = false): string {
  const [y, m] = ym.split('-');
  return `${(long ? MONTHS_LONG : MONTHS)[Number(m) - 1]} ${y}`;
}

export function monthName(m: number, long = false): string {
  return (long ? MONTHS_LONG : MONTHS)[m - 1] ?? '';
}

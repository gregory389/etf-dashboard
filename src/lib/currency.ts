// Umrechnung über die fx-Reihen. Ein fx-Wert ist "Einheiten Fremdwährung pro 1 EUR".
import type { AnyCurrency, Currency, Point, Series } from '../types';

export type FxTable = Record<string, Series>;
export const CURRENCIES: Currency[] = ['EUR', 'CHF', 'USD'];

/** Pence (GBp) werden als GBP / 100 behandelt. */
function normalize(cur: AnyCurrency | string): { cur: string; factor: number } {
  if (cur === 'GBp' || cur === 'GBX') return { cur: 'GBP', factor: 0.01 };
  return { cur, factor: 1 };
}

/** Letzter bekannter Wert am oder vor dem Datum (binäre Suche). */
export function valueAt(points: Point[], date: string): number | null {
  if (!points.length || date < points[0].d.slice(0, 10)) return null;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid].d.slice(0, 10) <= date) lo = mid;
    else hi = mid - 1;
  }
  return points[lo].c;
}

/** Kurs pro 1 EUR für eine Währung an einem Datum; EUR ist immer 1. */
export function perEur(fx: FxTable, cur: string, date: string): number | null {
  if (cur === 'EUR') return 1;
  const s = fx[cur];
  if (!s || !s.daily.length) return null;
  return valueAt(s.daily, date) ?? s.daily[0].c; // vor Beginn der Reihe: ältester Wert
}

export function canConvert(fx: FxTable, from: AnyCurrency | string, to: AnyCurrency | string): boolean {
  const a = normalize(from).cur;
  const b = normalize(to).cur;
  if (a === b) return true;
  return (a === 'EUR' || !!fx[a]?.daily.length) && (b === 'EUR' || !!fx[b]?.daily.length);
}

/** Rechnet einen Betrag am Datum um. null, wenn ein Kurs fehlt. */
export function convert(value: number, from: AnyCurrency | string, to: AnyCurrency | string, date: string, fx: FxTable): number | null {
  const f = normalize(from);
  const t = normalize(to);
  const v = value * f.factor;
  if (f.cur === t.cur) return v / t.factor;
  const a = perEur(fx, f.cur, date);
  const b = perEur(fx, t.cur, date);
  if (a === null || b === null || a <= 0) return null;
  return ((v / a) * b) / t.factor;
}

/** Rechnet eine ganze Kursreihe um. Punkte ohne Kurs fallen weg. */
export function convertPoints(points: Point[], from: AnyCurrency | string, to: AnyCurrency | string, fx: FxTable): Point[] {
  if (normalize(from).cur === normalize(to).cur && normalize(from).factor === normalize(to).factor) return points;
  const out: Point[] = [];
  for (const p of points) {
    const c = convert(p.c, from, to, p.d.slice(0, 10), fx);
    if (c !== null) out.push({ d: p.d, c });
  }
  return out;
}

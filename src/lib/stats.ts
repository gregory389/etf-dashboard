// Statistik auf Kursreihen. Alle Renditen als Anteil (0.05 = 5 %).
import type { Point } from '../types';
import { valueAt } from './currency';

export type RangeKey = '1M' | '3M' | '6M' | 'YTD' | '1J' | '3J' | '5J' | 'MAX';
export const RANGES: { key: RangeKey; label: string }[] = [
  { key: '1M', label: '1 M' },
  { key: '3M', label: '3 M' },
  { key: '6M', label: '6 M' },
  { key: 'YTD', label: 'lfd. Jahr' },
  { key: '1J', label: '1 J' },
  { key: '3J', label: '3 J' },
  { key: '5J', label: '5 J' },
  { key: 'MAX', label: 'Max' },
];

const dayOf = (d: string) => d.slice(0, 10);

/** Datum minus Monate, als YYYY-MM-DD (Monatsende wird gekappt, z. B. 31.03. minus 1 M = 28./29.02.). */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = dayOf(date).split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** Startdatum eines Zeitraums relativ zum letzten Datum. */
export function rangeStart(lastDate: string, range: RangeKey): string | null {
  switch (range) {
    case '1M': return addMonths(lastDate, -1);
    case '3M': return addMonths(lastDate, -3);
    case '6M': return addMonths(lastDate, -6);
    case 'YTD': return `${Number(dayOf(lastDate).slice(0, 4)) - 1}-12-31`;
    case '1J': return addMonths(lastDate, -12);
    case '3J': return addMonths(lastDate, -36);
    case '5J': return addMonths(lastDate, -60);
    case 'MAX': return null;
  }
}

/**
 * Ausschnitt ab einem Datum. Enthält den letzten Punkt am oder vor dem Start als Basis,
 * damit die Rendite über den ganzen Zeitraum stimmt.
 */
export function sliceFrom(points: Point[], start: string | null): Point[] {
  if (!start || !points.length) return points;
  let i = points.findIndex((p) => dayOf(p.d) > start);
  if (i === -1) return points.slice(-1);
  if (i > 0) i -= 1;
  return points.slice(i);
}

export function sliceRange(points: Point[], range: RangeKey): Point[] {
  if (!points.length) return points;
  return sliceFrom(points, rangeStart(points[points.length - 1].d, range));
}

/** Deckt die Reihe den gewünschten Zeitraum ab? */
export function coversRange(points: Point[], range: RangeKey): boolean {
  if (!points.length) return false;
  const start = rangeStart(points[points.length - 1].d, range);
  return start === null || dayOf(points[0].d) <= start;
}

export function totalReturn(points: Point[]): number | null {
  if (points.length < 2) return null;
  return points[points.length - 1].c / points[0].c - 1;
}

/** Einfache Renditen von Punkt zu Punkt. */
export function simpleReturns(points: Point[]): number[] {
  const r: number[] = [];
  for (let i = 1; i < points.length; i++) r.push(points[i].c / points[i - 1].c - 1);
  return r;
}

export function logReturns(points: Point[]): number[] {
  const r: number[] = [];
  for (let i = 1; i < points.length; i++) r.push(Math.log(points[i].c / points[i - 1].c));
  return r;
}

export function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
}

/** Stichproben-Standardabweichung (n − 1). */
export function stdev(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

/** Annualisierte Volatilität aus Log-Renditen. periodsPerYear: 252 für Tage, 52 für Wochen. */
export function volatility(points: Point[], periodsPerYear = 252): number | null {
  const r = logReturns(points);
  if (r.length < 2) return null;
  return stdev(r) * Math.sqrt(periodsPerYear);
}

/** Annualisierte Rendite (CAGR) über die Kalenderzeit der Reihe. */
export function cagr(points: Point[]): number | null {
  if (points.length < 2) return null;
  const years = (Date.parse(dayOf(points[points.length - 1].d)) - Date.parse(dayOf(points[0].d))) / (365.25 * 864e5);
  if (years <= 0) return null;
  const tr = totalReturn(points)!;
  return (1 + tr) ** (1 / years) - 1;
}

/** Drawdown-Reihe: Abstand zum bisherigen Höchststand (0 oder negativ). */
export function drawdownSeries(points: Point[]): Point[] {
  let peak = -Infinity;
  return points.map((p) => {
    peak = Math.max(peak, p.c);
    return { d: p.d, c: p.c / peak - 1 };
  });
}

export interface DrawdownInfo {
  max: number;
  peakDate: string;
  troughDate: string;
  recoveryDate: string | null;
}

/** Grösster Rückgang vom Höchst- zum Tiefststand. */
export function maxDrawdown(points: Point[]): DrawdownInfo | null {
  if (points.length < 2) return null;
  let peak = points[0];
  let best: DrawdownInfo = { max: 0, peakDate: points[0].d, troughDate: points[0].d, recoveryDate: null };
  let bestPeakValue = points[0].c;
  for (const p of points) {
    if (p.c > peak.c) peak = p;
    const dd = p.c / peak.c - 1;
    if (dd < best.max) {
      best = { max: dd, peakDate: peak.d, troughDate: p.d, recoveryDate: null };
      bestPeakValue = peak.c;
    }
  }
  if (best.max < 0) {
    const rec = points.find((p) => p.d > best.troughDate && p.c >= bestPeakValue);
    best.recoveryDate = rec ? rec.d : null;
  }
  return best;
}

/** Gleitender Durchschnitt der letzten n Punkte (am Ende der Reihe). */
export function smaLast(points: Point[], n: number): number | null {
  if (points.length < n || n <= 0) return null;
  return mean(points.slice(-n).map((p) => p.c));
}

/** Gleitender Durchschnitt als Reihe (erst ab dem n-ten Punkt). */
export function smaSeries(points: Point[], n: number): Point[] {
  const out: Point[] = [];
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    sum += points[i].c;
    if (i >= n) sum -= points[i - n].c;
    if (i >= n - 1) out.push({ d: points[i].d, c: sum / n });
  }
  return out;
}

/** Rendite über die letzten n Handelstage. */
export function returnOverLast(points: Point[], n: number): number | null {
  if (points.length <= n) return null;
  return points[points.length - 1].c / points[points.length - 1 - n].c - 1;
}

export type Mood = 'bull' | 'bear' | 'sideways';
export interface MoodResult {
  mood: Mood;
  price: number;
  sma50: number;
  ret20: number;
}

/**
 * Vereinfachte Faustregel, keine Prognose:
 * Bulle = Kurs über 50-Tage-Schnitt UND 20-Tage-Rendite positiv;
 * Bär = Kurs unter 50-Tage-Schnitt UND 20-Tage-Rendite negativ; sonst seitwärts.
 */
export function marketMood(points: Point[]): MoodResult | null {
  const sma50 = smaLast(points, 50);
  const ret20 = returnOverLast(points, 20);
  if (sma50 === null || ret20 === null) return null;
  const price = points[points.length - 1].c;
  const above = price > sma50;
  const below = price < sma50;
  const mood: Mood = above && ret20 > 0 ? 'bull' : below && ret20 < 0 ? 'bear' : 'sideways';
  return { mood, price, sma50, ret20 };
}

/**
 * Richtet eine Reihe an den Daten einer Basisreihe aus (letzter bekannter Wert, "forward fill").
 * Basisdaten vor dem Beginn der anderen Reihe fallen weg.
 */
export function alignTo(base: Point[], other: Point[]): { base: Point[]; other: Point[] } {
  const b: Point[] = [];
  const o: Point[] = [];
  for (const p of base) {
    const v = valueAt(other, dayOf(p.d));
    if (v !== null) {
      b.push(p);
      o.push({ d: p.d, c: v });
    }
  }
  return { base: b, other: o };
}

/** Schnittmenge der Daten mehrerer Reihen (nur Tage, an denen alle einen Kurs haben). */
export function intersect(series: Point[][]): Point[][] {
  if (!series.length) return [];
  const sets = series.map((s) => new Map(s.map((p) => [dayOf(p.d), p.c])));
  const days = [...sets[0].keys()].filter((d) => sets.every((m) => m.has(d))).sort();
  return sets.map((m) => days.map((d) => ({ d, c: m.get(d)! })));
}

/** Auf einen Startwert normieren (Standard 100). */
export function rebase(points: Point[], base = 100): Point[] {
  if (!points.length) return points;
  const f = base / points[0].c;
  return points.map((p) => ({ d: p.d, c: p.c * f }));
}

/** Monatsrenditen: Monatsendkurs gegen Monatsendkurs des Vormonats. Schlüssel 'YYYY-MM'. */
export function monthlyReturns(points: Point[]): Map<string, number> {
  const lastOfMonth = new Map<string, number>();
  for (const p of points) lastOfMonth.set(p.d.slice(0, 7), p.c);
  const months = [...lastOfMonth.keys()].sort();
  const out = new Map<string, number>();
  for (let i = 1; i < months.length; i++) {
    out.set(months[i], lastOfMonth.get(months[i])! / lastOfMonth.get(months[i - 1])! - 1);
  }
  return out;
}

/** Korrelation zweier gleich langer Zahlenreihen. */
export function correlation(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n < 3) return null;
  const x = a.slice(-n);
  const y = b.slice(-n);
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  if (sxx === 0 || syy === 0) return null;
  return sxy / Math.sqrt(sxx * syy);
}

/** Beta von a gegenüber b (beide als Renditen, gleiche Länge). */
export function beta(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n < 3) return null;
  const x = a.slice(-n);
  const y = b.slice(-n);
  const mx = mean(x);
  const my = mean(y);
  let cov = 0, vary = 0;
  for (let i = 0; i < n; i++) {
    cov += (x[i] - mx) * (y[i] - my);
    vary += (y[i] - my) ** 2;
  }
  return vary === 0 ? null : cov / vary;
}

// ---------- Sparplan ----------

export interface SavingsResult {
  invested: number;
  value: number;
  units: number;
  gain: number;
  gainPct: number;
  purchases: { d: string; price: number; units: number }[];
  path: { d: string; invested: number; value: number }[];
}

/**
 * Sparplan: Kauf am ersten Handelstag jedes Monats der letzten `months` Monate.
 * Bewertung zum letzten Kurs. Ohne Gebühren und Steuern.
 */
export function savingsPlan(points: Point[], monthly: number, months: number): SavingsResult | null {
  if (points.length < 2 || monthly <= 0 || months <= 0) return null;
  const last = points[points.length - 1];
  const firstMonth = addMonths(last.d, -(months - 1)).slice(0, 7);
  const firstTradeOfMonth = new Map<string, Point>();
  for (const p of points) {
    const m = p.d.slice(0, 7);
    if (m >= firstMonth && !firstTradeOfMonth.has(m)) firstTradeOfMonth.set(m, p);
  }
  const buys = [...firstTradeOfMonth.values()].slice(0, months);
  if (!buys.length) return null;
  let units = 0;
  const purchases = buys.map((p) => {
    const u = monthly / p.c;
    units += u;
    return { d: p.d, price: p.c, units: u };
  });
  // Wertverlauf ab dem ersten Kauf
  const path: SavingsResult['path'] = [];
  let k = 0;
  let held = 0;
  let invested = 0;
  for (const p of points) {
    if (p.d < purchases[0].d) continue;
    while (k < purchases.length && purchases[k].d <= p.d) {
      held += purchases[k].units;
      invested += monthly;
      k++;
    }
    path.push({ d: p.d, invested, value: held * p.c });
  }
  const totalInvested = monthly * purchases.length;
  const value = units * last.c;
  return {
    invested: totalInvested,
    value,
    units,
    gain: value - totalInvested,
    gainPct: value / totalInvested - 1,
    purchases,
    path,
  };
}

// ---------- Szenarien ----------

/** Quantil der Standardnormalverteilung (Acklam-Näherung, Fehler < 1e-9). */
export function normInv(p: number): number {
  if (p <= 0 || p >= 1) throw new RangeError('p muss zwischen 0 und 1 liegen');
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  let q: number, r: number;
  if (p < pl) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  q = p - 0.5;
  r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export interface Scenario {
  years: number;
  low: number;
  mid: number;
  high: number;
  mean: number;
}

/**
 * Lognormal-Modell: ln(V_T / V_0) ~ N((ln(1+r) − σ²/2)·T, σ²·T).
 * Damit ist der Erwartungswert V_0·(1+r)^T; mid ist der Median.
 * low/high sind die Quantile `pLow` und 1 − pLow (Standard 10 % und 90 %).
 */
export function lognormalScenarios(amount: number, expReturn: number, vol: number, horizons: number[], pLow = 0.1): Scenario[] {
  const mu = Math.log(1 + expReturn);
  const z = normInv(1 - pLow);
  return horizons.map((t) => {
    const m = (mu - (vol * vol) / 2) * t;
    const s = vol * Math.sqrt(t);
    return {
      years: t,
      low: amount * Math.exp(m - z * s),
      mid: amount * Math.exp(m),
      high: amount * Math.exp(m + z * s),
      mean: amount * Math.exp(mu * t),
    };
  });
}

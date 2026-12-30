// Beiträge zur Veränderung: zerlegt die Wertänderung einer Anlage in Teile.
import type { Point } from '../types';

export interface Contribution {
  key: string;
  label: string;
  value: number; // Beitrag in Geld (Zielwährung) oder Prozentpunkten
}

/**
 * Zerlegt die Rendite in Zielwährung in Kurseffekt (Handelswährung), Währungseffekt und Kreuzeffekt.
 * (1 + R_ziel) = (1 + R_kurs) · (1 + R_fx)  ⇒  R_ziel = R_kurs + R_fx + R_kurs·R_fx
 * local: Kurse in Handelswährung, target: dieselben Kurse in Zielwährung (gleiche Daten).
 */
export function fxDecomposition(local: Point[], target: Point[]): { price: number; fx: number; cross: number; total: number } | null {
  if (local.length < 2 || target.length < 2) return null;
  const rp = local[local.length - 1].c / local[0].c - 1;
  const rt = target[target.length - 1].c / target[0].c - 1;
  const rfx = (1 + rt) / (1 + rp) - 1;
  return { price: rp, fx: rfx, cross: rp * rfx, total: rt };
}

/**
 * Monatsbeiträge: Wie viel hat jeder Kalendermonat zur Gesamtänderung beigetragen?
 * Beitrag_m = Wert(Ende m) − Wert(Ende m−1), bei Startwert `amount`. Summe = Endwert − amount.
 */
export function monthlyContributions(points: Point[], amount: number): Contribution[] {
  if (points.length < 2) return [];
  const start = points[0].c;
  const endOfMonth = new Map<string, number>();
  for (const p of points.slice(1)) endOfMonth.set(p.d.slice(0, 7), p.c);
  const out: Contribution[] = [];
  let prev = start;
  for (const [m, c] of endOfMonth) {
    out.push({ key: m, label: m, value: (amount * (c - prev)) / start });
    prev = c;
  }
  return out;
}

/** Laufende Summe für den Wasserfall: Start- und Endpunkt jedes Balkens. */
export function waterfallSteps(start: number, items: Contribution[]): { item: Contribution; from: number; to: number }[] {
  let acc = start;
  return items.map((item) => {
    const from = acc;
    acc += item.value;
    return { item, from, to: acc };
  });
}

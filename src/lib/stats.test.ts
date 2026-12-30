import { describe, expect, it } from 'vitest';
import type { Point } from '../types';
import {
  addMonths, alignTo, beta, cagr, correlation, coversRange, drawdownSeries, intersect, lognormalScenarios,
  marketMood, maxDrawdown, monthlyReturns, normInv, rangeStart, rebase, returnOverLast, savingsPlan,
  simpleReturns, sliceFrom, sliceRange, smaLast, smaSeries, stdev, totalReturn, volatility,
} from './stats';

/** Werktägliche Reihe ab Startdatum mit gegebenen Kursen. */
function days(start: string, values: number[]): Point[] {
  const out: Point[] = [];
  const d = new Date(start + 'T00:00:00Z');
  for (const c of values) {
    while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
    out.push({ d: d.toISOString().slice(0, 10), c });
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

describe('Datum und Zeiträume', () => {
  it('addMonths kappt am Monatsende', () => {
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2024-03-31', -1)).toBe('2024-02-29');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
    expect(addMonths('2026-12-10', -60)).toBe('2021-12-10');
  });
  it('rangeStart für YTD ist der letzte Tag des Vorjahres', () => {
    expect(rangeStart('2026-12-10', 'YTD')).toBe('2025-12-31');
    expect(rangeStart('2026-12-10', 'MAX')).toBeNull();
  });
  it('sliceFrom nimmt den letzten Punkt vor dem Start als Basis', () => {
    const p = days('2026-01-01', [1, 2, 3, 4, 5]); // 01.01. (Do), 02.01., 05.01., 06.01., 07.01.
    expect(sliceFrom(p, '2026-01-04').map((x) => x.c)).toEqual([2, 3, 4, 5]);
    expect(sliceFrom(p, null)).toBe(p);
    expect(sliceFrom(p, '2030-01-01').map((x) => x.c)).toEqual([5]);
  });
  it('coversRange erkennt zu kurze Historie', () => {
    const p = days('2026-10-01', Array.from({ length: 50 }, (_, i) => 100 + i));
    expect(coversRange(p, '1M')).toBe(true);
    expect(coversRange(p, '1J')).toBe(false);
    expect(coversRange(p, 'MAX')).toBe(true);
    expect(sliceRange(p, '1M').length).toBeLessThan(p.length);
  });
});

describe('Renditen und Volatilität', () => {
  it('totalReturn und simpleReturns', () => {
    const p = days('2026-01-05', [100, 110, 99]);
    expect(totalReturn(p)).toBeCloseTo(-0.01, 10);
    const r = simpleReturns(p);
    expect(r[0]).toBeCloseTo(0.1, 10);
    expect(r[1]).toBeCloseTo(-0.1, 10);
    expect(totalReturn(p.slice(0, 1))).toBeNull();
  });
  it('stdev ist die Stichproben-Standardabweichung', () => {
    expect(stdev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.13809, 4);
    expect(Number.isNaN(stdev([1]))).toBe(true);
  });
  it('volatility ist null bei konstanter Rendite und skaliert mit sqrt(252)', () => {
    const constGrowth = days('2026-01-05', Array.from({ length: 30 }, (_, i) => 100 * 1.01 ** i));
    expect(volatility(constGrowth)).toBeCloseTo(0, 10);
    // abwechselnd +x / -x in Log-Renditen
    const x = 0.01;
    const vals = [100];
    for (let i = 0; i < 40; i++) vals.push(vals[vals.length - 1] * Math.exp(i % 2 ? -x : x));
    const v = volatility(days('2026-01-05', vals))!;
    const expected = stdev(Array.from({ length: 40 }, (_, i) => (i % 2 ? -x : x))) * Math.sqrt(252);
    expect(v).toBeCloseTo(expected, 10);
    expect(volatility(days('2026-01-05', [1, 2]))).toBeNull();
  });
  it('cagr über ein Jahr entspricht der Gesamtrendite', () => {
    const p: Point[] = [{ d: '2025-01-01', c: 100 }, { d: '2026-01-01', c: 110 }];
    expect(cagr(p)!).toBeCloseTo(0.1, 2);
  });
  it('returnOverLast', () => {
    const p = days('2026-01-05', [100, 101, 102, 103, 104]);
    expect(returnOverLast(p, 2)).toBeCloseTo(104 / 102 - 1, 10);
    expect(returnOverLast(p, 5)).toBeNull();
  });
});

describe('Drawdown', () => {
  const p = days('2026-01-05', [100, 120, 90, 100, 130, 117]);
  it('drawdownSeries misst gegen das bisherige Hoch', () => {
    const dd = drawdownSeries(p).map((x) => Number(x.c.toFixed(4)));
    expect(dd).toEqual([0, 0, -0.25, Number((100 / 120 - 1).toFixed(4)), 0, -0.1]);
  });
  it('maxDrawdown findet Hoch, Tief und Erholung', () => {
    const m = maxDrawdown(p)!;
    expect(m.max).toBeCloseTo(-0.25, 10);
    expect(m.peakDate).toBe(p[1].d);
    expect(m.troughDate).toBe(p[2].d);
    expect(m.recoveryDate).toBe(p[4].d);
  });
  it('maxDrawdown ohne Rückgang ist 0, ohne Erholung null', () => {
    expect(maxDrawdown(days('2026-01-05', [1, 2, 3]))!.max).toBe(0);
    expect(maxDrawdown(days('2026-01-05', [3, 2, 1]))!.recoveryDate).toBeNull();
    expect(maxDrawdown([])).toBeNull();
  });
});

describe('Gleitende Durchschnitte und Marktlage', () => {
  it('smaLast und smaSeries', () => {
    const p = days('2026-01-05', [1, 2, 3, 4, 5]);
    expect(smaLast(p, 3)).toBe(4);
    expect(smaLast(p, 6)).toBeNull();
    expect(smaSeries(p, 2).map((x) => x.c)).toEqual([1.5, 2.5, 3.5, 4.5]);
  });
  it('Bulle bei steigendem Kurs über dem 50-Tage-Schnitt', () => {
    const up = days('2026-01-05', Array.from({ length: 60 }, (_, i) => 100 + i));
    expect(marketMood(up)!.mood).toBe('bull');
  });
  it('Bär bei fallendem Kurs unter dem 50-Tage-Schnitt', () => {
    const down = days('2026-01-05', Array.from({ length: 60 }, (_, i) => 200 - i));
    expect(marketMood(down)!.mood).toBe('bear');
  });
  it('Seitwärts, wenn die Signale sich widersprechen', () => {
    // lange steigend (Kurs über Schnitt), dann 20 Tage leicht fallend
    const vals = [...Array.from({ length: 50 }, (_, i) => 100 + i), ...Array.from({ length: 21 }, (_, i) => 149 - i * 0.1)];
    const m = marketMood(days('2026-01-05', vals))!;
    expect(m.price).toBeGreaterThan(m.sma50);
    expect(m.ret20).toBeLessThan(0);
    expect(m.mood).toBe('sideways');
  });
  it('null bei zu kurzer Reihe', () => {
    expect(marketMood(days('2026-01-05', [1, 2, 3]))).toBeNull();
  });
});

describe('Ausrichtung von Zeitreihen', () => {
  const a: Point[] = [{ d: '2026-01-02', c: 1 }, { d: '2026-01-05', c: 2 }, { d: '2026-01-06', c: 3 }, { d: '2026-01-07', c: 4 }];
  const b: Point[] = [{ d: '2026-01-05', c: 10 }, { d: '2026-01-07', c: 30 }];
  it('alignTo füllt Lücken mit dem letzten Wert und lässt Tage vor Beginn weg', () => {
    const r = alignTo(a, b);
    expect(r.base.map((p) => p.d)).toEqual(['2026-01-05', '2026-01-06', '2026-01-07']);
    expect(r.other.map((p) => p.c)).toEqual([10, 10, 30]);
  });
  it('alignTo verträgt Intraday-Zeitstempel', () => {
    const r = alignTo([{ d: '2026-01-06T14:30:00Z', c: 5 }], b);
    expect(r.other[0].c).toBe(10);
  });
  it('intersect behält nur gemeinsame Tage', () => {
    const [x, y] = intersect([a, b]);
    expect(x.map((p) => p.c)).toEqual([2, 4]);
    expect(y.map((p) => p.c)).toEqual([10, 30]);
    expect(intersect([])).toEqual([]);
  });
  it('rebase normiert auf 100', () => {
    expect(rebase(b).map((p) => p.c)).toEqual([100, 300]);
  });
});

describe('Monatsrenditen', () => {
  it('Monatsende gegen Monatsende', () => {
    const p: Point[] = [
      { d: '2026-01-30', c: 100 },
      { d: '2026-02-10', c: 105 },
      { d: '2026-02-27', c: 110 },
      { d: '2026-03-31', c: 99 },
    ];
    const m = monthlyReturns(p);
    expect([...m.keys()]).toEqual(['2026-02', '2026-03']);
    expect(m.get('2026-02')).toBeCloseTo(0.1, 10);
    expect(m.get('2026-03')).toBeCloseTo(-0.1, 10);
  });
});

describe('Korrelation und Beta', () => {
  it('perfekte Korrelation und Beta 2', () => {
    const x = [0.01, -0.02, 0.03, 0.005];
    const y = x.map((v) => v * 2);
    expect(correlation(x, y)).toBeCloseTo(1, 10);
    expect(beta(y, x)).toBeCloseTo(2, 10);
    expect(correlation([1, 1, 1], [1, 2, 3])).toBeNull();
  });
});

describe('Sparplan', () => {
  it('kauft am ersten Handelstag jedes Monats', () => {
    const p: Point[] = [
      { d: '2026-01-02', c: 10 }, { d: '2026-01-20', c: 12 },
      { d: '2026-02-02', c: 20 }, { d: '2026-02-20', c: 18 },
      { d: '2026-03-02', c: 10 }, { d: '2026-03-20', c: 15 },
    ];
    const r = savingsPlan(p, 100, 3)!;
    expect(r.purchases.map((x) => x.d)).toEqual(['2026-01-02', '2026-02-02', '2026-03-02']);
    expect(r.units).toBeCloseTo(10 + 5 + 10, 10);
    expect(r.invested).toBe(300);
    expect(r.value).toBeCloseTo(25 * 15, 10);
    expect(r.gainPct).toBeCloseTo(375 / 300 - 1, 10);
    expect(r.path[0]).toEqual({ d: '2026-01-02', invested: 100, value: 100 });
    expect(r.path[r.path.length - 1].invested).toBe(300);
  });
  it('kürzere Historie ergibt weniger Käufe', () => {
    const p: Point[] = [{ d: '2026-03-02', c: 10 }, { d: '2026-03-20', c: 11 }];
    expect(savingsPlan(p, 100, 12)!.purchases.length).toBe(1);
    expect(savingsPlan([], 100, 3)).toBeNull();
  });
});

describe('Lognormal-Szenarien', () => {
  it('normInv bekannte Werte', () => {
    expect(normInv(0.5)).toBeCloseTo(0, 8);
    expect(normInv(0.9)).toBeCloseTo(1.2815516, 6);
    expect(normInv(0.01)).toBeCloseTo(-2.3263479, 6);
    expect(() => normInv(1)).toThrow();
  });
  it('Erwartungswert wächst mit (1+r)^T, Median liegt darunter', () => {
    const [s1, s10] = lognormalScenarios(10000, 0.06, 0.2, [1, 10]);
    expect(s1.mean).toBeCloseTo(10600, 6);
    expect(s10.mean).toBeCloseTo(10000 * 1.06 ** 10, 6);
    expect(s10.mid).toBeLessThan(s10.mean);
    expect(s10.low).toBeLessThan(s10.mid);
    expect(s10.high).toBeGreaterThan(s10.mean);
    // Median = V·exp((ln(1.06) − 0.02)·10)
    expect(s10.mid).toBeCloseTo(10000 * Math.exp((Math.log(1.06) - 0.02) * 10), 6);
  });
  it('ohne Volatilität fallen alle Grenzen zusammen', () => {
    const [s] = lognormalScenarios(1000, -0.05, 0, [3]);
    expect(s.low).toBeCloseTo(s.high, 8);
    expect(s.mid).toBeCloseTo(1000 * 0.95 ** 3, 8);
  });
});

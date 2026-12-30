import { describe, expect, it } from 'vitest';
import type { Series } from '../types';
import { canConvert, convert, convertPoints, perEur, valueAt } from './currency';
import { fmtDate, fmtMoney, fmtNum, fmtPct, fmtTime, fmtCompact, fmtMonth } from './format';
import { fxDecomposition, monthlyContributions, waterfallSteps } from './attribution';
import { freshnessOf, noDashes } from './text';

const fxSeries = (key: string, daily: { d: string; c: number }[]): Series => ({
  key, name: key, symbol: key, currency: key as Series['currency'], daily, weekly: [], intra: [],
});
const fx = {
  USD: fxSeries('USD', [{ d: '2026-01-02', c: 1.1 }, { d: '2026-01-05', c: 1.2 }]),
  CHF: fxSeries('CHF', [{ d: '2026-01-02', c: 0.95 }]),
};

describe('currency', () => {
  it('valueAt nimmt den letzten Wert am oder vor dem Datum', () => {
    expect(valueAt(fx.USD.daily, '2026-01-01')).toBeNull();
    expect(valueAt(fx.USD.daily, '2026-01-03')).toBe(1.1);
    expect(valueAt(fx.USD.daily, '2026-02-01')).toBe(1.2);
  });
  it('perEur: EUR ist 1, fehlende Währung null', () => {
    expect(perEur(fx, 'EUR', '2026-01-02')).toBe(1);
    expect(perEur(fx, 'JPY', '2026-01-02')).toBeNull();
  });
  it('convert über EUR', () => {
    expect(convert(110, 'USD', 'EUR', '2026-01-02', fx)).toBeCloseTo(100, 10);
    expect(convert(100, 'EUR', 'CHF', '2026-01-02', fx)).toBeCloseTo(95, 10);
    expect(convert(120, 'USD', 'CHF', '2026-01-06', fx)).toBeCloseTo(95, 10);
    expect(convert(5, 'USD', 'USD', '2026-01-02', fx)).toBe(5);
    expect(convert(5, 'JPY', 'EUR', '2026-01-02', fx)).toBeNull();
  });
  it('convert behandelt Pence', () => {
    const f = { GBP: fxSeries('GBP', [{ d: '2026-01-02', c: 0.5 }]) };
    expect(convert(1000, 'GBp', 'EUR', '2026-01-02', f)).toBeCloseTo(20, 10);
    expect(canConvert(f, 'GBp', 'EUR')).toBe(true);
    expect(canConvert(f, 'USD', 'EUR')).toBe(false);
  });
  it('convertPoints', () => {
    const r = convertPoints([{ d: '2026-01-02', c: 11 }, { d: '2026-01-05', c: 12 }], 'USD', 'EUR', fx);
    expect(r.map((p) => p.c)).toEqual([10, 10]);
  });
});

describe('format', () => {
  it('Zahlen mit Apostroph und Dezimalkomma', () => {
    expect(fmtNum(1234567.891, 2)).toBe('1’234’567,89');
    expect(fmtNum(-0.004, 2)).toBe('0,00');
    expect(fmtNum(-12.5, 1)).toBe('−12,5');
    expect(fmtNum(NaN)).toBe('n. v.');
    expect(fmtNum(999, 0)).toBe('999');
  });
  it('Prozent mit Vorzeichen', () => {
    expect(fmtPct(0.1234)).toBe('+12,3 %');
    expect(fmtPct(-0.05, 2)).toBe('−5,00 %');
    expect(fmtPct(0)).toBe('0,0 %');
    expect(fmtPct(0.1, 0, false)).toBe('10 %');
  });
  it('Geld und kompakte Beträge', () => {
    expect(fmtMoney(1000, 'CHF')).toBe('CHF 1’000,00');
    expect(fmtCompact(2_500_000)).toBe('2,5 Mio.');
    expect(fmtCompact(3_100_000_000)).toBe('3,1 Mrd.');
  });
  it('Datum dd.mm.yyyy und Zeit in Zürich', () => {
    expect(fmtDate('2026-03-05')).toBe('05.03.2026');
    expect(fmtDate('2026-07-01T22:30:00Z')).toBe('02.07.2026');
    expect(fmtTime('2026-07-01T12:05:00Z')).toBe('14:05');
    expect(fmtTime('2026-12-01T12:05:00Z')).toBe('13:05');
    expect(fmtMonth('2026-03')).toBe('Mär 2026');
  });
});

describe('attribution', () => {
  it('fxDecomposition: Summe der Teile ergibt die Gesamtrendite', () => {
    const local = [{ d: 'a', c: 100 }, { d: 'b', c: 110 }];
    const target = [{ d: 'a', c: 90 }, { d: 'b', c: 94.5 }];
    const r = fxDecomposition(local, target)!;
    expect(r.price).toBeCloseTo(0.1, 10);
    expect(r.total).toBeCloseTo(0.05, 10);
    expect(r.price + r.fx + r.cross).toBeCloseTo(r.total, 10);
  });
  it('monthlyContributions summieren sich zur Gesamtänderung', () => {
    const p = [
      { d: '2026-01-30', c: 100 }, { d: '2026-02-15', c: 120 }, { d: '2026-02-27', c: 110 }, { d: '2026-03-31', c: 99 },
    ];
    const c = monthlyContributions(p, 1000);
    expect(c.map((x) => x.key)).toEqual(['2026-02', '2026-03']);
    expect(c[0].value).toBeCloseTo(100, 10);
    expect(c.reduce((a, b) => a + b.value, 0)).toBeCloseTo(-10, 10);
    const steps = waterfallSteps(1000, c);
    expect(steps[1].to).toBeCloseTo(990, 10);
  });
});

describe('text', () => {
  it('freshnessOf: älter als 20 Stunden ist veraltet', () => {
    const now = Date.parse('2026-12-10T12:00:00Z');
    expect(freshnessOf('2026-12-10T08:00:00+01:00', false, now)).toBe('snapshot');
    expect(freshnessOf('2026-12-09T08:00:00+01:00', false, now)).toBe('stale');
    expect(freshnessOf('2026-12-01T08:00:00+01:00', true, now)).toBe('live');
  });
  it('noDashes', () => {
    expect(noDashes('A – B')).toBe('A, B');
  });
});

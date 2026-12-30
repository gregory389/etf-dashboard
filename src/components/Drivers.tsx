import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useDash } from '../state';
import { coversRange, intersect, sliceRange, type RangeKey } from '../lib/stats';
import { fxDecomposition, monthlyContributions } from '../lib/attribution';
import { fmtDate, fmtMoney, fmtMonth, fmtNum, fmtPct } from '../lib/format';
import { Card, NoPrices, Note, Section, Segmented } from './ui';
import { Waterfall, type WaterfallRow } from './Waterfall';

const AMOUNT = 10000;

export function Drivers() {
  const { fund, etfDaily, cur } = useDash();
  const [range, setRange] = useState<RangeKey>('6M');
  const [mode, setMode] = useState<'months' | 'fx'>('months');
  const local = fund.series?.daily ?? [];
  const localCur = fund.series?.currency ?? cur;

  const rows = useMemo<WaterfallRow[]>(() => {
    const pts = sliceRange(etfDaily, range);
    if (pts.length < 2) return [];
    const end = (AMOUNT * pts[pts.length - 1].c) / pts[0].c;
    const start: WaterfallRow = { key: 'start', label: `Start ${fmtDate(pts[0].d)}`, value: AMOUNT, total: true, detail: `Angenommener Anlagebetrag von ${fmtMoney(AMOUNT, cur, 0)} am ${fmtDate(pts[0].d)}.` };
    const stop: WaterfallRow = { key: 'end', label: `Ende ${fmtDate(pts[pts.length - 1].d)}`, value: end, total: true, detail: `Wert am ${fmtDate(pts[pts.length - 1].d)}: ${fmtPct(end / AMOUNT - 1)} gegenüber dem Start.` };
    if (mode === 'months') {
      const c = monthlyContributions(pts, AMOUNT);
      return [
        start,
        ...c.map((x) => ({ key: x.key, label: fmtMonth(x.key), value: x.value, detail: `Veränderung im ${fmtMonth(x.key, true)}: ${x.value >= 0 ? '+' : ''}${fmtNum(x.value, 0)} ${cur}.` })),
        stop,
      ];
    }
    // Kurs- und Währungseffekt: gleiche Tage in Handels- und Zielwährung
    const startD = pts[0].d;
    const [l, t] = intersect([local.filter((p) => p.d >= startD), pts]);
    const dec = fxDecomposition(l, t);
    if (!dec) return [];
    return [
      start,
      { key: 'price', label: 'Kurseffekt', value: AMOUNT * dec.price, detail: `Kursveränderung in der Handelswährung ${localCur}: ${fmtPct(dec.price)}.` },
      { key: 'fx', label: 'Währungseffekt', value: AMOUNT * dec.fx, detail: localCur === cur ? 'Handels- und Anzeigewährung sind gleich, daher kein Währungseffekt.' : `Veränderung des Wechselkurses ${localCur} zu ${cur}: ${fmtPct(dec.fx)}.` },
      { key: 'cross', label: 'Kreuzeffekt', value: AMOUNT * dec.cross, detail: 'Zusammenspiel von Kurs- und Währungsbewegung (Kurseffekt mal Währungseffekt).' },
      { ...stop, value: AMOUNT * (1 + dec.total) },
    ];
  }, [etfDaily, range, mode, cur, local, localCur]);

  return (
    <Section
      id="beitraege"
      title="Beiträge zur Veränderung"
      icon={BarChart3}
      intro={`Woraus setzt sich die Veränderung zusammen? Angenommen sind ${fmtMoney(AMOUNT, cur, 0)} zu Beginn des Zeitraums. Grüne Balken erhöhen den Wert, rote senken ihn. Zeilen antippen für Details.`}
    >
      <Card>
        <div className="mb-3 flex flex-wrap gap-2">
          <Segmented label="Zeitraum" value={range} onChange={setRange} options={(['3M', '6M', 'YTD', '1J'] as RangeKey[]).map((r) => ({ value: r, label: r === 'YTD' ? 'lfd. Jahr' : r.replace('M', ' M').replace('J', ' J') }))} />
          <Segmented label="Aufteilung" value={mode} onChange={setMode} options={[{ value: 'months', label: 'Nach Monaten' }, { value: 'fx', label: 'Kurs und Währung' }]} />
        </div>
        {rows.length ? (
          <>
            <Waterfall rows={rows} format={(v) => fmtMoney(v, cur, 0)} formatDelta={(v) => `${v >= 0 ? '+' : ''}${fmtNum(v, 0)}`} />
            {!coversRange(etfDaily, range) && <Note tone="warn" className="mt-3">Die Kurshistorie ist kürzer als der gewählte Zeitraum. Gezeigt wird ab dem ersten verfügbaren Kurs.</Note>}
            <Note className="mt-3">Rechnerische Zerlegung der Kursentwicklung, ohne Gebühren, Steuern und Handelskosten. Die Skala ist auf die Bewegungen zugeschnitten, die Summenbalken sind daher verkürzt.</Note>
          </>
        ) : (
          <NoPrices />
        )}
      </Card>
    </Section>
  );
}

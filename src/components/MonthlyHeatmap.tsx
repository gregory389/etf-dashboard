import { useMemo } from 'react';
import { CalendarRange } from 'lucide-react';
import { useDash } from '../state';
import { monthlyReturns } from '../lib/stats';
import { fmtMonth, fmtPct } from '../lib/format';
import { Card, NoPrices, Note, Section } from './ui';

/** Farbe nach Rendite: grün/rot, Stärke bis ±10 %. */
function cellStyle(v: number | undefined): React.CSSProperties {
  if (v === undefined) return {};
  const a = Math.min(1, Math.abs(v) / 0.1);
  const rgb = v >= 0 ? '22,163,74' : '220,38,38';
  return { background: `rgba(${rgb},${0.1 + a * 0.55})` };
}

export function MonthlyHeatmap() {
  const { fund, etfDaily, snap, inCur, cur } = useDash();
  const cols = useMemo(() => {
    const c = [
      { key: 'ETF', label: fund.short, m: monthlyReturns(etfDaily) },
      { key: 'ACWI', label: 'MSCI ACWI', m: monthlyReturns(inCur(snap.series.ACWI)) },
      { key: 'SPX', label: 'S&P 500', m: monthlyReturns(inCur(snap.series.SPX)) },
    ];
    return c;
  }, [fund, etfDaily, snap, inCur]);
  const months = useMemo(() => {
    const all = new Set<string>();
    cols.forEach((c) => c.m.forEach((_, k) => all.add(k)));
    return [...all].sort().reverse().slice(0, 24);
  }, [cols]);
  const etfMonths = cols[0].m.size;
  const lastDay = etfDaily[etfDaily.length - 1]?.d;

  return (
    <Section
      id="monatsrenditen"
      title="Monatsrenditen"
      icon={CalendarRange}
      intro={`Veränderung von Monatsende zu Monatsende in ${cur}, für die letzten bis zu 24 Monate. Je kräftiger die Farbe, desto grösser die Bewegung.`}
    >
      <Card>
        {!months.length ? (
          <NoPrices what="die Monatsrenditen" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px] border-separate border-spacing-1 text-sm">
                <thead>
                  <tr className="text-xs text-slate-500">
                    <th className="text-left font-medium">Monat</th>
                    {cols.map((c) => <th key={c.key} className="text-right font-medium">{c.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {months.map((m) => (
                    <tr key={m}>
                      <td className="whitespace-nowrap pr-2 text-slate-600 dark:text-slate-300">
                        {fmtMonth(m)}
                        {lastDay && m === lastDay.slice(0, 7) && <span className="ml-1 text-[10px] text-slate-400">(laufend)</span>}
                      </td>
                      {cols.map((c) => {
                        const v = c.m.get(m);
                        return (
                          <td key={c.key} className="num rounded-md px-2 py-1 text-right text-slate-900 dark:text-slate-50" style={cellStyle(v)}>
                            {v === undefined ? <span className="text-slate-400">n. v.</span> : fmtPct(v)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {etfMonths < 12 && <Note tone="warn" className="mt-3">Für {fund.short} liegen erst {etfMonths} volle Monatsvergleiche vor.</Note>}
          </>
        )}
      </Card>
    </Section>
  );
}

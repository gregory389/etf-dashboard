import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { useDash } from '../state';
import {
  RANGES, alignTo, coversRange, drawdownSeries, maxDrawdown, rebase, sliceFrom, sliceRange, totalReturn, volatility, type RangeKey,
} from '../lib/stats';
import { fmtDate, fmtNum, fmtPct } from '../lib/format';
import type { Point } from '../types';
import { Card, Delta, NoPrices, Note, Section, Segmented, SERIES_COLORS, cn } from './ui';
import { Expandable } from './Expandable';
import { LineChart, Legend } from './LineChart';

const KEYS = ['ACWI', 'SPX', 'NDX', 'SX5E', 'N225', 'EEM', 'SMI', 'SPI'] as const;

export function Performance() {
  const { fund, etfDaily, snap, inCur, cur } = useDash();
  const [range, setRange] = useState<RangeKey>('1J');
  const [local, setLocal] = useState(false);
  const [on, setOn] = useState<Record<string, boolean>>({ ACWI: true, SPX: true, NDX: false, SX5E: false, N225: false, EEM: false, SMI: true, SPI: false });
  const [longLog, setLongLog] = useState(true);

  const pick = (key: string): Point[] => {
    const s = snap.series[key];
    if (!s) return [];
    return local ? s.daily : inCur(s);
  };
  const etf = local ? fund.series?.daily ?? [] : etfDaily;

  const data = useMemo(() => {
    const base = sliceRange(etf, range);
    const rows: { key: string; label: string; color: string; pts: Point[]; full: Point[]; cur: string; note?: string }[] = [];
    if (base.length > 1) rows.push({ key: 'ETF', label: fund.short, color: SERIES_COLORS.ETF, pts: base, full: etf, cur: local ? fund.series?.currency ?? cur : cur });
    for (const k of KEYS) {
      const s = snap.series[k];
      const full = pick(k);
      if (!s || full.length < 2) continue;
      const pts = base.length > 1 ? alignTo(base, full).other : sliceRange(full, range);
      rows.push({ key: k, label: s.name, color: SERIES_COLORS[k], pts, full, cur: local ? s.currency : cur, note: s.note });
    }
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etf, range, local, snap, cur]);

  const chartSeries = data
    .filter((r) => r.key === 'ETF' || on[r.key])
    .map((r) => ({ key: r.key, label: r.label, color: r.color, points: rebase(r.pts), width: r.key === 'ETF' ? 2.4 : 1.5 }));

  const dd = useMemo(() => {
    const out = data.filter((r) => r.key === 'ETF' || r.key === 'ACWI' || r.key === 'SPX').map((r) => ({
      key: r.key, label: r.label, color: r.color, points: drawdownSeries(r.pts).map((p) => ({ d: p.d, c: p.c * 100 })),
    }));
    return out;
  }, [data]);

  // Langfristansicht: Wochenkurse, ab dem frühesten gemeinsamen Beginn mit dem ETF (oder ACWI/SPX allein)
  const long = useMemo(() => {
    const wk = (s: typeof fund.series) => (s ? (local ? s.weekly : inCur(s, 'weekly')) : []);
    const etfW = wk(fund.series);
    const acwi = wk(snap.series.ACWI);
    const spx = wk(snap.series.SPX);
    const start = [acwi[0]?.d, spx[0]?.d].filter(Boolean).sort().pop();
    const lines = [
      { key: 'ACWI', label: snap.series.ACWI?.name ?? 'MSCI ACWI', color: SERIES_COLORS.ACWI, points: rebase(sliceFrom(acwi, start ?? null)) },
      { key: 'SPX', label: 'S&P 500', color: SERIES_COLORS.SPX, points: rebase(sliceFrom(spx, start ?? null)) },
    ].filter((l) => l.points.length > 1);
    if (etfW.length > 1) {
      // ETF startet beim Indexwert desselben Datums, damit die Linien vergleichbar sind
      const ref = lines[0]?.points;
      const anchor = ref ? alignTo([etfW[0]], ref).other[0]?.c ?? 100 : 100;
      lines.unshift({ key: 'ETF', label: fund.short, color: SERIES_COLORS.ETF, points: rebase(etfW, anchor) });
    }
    return lines;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fund, snap, local, cur]);

  const toolbar = (
    <>
      <Segmented label="Zeitraum" value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r.key, label: r.label }))} />
      <Segmented label="Währung" value={local ? 'local' : 'cur'} onChange={(v) => setLocal(v === 'local')} options={[{ value: 'cur', label: `in ${cur}` }, { value: 'local', label: 'Handelswährung' }]} />
    </>
  );

  return (
    <Section
      id="wertentwicklung"
      title="Wertentwicklung im Vergleich"
      icon={Activity}
      intro={`Alle Linien starten bei 100, so lassen sich unterschiedlich teure Kurse vergleichen. Standardmässig ist alles in ${cur} umgerechnet; "Handelswährung" zeigt jede Reihe in ihrer eigenen Währung (SMI und SPI in CHF).`}
    >
      <Card>
        {data.length < 1 ? (
          <NoPrices what="den Fonds und die Vergleichsindizes" />
        ) : (
          <>
            <Expandable title="Wertentwicklung im Vergleich" toolbar={toolbar}>
              {(ex) => (
                <>
                  <div className="no-print mb-2 flex flex-wrap gap-1.5">
                    {data.filter((r) => r.key !== 'ETF').map((r) => (
                      <button
                        key={r.key}
                        type="button"
                        aria-pressed={!!on[r.key]}
                        onClick={() => setOn((o) => ({ ...o, [r.key]: !o[r.key] }))}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs ring-1 transition-colors',
                          on[r.key] ? 'bg-white text-slate-900 ring-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600' : 'text-slate-500 ring-slate-200 dark:ring-slate-700',
                        )}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ background: on[r.key] ? r.color : '#cbd5e1' }} />
                        {r.label}
                      </button>
                    ))}
                  </div>
                  <LineChart ariaLabel="Wertentwicklung normiert auf 100" height={ex ? Math.max(320, window.innerHeight - 260) : 300} series={chartSeries} baseline={100} yFormat={(v) => fmtNum(v, 0)} />
                  <Legend items={chartSeries.map((s) => ({ key: s.key, label: s.label, color: s.color }))} />
                </>
              )}
            </Expandable>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <caption className="sr-only">Kennzahlen im gewählten Zeitraum</caption>
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
                    <th className="py-1.5 pr-2 font-medium">Reihe</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Rendite</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Volatilität p. a.</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Max. Rückgang</th>
                    <th className="py-1.5 text-right font-medium">Währung</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => (
                    <tr key={r.key} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                      <td className="py-1.5 pr-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
                          <span className={r.key === 'ETF' ? 'font-semibold' : ''}>{r.label}</span>
                        </span>
                        {r.note && <div className="text-[11px] text-slate-500">{r.note}</div>}
                      </td>
                      <td className="py-1.5 pr-2 text-right"><Delta value={totalReturn(r.pts)} /></td>
                      <td className="num py-1.5 pr-2 text-right">{fmtPct(volatility(r.pts), 1, false)}</td>
                      <td className="num py-1.5 pr-2 text-right">{fmtPct(maxDrawdown(r.pts)?.max ?? null, 1)}</td>
                      <td className="py-1.5 text-right text-xs text-slate-500">{r.cur}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!coversRange(etf, range) && etf.length > 1 && (
              <Note tone="warn" className="mt-3">
                {fund.short} hat Kurse erst ab {fmtDate(etf[0].d)}. Alle Reihen werden daher ab diesem Datum verglichen.
              </Note>
            )}
          </>
        )}
      </Card>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Card>
          <h3 className="font-medium text-slate-900 dark:text-slate-50">Rückgang vom Höchststand (Drawdown)</h3>
          <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">Wie weit lag der Kurs jeweils unter seinem bisherigen Höchststand im Zeitraum? 0 % heisst: neues Hoch.</p>
          {dd.length ? (
            <Expandable title="Drawdown">
              {(ex) => (
                <>
                  <LineChart ariaLabel="Drawdown in Prozent" height={ex ? Math.max(300, window.innerHeight - 200) : 220} series={dd.map((s) => ({ ...s, area: s.key === 'ETF' }))} baseline={0} yFormat={(v) => fmtNum(v, 0) + ' %'} />
                  <Legend items={dd} />
                </>
              )}
            </Expandable>
          ) : (
            <NoPrices />
          )}
        </Card>
        <Card>
          <h3 className="font-medium text-slate-900 dark:text-slate-50">Langfristansicht</h3>
          <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
            Wochenkurse über die ganze verfügbare Historie. {fund.short} setzt beim Stand des MSCI ACWI an seinem ersten Kurstag ein.
          </p>
          {long.length ? (
            <Expandable
              title="Langfristansicht"
              toolbar={<Segmented label="Skala" value={longLog ? 'log' : 'lin'} onChange={(v) => setLongLog(v === 'log')} options={[{ value: 'log', label: 'Logarithmisch' }, { value: 'lin', label: 'Linear' }]} />}
            >
              {(ex) => (
                <>
                  <LineChart ariaLabel="Langfristige Entwicklung" height={ex ? Math.max(300, window.innerHeight - 220) : 220} series={long} logScale={longLog} yFormat={(v) => fmtNum(v, 0)} />
                  <Legend items={long} />
                </>
              )}
            </Expandable>
          ) : (
            <NoPrices what="die Langfristansicht" />
          )}
        </Card>
      </div>
    </Section>
  );
}

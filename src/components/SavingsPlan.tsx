import { useMemo, useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { useDash } from '../state';
import { savingsPlan } from '../lib/stats';
import { fmtDate, fmtMoney, fmtNum } from '../lib/format';
import { Card, Delta, NoPrices, Note, Section, Segmented, SERIES_COLORS, Stat } from './ui';
import { Expandable } from './Expandable';
import { LineChart, Legend } from './LineChart';

const BENCH = ['ACWI', 'SPX', 'NDX', 'SMI'] as const;

export function SavingsPlan() {
  const { fund, etfDaily, snap, inCur, cur } = useDash();
  const [amount, setAmount] = useState(200);
  const [months, setMonths] = useState<3 | 6 | 12>(12);
  const [bench, setBench] = useState<(typeof BENCH)[number]>('ACWI');

  const etf = useMemo(() => savingsPlan(etfDaily, amount, months), [etfDaily, amount, months]);
  const benchPts = inCur(snap.series[bench]);
  // Vergleich über dieselben Kauftermine: Benchmark ab dem ersten ETF-Kauf
  const b = useMemo(() => {
    if (!benchPts.length) return null;
    const from = etf?.purchases[0]?.d;
    return savingsPlan(from ? benchPts.filter((p) => p.d >= from.slice(0, 8) + '01') : benchPts, amount, etf ? etf.purchases.length : months);
  }, [benchPts, amount, months, etf]);
  const tooShort = etf ? etf.purchases.length < months : false;

  return (
    <Section
      id="sparplan"
      title="Sparplan-Rechner"
      icon={PiggyBank}
      intro={`Was wäre aus einem monatlichen Sparplan geworden? Gekauft wird jeweils am ersten Handelstag des Monats, bewertet zum letzten Kurs, alles in ${cur}. Gebühren und Steuern sind nicht berücksichtigt.`}
    >
      <Card>
        <div className="grid gap-4 md:grid-cols-[minmax(0,18rem)_1fr]">
          <div className="space-y-4">
            <label className="block">
              <span className="flex justify-between text-sm text-slate-700 dark:text-slate-200">
                Monatlicher Betrag <span className="num font-semibold">{fmtMoney(amount, cur, 0)}</span>
              </span>
              <input type="range" min={50} max={2000} step={50} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="mt-2 w-full" aria-valuetext={fmtMoney(amount, cur, 0)} />
              <span className="flex justify-between text-[11px] text-slate-400"><span>50</span><span>2’000</span></span>
            </label>
            <div>
              <div className="mb-1 text-sm text-slate-700 dark:text-slate-200">Zeitraum</div>
              <Segmented label="Zeitraum" size="md" value={months} onChange={setMonths} options={[3, 6, 12].map((m) => ({ value: m as 3 | 6 | 12, label: `${m} Monate` }))} />
            </div>
            <div>
              <div className="mb-1 text-sm text-slate-700 dark:text-slate-200">Vergleich mit</div>
              <Segmented label="Benchmark" value={bench} onChange={setBench} options={BENCH.map((k) => ({ value: k, label: snap.series[k]?.name ?? k, disabled: !snap.series[k] }))} />
            </div>
          </div>
          <div className="min-w-0">
            {!etf ? (
              <NoPrices />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                  <Stat label="Eingezahlt" value={fmtMoney(etf.invested, cur, 0)} hint={`${etf.purchases.length} Käufe`} />
                  <Stat label={`Wert ${fund.short}`} value={fmtMoney(etf.value, cur, 0)} hint={<Delta value={etf.gainPct} />} />
                  <Stat label={`Wert ${snap.series[bench]?.name ?? bench}`} value={b ? fmtMoney(b.value, cur, 0) : 'n. v.'} hint={b ? <Delta value={b.gainPct} /> : 'keine Daten'} />
                  <Stat label="Unterschied" value={b ? `${etf.value - b.value >= 0 ? '+' : ''}${fmtNum(etf.value - b.value, 0)}` : 'n. v.'} hint={cur} />
                </div>
                <div className="mt-3">
                  <Expandable title="Sparplan: Wertverlauf">
                    {(ex) => {
                      const series = [
                        { key: 'v', label: `Wert ${fund.short}`, color: SERIES_COLORS.ETF, points: etf.path.map((p) => ({ d: p.d, c: p.value })), area: true, width: 2 },
                        ...(b ? [{ key: 'b', label: `Wert ${snap.series[bench]?.name}`, color: SERIES_COLORS[bench], points: b.path.map((p) => ({ d: p.d, c: p.value })) }] : []),
                        { key: 'i', label: 'Eingezahlt', color: '#94a3b8', points: etf.path.map((p) => ({ d: p.d, c: p.invested })), dashed: true, width: 1.4 },
                      ];
                      return (
                        <>
                          <LineChart ariaLabel="Wertverlauf des Sparplans" height={ex ? Math.max(300, window.innerHeight - 200) : 220} series={series} yFormat={(v) => fmtNum(v, 0)} markers={etf.purchases.map((p) => ({ d: p.d, color: SERIES_COLORS.ETF }))} />
                          <Legend items={series} />
                        </>
                      );
                    }}
                  </Expandable>
                </div>
                <p className="mt-2 text-xs text-slate-500">Erster Kauf {fmtDate(etf.purchases[0].d)}, Bewertung zum Kurs vom {fmtDate(etfDaily[etfDaily.length - 1].d)}.</p>
              </>
            )}
          </div>
        </div>
        {tooShort && etf && (
          <Note tone="warn" className="mt-3">
            Die Kurshistorie von {fund.short} reicht nur für {etf.purchases.length} von {months} Käufen. Das Ergebnis ist entsprechend kürzer und wenig aussagekräftig.
          </Note>
        )}
        <Note className="mt-3">Rückblick mit vergangenen Kursen. Vergangene Entwicklungen sind kein verlässlicher Hinweis auf künftige Ergebnisse.</Note>
      </Card>
    </Section>
  );
}

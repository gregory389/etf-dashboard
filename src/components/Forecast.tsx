import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useDash } from '../state';
import { addMonths, lognormalScenarios, sliceRange, volatility } from '../lib/stats';
import { fmtMoney, fmtNum, fmtPct } from '../lib/format';
import { Card, Note, Section } from './ui';
import { Expandable } from './Expandable';
import { LineChart, Legend } from './LineChart';

const HORIZONS = [1, 3, 5, 10];
const MIN = 1000;
const MAX = 500000;
// Logarithmischer Regler: 0..1000 → 1'000..500'000, gerundet auf schöne Beträge
const toAmount = (s: number) => {
  const raw = MIN * (MAX / MIN) ** (s / 1000);
  const step = raw < 10000 ? 500 : raw < 100000 ? 1000 : 5000;
  return Math.min(MAX, Math.max(MIN, Math.round(raw / step) * step));
};
const toSlider = (a: number) => Math.round((Math.log(a / MIN) / Math.log(MAX / MIN)) * 1000);

export function Forecast() {
  const { fund, etfDaily, cur } = useDash();
  const [amount, setAmount] = useState(10000);
  const [ret, setRet] = useState(5);
  const histVol = volatility(sliceRange(etfDaily, '1J'));
  const defaultVol = histVol ? Math.min(35, Math.max(8, Math.round(histVol * 100))) : 25;
  const [ownVol, setOwnVol] = useState(false);
  const [vol, setVol] = useState(defaultVol);
  const sigma = (ownVol ? vol : defaultVol) / 100;

  const sc = useMemo(() => lognormalScenarios(amount, ret / 100, sigma, HORIZONS), [amount, ret, sigma]);
  const chart = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const ys = Array.from({ length: 11 }, (_, i) => i);
    const all = lognormalScenarios(amount, ret / 100, sigma, ys.slice(1));
    const pt = (i: number, k: 'low' | 'mid' | 'high') => ({ d: addMonths(today, i * 12), c: i === 0 ? amount : all[i - 1][k] });
    return [
      { key: 'high', label: 'Obergrenze (90 %)', color: '#16a34a', points: ys.map((i) => pt(i, 'high')), dashed: true, width: 1.4 },
      { key: 'mid', label: 'Mitte (Median)', color: '#4f46e5', points: ys.map((i) => pt(i, 'mid')), width: 2.2 },
      { key: 'low', label: 'Untergrenze (10 %)', color: '#dc2626', points: ys.map((i) => pt(i, 'low')), dashed: true, width: 1.4 },
    ];
  }, [amount, ret, sigma]);

  return (
    <Section
      id="szenarien"
      title="Zukunftsszenarien (rein spekulativ)"
      icon={Sparkles}
      intro="Ein Rechenbeispiel, keine Vorhersage. Sie wählen Betrag, angenommene jährliche Rendite und Schwankung. Das Modell zeigt dann, in welcher Bandbreite der Wert bei diesen Annahmen liegen könnte."
    >
      <Card>
        <div className="grid gap-5 md:grid-cols-[minmax(0,18rem)_1fr]">
          <div className="space-y-4">
            <label className="block">
              <span className="flex justify-between text-sm text-slate-700 dark:text-slate-200">Anlagebetrag <span className="num font-semibold">{fmtMoney(amount, cur, 0)}</span></span>
              <input type="range" min={0} max={1000} value={toSlider(amount)} onChange={(e) => setAmount(toAmount(Number(e.target.value)))} className="mt-2 w-full" aria-valuetext={fmtMoney(amount, cur, 0)} />
              <span className="flex justify-between text-[11px] text-slate-400"><span>1’000</span><span>500’000</span></span>
            </label>
            <label className="block">
              <span className="flex justify-between text-sm text-slate-700 dark:text-slate-200">Angenommene Rendite p. a. <span className="num font-semibold">{fmtNum(ret, 1)} %</span></span>
              <input type="range" min={-5} max={12} step={0.5} value={ret} onChange={(e) => setRet(Number(e.target.value))} className="mt-2 w-full" aria-valuetext={`${fmtNum(ret, 1)} Prozent`} />
              <span className="flex justify-between text-[11px] text-slate-400"><span>−5 %</span><span>12 %</span></span>
            </label>
            <div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input type="checkbox" checked={ownVol} onChange={(e) => setOwnVol(e.target.checked)} className="accent-indigo-600" />
                Volatilität selbst festlegen
              </label>
              {ownVol ? (
                <label className="mt-2 block">
                  <span className="flex justify-between text-sm text-slate-700 dark:text-slate-200">Volatilität p. a. <span className="num font-semibold">{vol} %</span></span>
                  <input type="range" min={8} max={35} step={1} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="mt-2 w-full" aria-valuetext={`${vol} Prozent`} />
                  <span className="flex justify-between text-[11px] text-slate-400"><span>8 %</span><span>35 %</span></span>
                </label>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  Verwendet: {defaultVol} %{histVol ? `, aus der Schwankung von ${fund.short} im letzten Jahr (${fmtPct(histVol, 1, false)}), begrenzt auf 8 bis 35 %` : ', da keine Kurshistorie vorliegt (Annahme)'}.
                </p>
              )}
            </div>
          </div>
          <div className="min-w-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
                    <th className="py-1.5 pr-2 font-medium">Horizont</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Untergrenze</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Mitte</th>
                    <th className="py-1.5 text-right font-medium">Obergrenze</th>
                  </tr>
                </thead>
                <tbody>
                  {sc.map((s) => (
                    <tr key={s.years} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                      <td className="py-1.5 pr-2">{s.years} {s.years === 1 ? 'Jahr' : 'Jahre'}</td>
                      <td className="num py-1.5 pr-2 text-right text-[var(--color-loss)]">{fmtNum(s.low, 0)}</td>
                      <td className="num py-1.5 pr-2 text-right font-semibold">{fmtNum(s.mid, 0)}</td>
                      <td className="num py-1.5 text-right text-[var(--color-gain)]">{fmtNum(s.high, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Die Mitte ist der Median: Die Hälfte der Modellergebnisse liegt darüber, die Hälfte darunter. Der rechnerische Durchschnitt nach 10 Jahren wäre {fmtMoney(sc[sc.length - 1].mean, cur, 0)}; er liegt höher, weil wenige sehr gute Verläufe ihn nach oben ziehen. Je stärker die Schwankung, desto grösser der Abstand.
            </p>
            <div className="mt-3">
              <Expandable title="Szenarien als Bandbreite">
                {(ex) => (
                  <>
                    <LineChart ariaLabel="Bandbreite der Szenarien über zehn Jahre" height={ex ? Math.max(300, window.innerHeight - 200) : 220} series={chart} baseline={amount} yFormat={(v) => fmtNum(v, 0)} />
                    <Legend items={chart} />
                  </>
                )}
              </Expandable>
            </div>
          </div>
        </div>
        <Note tone="warn" className="mt-4">
          Reine Illustration mit einem Lognormal-Modell: Die Jahresrenditen schwanken zufällig um die gewählte Annahme. Unter- und Obergrenze umfassen die mittleren 80 % der Modellergebnisse, ausserhalb liegen je 10 %. Echte Märkte haben Krisen, Sprünge und Fondsschliessungen, die das Modell nicht abbildet. Beträge in {cur}, ohne Gebühren, Steuern und Inflation. Keine Prognose, keine Anlageberatung.
        </Note>
      </Card>
    </Section>
  );
}

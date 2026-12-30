import { useEffect, useMemo, useRef, useState } from 'react';
import { LineChart as ChartIcon, Pause, Play } from 'lucide-react';
import { useDash } from '../state';
import { RANGES, coversRange, sliceRange, smaSeries, totalReturn, type RangeKey } from '../lib/stats';
import { fmtDate, fmtDateTime, fmtMoney, fmtNum, fmtPct } from '../lib/format';
import { Card, Delta, FreshBadge, NoPrices, Note, Section, Segmented, SERIES_COLORS, Stat, cn } from './ui';
import { Expandable } from './Expandable';
import { LineChart, Legend } from './LineChart';

/** Kopf: Fondsname, Kurs in gewählter Währung, Tagesveränderung. */
export function HeroHeader() {
  const { fund, etfDaily, cur, snap } = useDash();
  const s = fund.series;
  const last = etfDaily[etfDaily.length - 1];
  const prev = etfDaily[etfDaily.length - 2];
  const change = last && prev ? last.c / prev.c - 1 : null;
  const abs = last && prev ? last.c - prev.c : null;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">{fund.theme}</span>
            <span>{fund.issuer}</span>
            {fund.fund.isin.value && <span className="num">ISIN {fund.fund.isin.value}</span>}
            {fund.fund.valor.value && <span className="num">Valor {fund.fund.valor.value}</span>}
            {fund.fund.cusip.value && <span className="num">CUSIP {fund.fund.cusip.value}{!fund.fund.cusip.verified && ' (nicht verifiziert)'}</span>}
          </div>
          <h1 className="mt-1.5 font-serif text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">{fund.name}</h1>
        </div>
        <FreshBadge />
      </div>
      {last ? (
        <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
          <div className="shimmer num text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl dark:text-white" aria-label={`Kurs ${fmtMoney(last.c, cur)}`}>
            {fmtMoney(last.c, cur)}
          </div>
          <div className="pb-1.5 text-sm">
            <Delta value={change} decimals={2} className="text-base" />
            <span className="num ml-2 text-slate-500 dark:text-slate-400">{abs !== null ? `${abs > 0 ? '+' : ''}${fmtNum(abs, 2)} ${cur}` : ''}</span>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              zum Vortag, Schlusskurs vom {fmtDate(last.d)}
              {s && s.currency !== cur && `, umgerechnet aus ${s.currency}`}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4"><NoPrices /></div>
      )}
      {s && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Kursquelle: Yahoo Finance, Symbol <span className="num font-medium">{s.symbol}</span> ({s.currency}). Datenstand {fmtDateTime(snap.generatedAt)}.
        </p>
      )}
    </Card>
  );
}

/** Kursverlauf mit Zeitraumwahl, 50-Tage-Schnitt und Zeitleiste (Wiedergabe). */
export function Hero(props: { playSignal: number }) {
  const { fund, etfDaily, inCur, cur } = useDash();
  const [range, setRange] = useState<RangeKey | '1T'>('1J');
  const [showSma, setShowSma] = useState(true);
  const [reveal, setReveal] = useState(1);
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number | null>(null);

  const intra = inCur(fund.series, 'intra');
  const usesIntra = range === '1T';
  const pts = useMemo(() => (range === '1T' ? intra : sliceRange(etfDaily, range)), [etfDaily, intra, range]);
  const sma = useMemo(() => {
    if (usesIntra) return [];
    const all = smaSeries(etfDaily, 50);
    return pts.length ? all.filter((p) => p.d >= pts[0].d) : [];
  }, [etfDaily, pts, usesIntra]);
  const ret = totalReturn(pts);
  const hi = pts.length ? Math.max(...pts.map((p) => p.c)) : null;
  const lo = pts.length ? Math.min(...pts.map((p) => p.c)) : null;
  const short = !usesIntra && !coversRange(etfDaily, range);

  // Zeitleiste: Leertaste startet/stoppt (Signal aus App), wenn die Zeitleiste aktiv ist
  const firstSignal = useRef(props.playSignal);
  useEffect(() => {
    if (props.playSignal === firstSignal.current) return;
    setPlaying((p) => {
      if (!p && reveal >= 1) setReveal(0.02);
      return !p;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.playSignal]);

  useEffect(() => {
    if (!playing) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setReveal(1);
      setPlaying(false);
      return;
    }
    let t0: number | null = null;
    const startReveal = reveal >= 1 ? 0.02 : reveal;
    const dur = 6000 * (1 - startReveal);
    const step = (t: number) => {
      if (t0 === null) t0 = t;
      const r = Math.min(1, startReveal + ((t - t0) / dur) * (1 - startReveal));
      setReveal(r);
      if (r < 1) raf.current = requestAnimationFrame(step);
      else setPlaying(false);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const toolbar = (
    <>
      <Segmented
        label="Zeitraum"
        value={range}
        onChange={(v) => { setRange(v); setReveal(1); setPlaying(false); }}
        options={[
          { value: '1T' as const, label: '1 T', disabled: intra.length < 2, title: intra.length < 2 ? 'Keine Intraday-Kurse im Datenstand' : 'Heutiger Handelstag' },
          ...RANGES.map((r) => ({ value: r.key, label: r.label })),
        ]}
      />
      <label className="no-print inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
        <input type="checkbox" checked={showSma} onChange={(e) => setShowSma(e.target.checked)} className="accent-indigo-600" />
        50-Tage-Schnitt
      </label>
      <button
        type="button"
        onClick={() => {
          if (!playing && reveal >= 1) setReveal(0.02);
          setPlaying((p) => !p);
        }}
        className="no-print inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
        title="Zeitleiste abspielen oder anhalten (Leertaste)"
      >
        {playing ? <Pause size={14} strokeWidth={1.6} aria-hidden /> : <Play size={14} strokeWidth={1.6} aria-hidden />}
        Zeitleiste
      </button>
    </>
  );

  return (
    <Section
      id="kursverlauf"
      title="Kursverlauf"
      icon={ChartIcon}
      intro={`So hat sich der Kurs von ${fund.short} entwickelt, umgerechnet in ${cur}. Die gestrichelte Linie ist der Durchschnitt der letzten 50 Handelstage. Mit "Zeitleiste" oder der Leertaste wird der Verlauf abgespielt.`}
    >
      <Card>
        {etfDaily.length < 2 ? (
          <NoPrices />
        ) : (
          <>
            <Expandable title={`Kursverlauf ${fund.short} in ${cur}`} toolbar={toolbar}>
              {(ex) => (
                <>
                  <LineChart
                    ariaLabel={`Kursverlauf ${fund.short} in ${cur}, Zeitraum ${range}`}
                    height={ex ? Math.max(320, window.innerHeight - 200) : 300}
                    yFormat={(v) => fmtNum(v, v < 10 ? 2 : v < 1000 ? 1 : 0)}
                    reveal={reveal}
                    intraday={usesIntra}
                    series={[
                      { key: 'etf', label: fund.short, color: SERIES_COLORS.ETF, points: pts, area: true, width: 2 },
                      ...(showSma && sma.length > 1 ? [{ key: 'sma', label: '50-Tage-Schnitt', color: '#94a3b8', points: sma, dashed: true, width: 1.4 }] : []),
                    ]}
                  />
                  <Legend items={[{ key: 'e', label: `${fund.short} (${cur})`, color: SERIES_COLORS.ETF }, ...(showSma ? [{ key: 's', label: '50-Tage-Schnitt', color: '#94a3b8', dashed: true }] : [])]} />
                </>
              )}
            </Expandable>
            <div className={cn('mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4')}>
              <Stat label="Veränderung im Zeitraum" value={<Delta value={ret} />} />
              <Stat label="Höchster Schlusskurs" value={fmtNum(hi, 2)} hint={cur} />
              <Stat label="Tiefster Schlusskurs" value={fmtNum(lo, 2)} hint={cur} />
              <Stat label="Beginn des Zeitraums" value={fmtDate(pts[0]?.d)} hint={usesIntra ? `${pts.length} Kurse (5 Min.)` : `${pts.length} Handelstage`} />
            </div>
            {short && (
              <Note tone="warn" className="mt-3">
                Die Kurshistorie beginnt erst am {fmtDate(etfDaily[0].d)}. Der gewählte Zeitraum ist daher nur teilweise abgedeckt ({fmtPct(ret)} seit Beginn der Daten).
              </Note>
            )}
          </>
        )}
      </Card>
    </Section>
  );
}

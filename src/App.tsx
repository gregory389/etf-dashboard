import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Command, Moon, Printer, RefreshCw, Search, Sun, X, CircleAlert, CircleCheck } from 'lucide-react';
import embedded from './data/snapshot.json';
import type { Currency, FundId, Snapshot } from './types';
import { DashProvider, FUND_ORDER } from './state';
import { loadSiblingSnapshot, fetchLive, type LiveQuote } from './lib/live';
import { freshnessOf } from './lib/text';
import { CURRENCIES } from './lib/currency';
import { fmtDateTime } from './lib/format';
import { Background } from './components/Background';
import { TickerTape } from './components/TickerTape';
import { Hero, HeroHeader } from './components/Hero';
import { MarketMood } from './components/MarketMood';
import { Drivers } from './components/Drivers';
import { Performance } from './components/Performance';
import { MonthlyHeatmap } from './components/MonthlyHeatmap';
import { SavingsPlan } from './components/SavingsPlan';
import { PeerCompare } from './components/PeerCompare';
import { Forecast } from './components/Forecast';
import { Portfolio } from './components/Portfolio';
import { Facts, Knowledge, Metrics } from './components/Facts';
import { News } from './components/News';
import { Calendar } from './components/Calendar';
import { Footer } from './components/Footer';
import { Segmented, cn } from './components/ui';

const SECTIONS = [
  { id: 'kopf', label: 'Übersicht' },
  { id: 'marktlage', label: 'Marktlage' },
  { id: 'kursverlauf', label: 'Kursverlauf' },
  { id: 'beitraege', label: 'Beiträge' },
  { id: 'wertentwicklung', label: 'Vergleich' },
  { id: 'monatsrenditen', label: 'Monate' },
  { id: 'sparplan', label: 'Sparplan' },
  { id: 'vergleich', label: 'Fonds' },
  { id: 'szenarien', label: 'Szenarien' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'kennzahlen', label: 'Kennzahlen' },
  { id: 'fakten', label: 'Fakten' },
  { id: 'nachrichten', label: 'Nachrichten' },
  { id: 'kalender', label: 'Kalender' },
  { id: 'hintergrund', label: 'Hintergrund' },
];

const store = {
  get(k: string): string | null {
    try { return localStorage.getItem(k); } catch { return null; }
  },
  set(k: string, v: string) {
    try { localStorage.setItem(k, v); } catch { /* privater Modus */ }
  },
};

function zurichDay(iso: string): string {
  return new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
}

/** Übernimmt Live-Kurse in eine Kopie des Snapshots. */
function mergeLive(s: Snapshot, quotes: Record<string, LiveQuote>): Snapshot {
  const etfs = { ...s.etfs };
  for (const id of FUND_ORDER) {
    const e = etfs[id];
    const q = e.series ? quotes[e.series.symbol] : undefined;
    if (!e.series || !q) continue;
    const daily = [...e.series.daily];
    const d = zurichDay(q.time);
    if (daily.length && daily[daily.length - 1].d === d) daily[daily.length - 1] = { d, c: q.price };
    else if (!daily.length || daily[daily.length - 1].d < d) daily.push({ d, c: q.price });
    etfs[id] = { ...e, series: { ...e.series, daily, intra: q.intra.length ? q.intra : e.series.intra } };
  }
  return { ...s, etfs };
}

interface Toast { id: number; text: string; tone: 'info' | 'warn'; compact?: boolean }

export default function App() {
  const [snap, setSnap] = useState<Snapshot>(embedded as unknown as Snapshot);
  const [live, setLive] = useState(false);
  const [fundId, setFundId] = useState<FundId>(() => {
    const v = store.get('etf.fund') as FundId | null;
    return v && FUND_ORDER.includes(v) ? v : ((embedded as unknown as Snapshot).defaultFund ?? 'wcbr');
  });
  const [cur, setCur] = useState<Currency>(() => {
    const v = store.get('etf.cur') as Currency | null;
    return v && CURRENCIES.includes(v) ? v : 'EUR';
  });
  const [dark, setDark] = useState<boolean>(() => {
    const v = store.get('etf.theme');
    if (v) return v === 'dark';
    return true; // Standard: dunkler Modus mit schwarzem Hintergrund (besser lesbar); Hellmodus per Knopf
  });
  const [tickerPaused, setTickerPaused] = useState(() => store.get('etf.tickerPaused') === '1');
  const [toast, setToast] = useState<Toast | null>(null);
  const [palette, setPalette] = useState(false);
  const [busy, setBusy] = useState(false);
  const [playSignal, setPlaySignal] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const snapRef = useRef(snap);
  snapRef.current = snap;

  useEffect(() => { store.set('etf.fund', fundId); }, [fundId]);
  useEffect(() => { store.set('etf.cur', cur); }, [cur]);
  useEffect(() => { store.set('etf.tickerPaused', tickerPaused ? '1' : '0'); }, [tickerPaused]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const showToast = useCallback((text: string, tone: Toast['tone'] = 'info', compact = false) => setToast({ id: Date.now(), text, tone, compact }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.compact ? 4000 : 7000);
    return () => clearTimeout(t);
  }, [toast]);

  const refresh = useCallback(async (manual: boolean) => {
    setBusy(true);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    let base = snapRef.current;
    let newer = false;
    try {
      const sib = await loadSiblingSnapshot(base.generatedAt, ctrl.signal);
      if (sib) {
        base = sib;
        newer = true;
        setSnap(sib);
        setLive(false);
      }
      const syms = FUND_ORDER.map((id) => base.etfs[id]?.series?.symbol).filter((s): s is string => !!s);
      if (!syms.length) throw new Error('Keine Symbole im Datenstand; Live-Abruf übersprungen.');
      const quotes = await fetchLive(syms, ctrl.signal);
      setSnap(mergeLive(base, quotes));
      setLive(true);
      if (manual) showToast('Live-Kurse geladen.');
    } catch (e) {
      const msg = (e as Error)?.name === 'AbortError' ? 'Zeitüberschreitung beim Live-Abruf.' : (e as Error)?.message ?? 'Live-Abruf fehlgeschlagen.';
      // Beim Öffnen nur ein kleiner Hinweis in der Ecke, der nichts verdeckt; ausführlich nur nach manuellem Aktualisieren.
      if (manual) showToast(`${msg} ${newer ? 'Neuerer Datenstand übernommen' : 'Angezeigt wird der Datenstand'} vom ${fmtDateTime(base.generatedAt)}.`, 'warn');
      else showToast(`Kein Live-Abruf möglich. Datenstand ${fmtDateTime(base.generatedAt)}.`, 'warn', true);
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }, [showToast]);

  useEffect(() => {
    void refresh(false);
  }, [refresh]);

  // Tastenkürzel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (typing || e.metaKey || e.ctrlKey || e.altKey || palette) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        void refresh(true);
      } else if (e.key === ' ' && !(t && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'SUMMARY'))) {
        e.preventDefault();
        setTickerPaused((p) => !p);
        setPlaySignal((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [refresh, palette]);

  const freshness = freshnessOf(snap.generatedAt, live, now);

  const commands = useMemo(
    () => [
      ...SECTIONS.map((s) => ({ id: 'go-' + s.id, label: `Gehe zu: ${s.label}`, run: () => document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' }) })),
      ...FUND_ORDER.map((id) => ({ id: 'fund-' + id, label: `Fonds wählen: ${snap.etfs[id].short} (${snap.etfs[id].name})`, run: () => setFundId(id) })),
      ...CURRENCIES.map((c) => ({ id: 'cur-' + c, label: `Währung: ${c}`, run: () => setCur(c) })),
      { id: 'refresh', label: 'Aktualisieren (R)', run: () => void refresh(true) },
      { id: 'ticker', label: tickerPaused ? 'Ticker starten (Leertaste)' : 'Ticker anhalten (Leertaste)', run: () => setTickerPaused((p) => !p) },
      { id: 'theme', label: dark ? 'Hellmodus' : 'Dunkelmodus', run: () => setDark((d) => !d) },
      { id: 'print', label: 'Drucken', run: () => window.print() },
    ],
    [snap, refresh, tickerPaused, dark],
  );

  return (
    <DashProvider snap={snap} fundId={fundId} cur={cur} freshness={freshness}>
      <Background />
      <div className="min-h-screen text-slate-800 dark:text-slate-200">
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-md dark:border-zinc-800 dark:bg-black/80">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-3 py-2 sm:px-5">
            <div className="mr-auto min-w-0 basis-full sm:basis-auto">
              <div className="truncate font-serif text-base font-semibold text-slate-900 dark:text-slate-50">Themen-ETFs im Überblick</div>
              <div className="hidden truncate text-[11px] text-slate-500 sm:block">Cybersecurity und Quantencomputing, reine Information</div>
            </div>
            <label className="no-print sr-only" htmlFor="fund">Fonds</label>
            <select
              id="fund"
              value={fundId}
              onChange={(e) => setFundId(e.target.value as FundId)}
              className="no-print h-8 max-w-[6rem] rounded-lg sm:max-w-[11rem] border border-slate-200 bg-white px-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {FUND_ORDER.map((id) => <option key={id} value={id}>{snap.etfs[id].short} ({snap.etfs[id].theme === 'Cybersecurity' ? 'Cyber' : 'Quanten'})</option>)}
            </select>
            <Segmented label="Währung" value={cur} onChange={setCur} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
            <div className="no-print ml-auto flex items-center gap-0.5">
              <IconBtn label="Aktualisieren (R)" onClick={() => void refresh(true)}><RefreshCw size={16} strokeWidth={1.6} className={cn(busy && 'animate-spin')} aria-hidden /></IconBtn>
              <IconBtn label={dark ? 'Hellmodus' : 'Dunkelmodus'} onClick={() => setDark((d) => !d)}>{dark ? <Sun size={16} strokeWidth={1.6} aria-hidden /> : <Moon size={16} strokeWidth={1.6} aria-hidden />}</IconBtn>
              <IconBtn label="Drucken" onClick={() => window.print()} className="hidden sm:inline-flex"><Printer size={16} strokeWidth={1.6} aria-hidden /></IconBtn>
              <IconBtn label="Befehlspalette (Strg+K)" onClick={() => setPalette(true)}><Command size={16} strokeWidth={1.6} aria-hidden /></IconBtn>
            </div>
          </div>
          <nav aria-label="Abschnitte" className="no-print mx-auto max-w-6xl overflow-x-auto px-3 pb-1.5 sm:px-5 [scrollbar-width:none]">
            <ul className="flex gap-1 whitespace-nowrap">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="inline-block rounded-full px-2.5 py-0.5 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100">{s.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <TickerTape paused={tickerPaused} onToggle={() => setTickerPaused((p) => !p)} />
        </header>

        <main className="mx-auto max-w-6xl space-y-10 px-3 py-6 sm:px-5">
          <div id="kopf" className="scroll-mt-32"><HeroHeader /></div>
          <MarketMood />
          <Hero playSignal={playSignal} />
          <Drivers />
          <Performance />
          <MonthlyHeatmap />
          <SavingsPlan />
          <PeerCompare onSelect={(id) => { setFundId(id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          <Forecast />
          <Portfolio />
          <Metrics />
          <Facts />
          <News />
          <Calendar />
          <Knowledge />
          <Footer />
        </main>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className={cn(
              'no-print fixed z-[90] flex items-start gap-2 rounded-xl border shadow-lg',
              toast.compact
                ? 'bottom-3 right-3 max-w-[min(20rem,calc(100vw-1.5rem))] px-2.5 py-1.5 text-xs opacity-95'
                : 'inset-x-3 bottom-3 mx-auto max-w-lg px-3 py-2.5 text-sm sm:bottom-5',
              toast.tone === 'warn'
                ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-950 dark:text-amber-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-950 dark:text-emerald-100',
            )}
          >
            {toast.tone === 'warn' ? <CircleAlert size={toast.compact ? 14 : 18} strokeWidth={1.6} className="mt-0.5 shrink-0" aria-hidden /> : <CircleCheck size={18} strokeWidth={1.6} className="mt-0.5 shrink-0" aria-hidden />}
            <span className="flex-1">{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Hinweis schliessen" className="rounded p-0.5 hover:bg-black/5"><X size={16} strokeWidth={1.6} aria-hidden /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {palette && <Palette commands={commands} onClose={() => setPalette(false)} />}
    </DashProvider>
  );
}

function IconBtn(props: { label: string; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-label={props.label}
      title={props.label}
      className={cn('inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white', props.className)}
    >
      {props.children}
    </button>
  );
}

function Palette(props: { commands: { id: string; label: string; run: () => void }[]; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const list = props.commands.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));
  const run = (c?: { run: () => void }) => {
    if (!c) return;
    props.onClose();
    setTimeout(c.run, 0);
  };
  return (
    <div className="no-print fixed inset-0 z-[95] flex items-start justify-center bg-slate-900/30 p-3 pt-[12vh] backdrop-blur-sm" onMouseDown={props.onClose}>
      <div role="dialog" aria-modal="true" aria-label="Befehlspalette" className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-slate-100 px-3 dark:border-slate-800">
          <Search size={16} strokeWidth={1.6} className="text-slate-400" aria-hidden />
          <input
            autoFocus
            value={q}
            onChange={(e) => { setQ(e.target.value); setI(0); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') props.onClose();
              else if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(list.length - 1, x + 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
              else if (e.key === 'Enter') run(list[i]);
            }}
            placeholder="Befehl suchen, z. B. Sparplan, CHF, QNTM"
            aria-label="Befehl suchen"
            className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          <kbd className="rounded bg-slate-100 px-1.5 text-[10px] text-slate-500 dark:bg-slate-800">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto py-1" role="listbox">
          {list.map((c, k) => (
            <li key={c.id} role="option" aria-selected={k === i}>
              <button
                type="button"
                onMouseEnter={() => setI(k)}
                onClick={() => run(c)}
                className={cn('w-full px-3 py-2 text-left text-sm', k === i ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-400/10 dark:text-indigo-100' : 'text-slate-700 dark:text-slate-200')}
              >
                {c.label}
              </button>
            </li>
          ))}
          {!list.length && <li className="px-3 py-3 text-sm text-slate-500">Kein Befehl gefunden.</li>}
        </ul>
      </div>
    </div>
  );
}

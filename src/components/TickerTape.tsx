import { Pause, Play } from 'lucide-react';
import { useDash, FUND_ORDER } from '../state';
import { fmtNum, fmtPct } from '../lib/format';
import { cn } from './ui';

interface Item { key: string; label: string; price: number; change: number | null; currency: string }

/** Laufband mit Fonds und Indizes. Pause wird im Browser gespeichert (siehe App). */
export function TickerTape(props: { paused: boolean; onToggle: () => void }) {
  const { snap } = useDash();
  const items: Item[] = [];
  for (const id of FUND_ORDER) {
    const s = snap.etfs[id]?.series;
    if (s && s.daily.length > 1) {
      const a = s.daily[s.daily.length - 2].c;
      const b = s.daily[s.daily.length - 1].c;
      items.push({ key: id, label: snap.etfs[id].short, price: b, change: b / a - 1, currency: s.currency });
    }
  }
  for (const s of Object.values(snap.series)) {
    if (s.daily.length > 1) {
      const a = s.daily[s.daily.length - 2].c;
      const b = s.daily[s.daily.length - 1].c;
      items.push({ key: s.key, label: s.name, price: b, change: b / a - 1, currency: s.currency });
    }
  }
  const row = (dup: boolean) =>
    items.map((i) => (
      <span key={(dup ? 'd' : '') + i.key} className={cn('inline-flex items-center gap-2 px-4 text-xs', dup && 'ticker-dup')} aria-hidden={dup}>
        <span className="font-medium text-slate-700 dark:text-slate-200">{i.label}</span>
        <span className="num text-slate-500 dark:text-slate-400">{fmtNum(i.price, 2)}</span>
        <span className={cn('num', i.change !== null && i.change > 0 ? 'text-[var(--color-gain)]' : i.change !== null && i.change < 0 ? 'text-[var(--color-loss)]' : 'text-slate-500')}>
          {fmtPct(i.change, 2)}
        </span>
      </span>
    ));
  return (
    <div className="no-print flex items-center gap-2 border-y border-slate-200/70 bg-white/50 py-1.5 backdrop-blur dark:border-zinc-800 dark:bg-black/60">
      <button
        type="button"
        onClick={props.onToggle}
        className="ml-2 shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        aria-label={props.paused ? 'Ticker starten (Leertaste)' : 'Ticker anhalten (Leertaste)'}
        title={props.paused ? 'Ticker starten (Leertaste)' : 'Ticker anhalten (Leertaste)'}
      >
        {props.paused ? <Play size={14} strokeWidth={1.6} aria-hidden /> : <Pause size={14} strokeWidth={1.6} aria-hidden />}
      </button>
      <div className="min-w-0 flex-1 overflow-hidden" aria-label="Kursticker, Tagesveränderung zum Vortag in Handelswährung">
        {items.length === 0 ? (
          <span className="px-2 text-xs text-slate-500">Keine Kurse im Datenstand.</span>
        ) : (
          <div className={cn('ticker-track', props.paused && 'paused')}>
            {row(false)}
            {row(true)}
          </div>
        )}
      </div>
    </div>
  );
}

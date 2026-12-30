import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion, useReducedMotion } from 'framer-motion';
import { CircleAlert, ExternalLink, Info, Radio, Database, Clock } from 'lucide-react';
import type { Fact, Freshness, Source } from '../types';
import { useDash } from '../state';
import { FRESH_LABEL } from '../lib/text';
import { fmtDate, fmtDateTime, fmtPct } from '../lib/format';

export function cn(...c: ClassValue[]) {
  return twMerge(clsx(c));
}

export const ICON = { size: 18, strokeWidth: 1.6, 'aria-hidden': true } as const;

export function Card(props: { className?: string; children: React.ReactNode; id?: string }) {
  return (
    <div
      id={props.id}
      className={cn(
        'card rounded-2xl border border-slate-200/70 bg-gradient-to-b from-white/90 to-white/70 p-4 shadow-[0_1px_2px_rgba(15,23,42,.04),0_8px_24px_-12px_rgba(15,23,42,.12)] backdrop-blur sm:p-5',
        'dark:border-zinc-800 dark:from-zinc-900/90 dark:to-zinc-950/90 dark:shadow-[0_8px_24px_-12px_rgba(0,0,0,.9)]',
        props.className,
      )}
    >
      {props.children}
    </div>
  );
}

export function Section(props: {
  id: string;
  title: string;
  intro: React.ReactNode;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  children: React.ReactNode;
  actions?: React.ReactNode;
  fresh?: boolean;
}) {
  const reduce = useReducedMotion();
  const Icon = props.icon;
  return (
    <motion.section
      id={props.id}
      aria-labelledby={`${props.id}-title`}
      className="scroll-mt-32"
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 max-w-3xl">
          <h2 id={`${props.id}-title`} className="flex items-center gap-2 font-serif text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
            <span className="text-indigo-600 dark:text-indigo-400"><Icon size={22} strokeWidth={1.6} /></span>
            {props.title}
            {props.fresh !== false && <FreshBadge />}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{props.intro}</p>
        </div>
        {props.actions && <div className="no-print flex flex-wrap items-center gap-2">{props.actions}</div>}
      </div>
      {props.children}
    </motion.section>
  );
}

const FRESH_STYLE: Record<Freshness, string> = {
  live: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/30',
  snapshot: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-400/10 dark:text-indigo-300 dark:ring-indigo-400/30',
  stale: 'bg-amber-50 text-amber-800 ring-amber-600/30 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/30',
};
const FRESH_ICON: Record<Freshness, typeof Radio> = { live: Radio, snapshot: Database, stale: Clock };

/** Stand-Hinweis: Live, Snapshot oder veraltet. */
export function FreshBadge(props: { className?: string }) {
  const { freshness, snap } = useDash();
  const Icon = FRESH_ICON[freshness];
  const title =
    freshness === 'live'
      ? 'Live abgerufen'
      : `Datenstand ${fmtDateTime(snap.generatedAt)}${freshness === 'stale' ? ', älter als 20 Stunden' : ''}`;
  return (
    <span
      title={title}
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[11px] font-medium ring-1 ring-inset', FRESH_STYLE[freshness], props.className)}
    >
      <Icon size={12} strokeWidth={1.6} aria-hidden />
      {FRESH_LABEL[freshness]}
    </span>
  );
}

export function SourceLink(props: { source?: Source; className?: string }) {
  const s = props.source;
  if (!s) return <span className={cn('text-xs text-slate-500', props.className)}>Quelle: nicht verifiziert</span>;
  const asOf = s.asOf ? `, Stand ${/^\d{4}-\d{2}-\d{2}$/.test(s.asOf.slice(0, 10)) ? fmtDate(s.asOf.slice(0, 10)) + s.asOf.slice(10) : s.asOf}` : '';
  return (
    <span className={cn('text-xs text-slate-500 dark:text-slate-400', props.className)}>
      Quelle:{' '}
      {s.url ? (
        <a href={s.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 underline decoration-slate-300 underline-offset-2 hover:text-indigo-600 dark:decoration-slate-600">
          {s.label}
          <ExternalLink size={11} strokeWidth={1.6} aria-hidden />
        </a>
      ) : (
        s.label
      )}
      {asOf}
    </span>
  );
}

/** Zeigt eine Angabe mit Einheit oder "nicht verifiziert". */
export function FactValue(props: { fact: Fact<string | number>; format?: (v: string | number) => string }) {
  const { fact } = props;
  if (fact.value === null) {
    return <span className="text-sm italic text-amber-700 dark:text-amber-400">nicht verifiziert</span>;
  }
  const txt = props.format ? props.format(fact.value) : String(fact.value);
  return (
    <span className="num">
      {txt}
      {!fact.verified && <span className="ml-1 text-xs italic text-amber-700 dark:text-amber-400">(nicht verifiziert)</span>}
    </span>
  );
}

export function Segmented<T extends string | number>(props: {
  value: T;
  options: { value: T; label: string; disabled?: boolean; title?: string }[];
  onChange: (v: T) => void;
  label: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div role="radiogroup" aria-label={props.label} className="no-print inline-flex max-w-full flex-wrap gap-0.5 rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800/80">
      {props.options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === props.value}
          disabled={o.disabled}
          title={o.title}
          onClick={() => props.onChange(o.value)}
          className={cn(
            'rounded-[10px] px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:text-slate-100',
            props.size === 'md' && 'px-3 py-1.5 text-sm',
            o.value === props.value && 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Delta(props: { value: number | null | undefined; decimals?: number; className?: string }) {
  const v = props.value;
  const color = v === null || v === undefined || !Number.isFinite(v) ? 'text-slate-500' : v > 0 ? 'text-[var(--color-gain)]' : v < 0 ? 'text-[var(--color-loss)]' : 'text-slate-600';
  return <span className={cn('num font-medium', color, props.className)}>{fmtPct(v, props.decimals ?? 1)}</span>;
}

export function Stat(props: { label: string; value: React.ReactNode; hint?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0 rounded-xl bg-slate-50/80 px-3 py-2.5 dark:bg-slate-800/50', props.className)}>
      <div className="text-xs text-slate-500 dark:text-slate-400">{props.label}</div>
      <div className="num mt-0.5 truncate text-lg font-semibold text-slate-900 dark:text-slate-50">{props.value}</div>
      {props.hint && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{props.hint}</div>}
    </div>
  );
}

export function Empty(props: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400', props.className)}>
      <Info {...ICON} className="mt-0.5 shrink-0" />
      <div>{props.children}</div>
    </div>
  );
}

export function Note(props: { children: React.ReactNode; tone?: 'info' | 'warn'; className?: string }) {
  const warn = props.tone === 'warn';
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed',
        warn ? 'bg-amber-50 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200' : 'bg-slate-100/80 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300',
        props.className,
      )}
    >
      {warn ? <CircleAlert size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" aria-hidden /> : <Info size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" aria-hidden />}
      <span>{props.children}</span>
    </p>
  );
}

/** Text für fehlende Kursdaten. */
export function NoPrices(props: { what?: string }) {
  const { fund, snap } = useDash();
  return (
    <Empty>
      Für {props.what ?? fund.short} sind im Datenstand vom {fmtDateTime(snap.generatedAt)} keine Kursdaten enthalten.
      {fund.series ? ' Die Umrechnung in die gewählte Währung ist mangels Wechselkurs nicht möglich.' : ' Der Abruf ist fehlgeschlagen oder das Symbol ist beim Kursanbieter nicht verfügbar.'} Es werden keine Werte geschätzt.
    </Empty>
  );
}

export const SERIES_COLORS: Record<string, string> = {
  ETF: '#4f46e5',
  ACWI: '#0891b2',
  SPX: '#d97706',
  NDX: '#7c3aed',
  SX5E: '#2563eb',
  N225: '#db2777',
  EEM: '#059669',
  SMI: '#dc2626',
  SPI: '#9a3412',
  wcbr: '#4f46e5',
  qntm: '#0891b2',
  boreas: '#d97706',
  corgi: '#db2777',
};

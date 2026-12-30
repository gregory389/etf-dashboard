import { useState } from 'react';
import { cn } from './ui';

export interface WaterfallRow {
  key: string;
  label: string;
  value: number;
  /** Summenzeile (Start/Ende): Balken ab 0 */
  total?: boolean;
  detail?: string;
}

/**
 * Interaktiver Wasserfall als Zeilen: links Bezeichnung, Mitte Balken (von laufender Summe zu laufender Summe),
 * rechts Wert. Zeilen sind fokussierbar; Klick zeigt die Erklärung.
 */
export function Waterfall(props: { rows: WaterfallRow[]; format: (v: number) => string; formatDelta: (v: number) => string }) {
  const [active, setActive] = useState<string | null>(null);
  const steps: { row: WaterfallRow; from: number; to: number }[] = [];
  let acc = 0;
  for (const r of props.rows) {
    if (r.total) {
      steps.push({ row: r, from: 0, to: r.value });
      acc = r.value;
    } else {
      steps.push({ row: r, from: acc, to: acc + r.value });
      acc += r.value;
    }
  }
  const vals = steps.flatMap((s) => [s.from, s.to]);
  const nonTotal = steps.filter((s) => !s.row.total).flatMap((s) => [s.from, s.to]);
  // Skala: Summenbalken würden kleine Beiträge unsichtbar machen; daher Bereich um die Bewegungen
  let lo = Math.min(...(nonTotal.length ? nonTotal : vals));
  let hi = Math.max(...(nonTotal.length ? nonTotal : vals));
  const pad = (hi - lo || Math.abs(hi) || 1) * 0.15;
  lo -= pad;
  hi += pad;
  const pos = (v: number) => ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * 100;

  return (
    <ul className="space-y-1" role="list">
      {steps.map(({ row, from, to }) => {
        const up = row.total ? null : to >= from;
        const l = row.total ? 0 : pos(Math.min(from, to));
        const r = row.total ? pos(to) : pos(Math.max(from, to));
        const isActive = active === row.key;
        return (
          <li key={row.key}>
            <button
              type="button"
              onClick={() => setActive(isActive ? null : row.key)}
              onMouseEnter={() => setActive(row.key)}
              onFocus={() => setActive(row.key)}
              aria-expanded={isActive}
              className={cn(
                'grid w-full grid-cols-[6.5rem_1fr_6.5rem] items-center gap-2 rounded-lg px-2 py-1 text-left text-sm transition-colors sm:grid-cols-[9rem_1fr_8rem]',
                isActive ? 'bg-indigo-50 dark:bg-indigo-400/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50',
              )}
            >
              <span className={cn('truncate', row.total ? 'font-semibold text-slate-900 dark:text-slate-50' : 'text-slate-600 dark:text-slate-300')}>{row.label}</span>
              <span className="relative h-5 rounded bg-slate-100/70 dark:bg-slate-800/60">
                <span
                  className={cn(
                    'absolute top-0.5 bottom-0.5 rounded-sm',
                    row.total ? 'bg-slate-400/70 dark:bg-slate-500/70' : up ? 'bg-[var(--color-gain)]/80' : 'bg-[var(--color-loss)]/80',
                  )}
                  style={{ left: `${l}%`, width: `${Math.max(0.6, r - l)}%` }}
                />
              </span>
              <span
                className={cn(
                  'num text-right font-medium',
                  row.total ? 'text-slate-900 dark:text-slate-50' : up ? 'text-[var(--color-gain)]' : 'text-[var(--color-loss)]',
                )}
              >
                {row.total ? props.format(row.value) : props.formatDelta(row.value)}
              </span>
            </button>
            {isActive && row.detail && <p className="px-2 pb-1 text-xs text-slate-500 dark:text-slate-400">{row.detail}</p>}
          </li>
        );
      })}
    </ul>
  );
}

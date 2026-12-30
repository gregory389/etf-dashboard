import { CalendarDays } from 'lucide-react';
import { useDash } from '../state';
import { fmtDate } from '../lib/format';
import { Card, Empty, Section, SourceLink } from './ui';

export function Calendar() {
  const { snap, fund } = useDash();
  const now = Date.now() - 864e5;
  const items = snap.calendar.filter((c) => Date.parse(c.date) >= now).slice(0, 12);
  const holdings = fund.holdings.items.map((h) => h.name.toLowerCase());
  return (
    <Section id="kalender" title="Kalender" icon={CalendarDays} intro="Termine, die den Kurs bewegen können, vor allem Quartalszahlen grosser Positionen. Markiert sind Firmen, die zu den grössten Positionen des gewählten Fonds gehören.">
      <Card>
        {items.length ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((c) => {
              const name = c.title.replace('Quartalszahlen ', '').toLowerCase();
              const inFund = holdings.some((h) => h.startsWith(name.split(' ')[0]));
              return (
                <li key={c.date + c.title} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                  <span className="num w-24 shrink-0 text-sm text-slate-500">{fmtDate(c.date)}</span>
                  <span className="min-w-0 flex-1 text-sm text-slate-900 dark:text-slate-50">
                    {c.title}
                    {inFund && <span className="ml-2 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">im Fonds</span>}
                  </span>
                  <SourceLink source={c.source} />
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Keine bevorstehenden Termine im Datenstand. Termine werden beim stündlichen Abruf von Yahoo Finance geladen, sofern verfügbar.</Empty>
        )}
        <p className="mt-2 text-xs text-slate-500">Termine können sich verschieben. Massgeblich sind die Angaben der Unternehmen.</p>
      </Card>
    </Section>
  );
}

import { Newspaper, ExternalLink } from 'lucide-react';
import { useDash } from '../state';
import { fmtDateTime } from '../lib/format';
import { Card, Empty, Section } from './ui';

export function News() {
  const { fund } = useDash();
  const items = [...fund.news].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 8);
  const sym = fund.series?.symbol ?? fund.yahooCandidates[0];
  return (
    <Section id="nachrichten" title="Nachrichten" icon={Newspaper} intro="Aktuelle Schlagzeilen, die Yahoo Finance dem Fonds zuordnet. Die Auswahl trifft der Anbieter; sie sagt nichts über die Bedeutung für den Kurs aus.">
      <Card>
        {items.length ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((n) => (
              <li key={n.url} className="py-2">
                <a href={n.url} target="_blank" rel="noreferrer noopener" className="group flex items-start justify-between gap-3">
                  <span>
                    <span className="text-sm font-medium text-slate-900 group-hover:text-indigo-600 dark:text-slate-50 dark:group-hover:text-indigo-300">{n.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{n.publisher}, {fmtDateTime(n.time)}</span>
                  </span>
                  <ExternalLink size={14} strokeWidth={1.6} className="mt-1 shrink-0 text-slate-400" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Im Datenstand sind keine Nachrichten zu {fund.short} enthalten.</Empty>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Quelle: Yahoo Finance.{' '}
          <a className="underline underline-offset-2 hover:text-indigo-600" href={`https://finance.yahoo.com/quote/${encodeURIComponent(sym)}/news`} target="_blank" rel="noreferrer noopener">Weitere Meldungen zu {sym}</a>
        </p>
      </Card>
    </Section>
  );
}

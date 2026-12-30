import { useDash } from '../state';
import { fmtDateTime } from '../lib/format';
import { SourceLink } from './ui';
import type { Source } from '../types';

export function Footer() {
  const { snap } = useDash();
  const sources = new Map<string, Source>();
  for (const e of Object.values(snap.etfs)) {
    for (const f of Object.values(e.fund)) {
      if (f && typeof f === 'object' && 'source' in f && f.source?.url) sources.set(f.source.url, f.source);
    }
    if (e.holdings.source?.url) sources.set(e.holdings.source.url + '#h', e.holdings.source);
    if (e.yahooSymbolSource.url) sources.set(e.yahooSymbolSource.url, e.yahooSymbolSource);
  }
  for (const p of snap.peers) {
    if (p.ter.source?.url) sources.set(p.ter.source.url, p.ter.source);
    if (p.source.url) sources.set(p.source.url, p.source);
  }
  return (
    <footer className="mt-12 border-t border-slate-200 pt-6 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
      <p className="max-w-3xl text-sm text-slate-700 dark:text-slate-300">
        <strong>Reine Information.</strong> Diese Seite ist keine Anlageberatung und keine Kauf- oder Verkaufsempfehlung. Vergangene Entwicklungen sind kein verlässlicher Hinweis auf künftige Ergebnisse. Szenarien sind Rechenbeispiele, keine Prognosen. Prüfen Sie vor einem Kauf das Basisinformationsblatt des Anbieters und ob der Fonds in Ihrem Land vertrieben werden darf.
      </p>
      <h2 className="mt-5 mb-1 font-medium text-slate-700 dark:text-slate-200">Quellen</h2>
      <ul className="space-y-0.5">
        <li>Kurse, Indizes, Wechselkurse, Nachrichten und Termine: Yahoo Finance (verzögert), abgerufen beim Erstellen des Datenstands. MSCI ACWI und Schwellenländer werden über US-ETFs (ACWI, EEM) abgebildet.</li>
        {[...sources.values()].map((s, i) => (
          <li key={i}><SourceLink source={s} /></li>
        ))}
      </ul>
      <p className="mt-4">
        Datenstand {fmtDateTime(snap.generatedAt)} (Zeitzone Zürich). Aktualisierung werktags stündlich von 07 bis 18 Uhr.
        Zahlenformat: Tausender mit Apostroph, Dezimalkomma. Tastatur: R aktualisiert, Leertaste steuert Ticker und Zeitleiste, Strg+K oder Cmd+K öffnet die Befehlspalette.
      </p>
      {snap.errors.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer">Hinweise zum letzten Datenabruf ({snap.errors.length})</summary>
          <ul className="mt-1 list-disc pl-5">
            {snap.errors.slice(0, 40).map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </details>
      )}
    </footer>
  );
}

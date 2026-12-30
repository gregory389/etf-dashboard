import { BookOpen, ClipboardList, SlidersHorizontal, Gauge, ChevronDown } from 'lucide-react';
import { useDash } from '../state';
import { alignTo, beta, cagr, correlation, maxDrawdown, simpleReturns, sliceRange, volatility } from '../lib/stats';
import { fmtDate, fmtNum, fmtPct } from '../lib/format';
import type { Fact } from '../types';
import { Card, FactValue, NoPrices, Note, Section, SourceLink, Stat } from './ui';

/** Kennzahlen aus den Kursen. */
export function Metrics() {
  const { fund, etfDaily, snap, inCur, cur } = useDash();
  const y = sliceRange(etfDaily, '1J');
  const acwi = inCur(snap.series.ACWI);
  const al = y.length > 2 && acwi.length ? alignTo(y, acwi) : null;
  const rE = al ? simpleReturns(al.base) : [];
  const rA = al ? simpleReturns(al.other) : [];
  const dd = maxDrawdown(etfDaily);
  return (
    <Section id="kennzahlen" title="Kennzahlen" icon={Gauge} intro={`Aus den Tageskursen berechnet, in ${cur}. Volatilität misst, wie stark der Kurs schwankt; Beta, wie stark er im Vergleich zum Weltmarkt (MSCI ACWI) mitschwingt.`}>
      <Card>
        {etfDaily.length < 3 ? (
          <NoPrices />
        ) : (
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
            <Stat label="Volatilität 1 J" value={fmtPct(volatility(y), 1, false)} hint="annualisiert" />
            <Stat label="Rendite p. a." value={fmtPct(cagr(etfDaily))} hint={`seit ${fmtDate(etfDaily[0].d)}`} />
            <Stat label="Grösster Rückgang" value={fmtPct(dd?.max ?? null)} hint={dd ? `${fmtDate(dd.peakDate)} bis ${fmtDate(dd.troughDate)}` : ''} />
            <Stat label="Erholt am" value={dd?.recoveryDate ? fmtDate(dd.recoveryDate) : dd && dd.max < 0 ? 'noch nicht' : 'n. v.'} />
            <Stat label="Beta zum ACWI (1 J)" value={fmtNum(beta(rE, rA), 2)} hint="tägliche Renditen" />
            <Stat label="Korrelation zum ACWI" value={fmtNum(correlation(rE, rA), 2)} hint="1 = gleichläufig" />
          </div>
        )}
        <Note className="mt-3">Kennzahlen beschreiben die Vergangenheit. Bei kurzer Historie (z. B. {fund.short === 'QQCC' || fund.short === 'CQTM' ? fund.short : 'jungen Fonds'}) sind sie wenig aussagekräftig.</Note>
      </Card>
    </Section>
  );
}

const ROWS: { key: keyof ReturnType<typeof useDash>['fund']['fund']; label: string; fmt?: (v: string | number) => string }[] = [
  { key: 'isin', label: 'ISIN' },
  { key: 'valor', label: 'Valor' },
  { key: 'cusip', label: 'CUSIP' },
  { key: 'index', label: 'Index' },
  { key: 'ter', label: 'Laufende Kosten (TER)', fmt: (v) => fmtNum(Number(v), 2) + ' % p. a.' },
  { key: 'replication', label: 'Replikation' },
  { key: 'distribution', label: 'Ertragsverwendung' },
  { key: 'fundCurrency', label: 'Fondswährung' },
  { key: 'domicile', label: 'Domizil' },
  { key: 'inception', label: 'Auflage', fmt: (v) => fmtDate(String(v)) },
  { key: 'holdingsCount', label: 'Anzahl Positionen' },
];

/** Stammdaten mit Quelle je Zeile. */
export function Facts() {
  const { fund } = useDash();
  return (
    <Section id="fakten" title="Fakten zum Fonds" icon={ClipboardList} fresh={false} intro="Stammdaten mit Quelle und Stand. Angaben, die sich nicht unabhängig belegen liessen, sind als nicht verifiziert markiert.">
      <Card>
        <dl className="divide-y divide-slate-100 dark:divide-slate-800">
          {ROWS.map((r) => {
            const f = fund.fund[r.key] as Fact<string | number>;
            return (
              <div key={r.key} className="grid gap-1 py-2 sm:grid-cols-[12rem_1fr_auto] sm:items-baseline sm:gap-4">
                <dt className="text-sm text-slate-500 dark:text-slate-400">{r.label}</dt>
                <dd className="text-sm text-slate-900 dark:text-slate-50"><FactValue fact={f} format={r.fmt} /></dd>
                <dd className="sm:text-right"><SourceLink source={f.source} /></dd>
              </div>
            );
          })}
          <div className="grid gap-1 py-2 sm:grid-cols-[12rem_1fr_auto] sm:items-baseline sm:gap-4">
            <dt className="text-sm text-slate-500 dark:text-slate-400">Fondsvolumen</dt>
            <dd className="text-sm"><FactValue fact={fund.fund.aum} format={(v) => `${fund.fund.aumCurrency ?? ''} ${fmtNum(Number(v), Number(v) < 100 ? 1 : 0)} Mio.`} /></dd>
            <dd className="sm:text-right"><SourceLink source={fund.fund.aum.source} /></dd>
          </div>
          <div className="grid gap-1 py-2 sm:grid-cols-[12rem_1fr_auto] sm:items-baseline sm:gap-4">
            <dt className="text-sm text-slate-500 dark:text-slate-400">Inventarwert (NAV)</dt>
            <dd className="text-sm"><FactValue fact={fund.nav} /></dd>
            <dd className="sm:text-right"><SourceLink source={fund.nav.source} /></dd>
          </div>
        </dl>
        <h3 className="mt-4 mb-1 text-sm font-medium text-slate-900 dark:text-slate-50">Handelsplätze</h3>
        <ul className="flex flex-wrap gap-1.5">
          {fund.listings.map((l) => (
            <li key={l.exchange + l.ticker + l.currency} className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {l.exchange}: <span className="font-medium">{l.ticker}</span> ({l.currency})
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">Yahoo-Symbole: {fund.yahooCandidates.join(', ')}. <SourceLink source={fund.yahooSymbolSource} /></p>
        {fund.warnings.length > 0 && <Note tone="warn" className="mt-3">{fund.warnings.join(' ')}</Note>}
      </Card>
    </Section>
  );
}

const KNOBS: { title: string; text: string }[] = [
  { title: 'Laufende Kosten (TER)', text: 'Die jährliche Gebühr wird täglich aus dem Fondsvermögen entnommen und ist im Kurs schon enthalten. 0,45 % heisst: rund 4,50 pro 1’000 und Jahr. Handelskosten der Bank und Steuern kommen dazu.' },
  { title: 'Volatilität', text: 'Die typische Schwankung pro Jahr. 30 % bedeutet grob: In zwei von drei Jahren liegt die Rendite im Bereich von 30 Prozentpunkten um den Durchschnitt. Themenfonds schwanken meist deutlich stärker als Weltfonds (oft 15 bis 20 %).' },
  { title: 'Drawdown', text: 'Der Rückgang vom bisherigen Höchststand. Er zeigt, wie tief es zwischendurch ging und wie viel Geduld nötig war, bis der alte Stand wieder erreicht war.' },
  { title: 'Währung', text: 'Die Fonds rechnen in US-Dollar. Wer in Euro oder Franken denkt, trägt zusätzlich das Wechselkursrisiko. Darum zeigt der Abschnitt "Beiträge zur Veränderung" Kurs- und Währungseffekt getrennt.' },
  { title: 'Konzentration', text: 'Ein Themenfonds hält wenige Dutzend Firmen aus einer Branche. Läuft das Thema schlecht, fängt kaum etwas die Verluste auf. Die Top-10-Gewichte im Abschnitt Portfolio zeigen, wie stark einzelne Firmen zählen.' },
  { title: 'Fondsgrösse und Alter', text: 'Sehr kleine oder sehr junge Fonds haben eine kurze Kurshistorie, und Anbieter schliessen manchmal Fonds, die nicht wachsen. Kennzahlen aus wenigen Monaten sind wenig belastbar.' },
  { title: 'Szenarien-Modell', text: 'Das Lognormal-Modell nimmt an, dass sich die Jahresrenditen zufällig um einen Mittelwert verteilen. Es ist ein Werkzeug zum Verständnis von Bandbreiten, keine Vorhersage.' },
];

/** Hintergrund (kurz) und aufklappbare Erklärung der Stellschrauben. */
export function Knowledge() {
  const { fund } = useDash();
  return (
    <Section id="hintergrund" title="Hintergrund" icon={BookOpen} fresh={false} intro="Kurz erklärt: worum es bei diesem Fonds geht und welche Stellschrauben das Ergebnis bestimmen.">
      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <h3 className="mb-1 font-medium text-slate-900 dark:text-slate-50">{fund.short}: {fund.theme}</h3>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{fund.background}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {fund.theme === 'Cybersecurity'
              ? 'Cybersecurity umfasst Schutz von Netzwerken, Cloud-Diensten, Identitäten und Daten. Die Nachfrage hängt an IT-Budgets der Firmen und an der Bedrohungslage; die Bewertungen vieler Softwarefirmen reagieren stark auf Zinsen und Wachstumserwartungen.'
              : 'Quantencomputer rechnen mit Quantenbits und könnten bestimmte Aufgaben, etwa in Chemie, Logistik oder Kryptografie, schneller lösen. Die Technik ist noch früh; viele reine Quantenfirmen machen Verluste, und ihre Kurse schwanken sehr stark.'}
          </p>
        </Card>
        <Card>
          <h3 className="mb-2 flex items-center gap-2 font-medium text-slate-900 dark:text-slate-50"><SlidersHorizontal size={18} strokeWidth={1.6} aria-hidden /> Erklärung der Stellschrauben</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {KNOBS.map((k) => (
              <details key={k.title} className="group py-1.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                  {k.title}
                  <ChevronDown size={16} strokeWidth={1.6} className="no-print transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pb-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{k.text}</p>
              </details>
            ))}
          </div>
        </Card>
      </div>
    </Section>
  );
}

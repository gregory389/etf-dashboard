import { PieChart } from 'lucide-react';
import { useDash } from '../state';
import { fmtNum } from '../lib/format';
import type { Breakdown } from '../types';
import { Card, Empty, Section, SourceLink } from './ui';

function Bars(props: { items: { label: string; weight: number }[]; color: string }) {
  const max = Math.max(...props.items.map((i) => i.weight), 1);
  return (
    <ul className="space-y-1.5">
      {props.items.map((i) => (
        <li key={i.label} className="grid grid-cols-[minmax(0,9rem)_1fr_4.2rem] items-center gap-2 text-sm">
          <span className="truncate text-slate-700 dark:text-slate-200" title={i.label}>{i.label}</span>
          <span className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
            <span className="block h-2 rounded-full" style={{ width: `${(i.weight / max) * 100}%`, background: props.color }} />
          </span>
          <span className="num text-right text-slate-600 dark:text-slate-300">{fmtNum(i.weight, 1)} %</span>
        </li>
      ))}
    </ul>
  );
}

function BreakdownCard(props: { title: string; items: Breakdown[]; color: string }) {
  return (
    <Card>
      <h3 className="mb-2 font-medium text-slate-900 dark:text-slate-50">{props.title}</h3>
      {props.items.length ? <Bars items={props.items} color={props.color} /> : <Empty>Keine belegte Aufteilung verfügbar (nicht verifiziert).</Empty>}
    </Card>
  );
}

export function Portfolio() {
  const { fund } = useDash();
  const top = fund.holdings.items;
  const topSum = top.reduce((a, b) => a + b.weight, 0);
  return (
    <Section id="portfolio" title="Portfolio" icon={PieChart} fresh={false} intro="Welche Firmen, Länder und Branchen stecken im Fonds? Die Gewichte stammen aus den Angaben von Datenanbietern zum genannten Stichtag und ändern sich laufend.">
      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <h3 className="mb-2 font-medium text-slate-900 dark:text-slate-50">Grösste Positionen</h3>
          {top.length ? (
            <>
              <Bars items={top.map((h) => ({ label: h.name, weight: h.weight }))} color="#4f46e5" />
              <p className="mt-2 text-xs text-slate-500">Die {top.length} grössten Positionen machen zusammen {fmtNum(topSum, 1)} % aus.</p>
            </>
          ) : (
            <Empty>Positionen sind in den geprüften Quellen nicht ausgewiesen (nicht verifiziert).</Empty>
          )}
        </Card>
        <BreakdownCard title="Länder" items={fund.portfolio.countries} color="#0891b2" />
        <BreakdownCard title="Branchen" items={fund.portfolio.sectors} color="#059669" />
      </div>
      <p className="mt-2"><SourceLink source={fund.holdings.source} /></p>
    </Section>
  );
}

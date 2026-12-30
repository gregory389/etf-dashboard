import { Scale } from 'lucide-react';
import { useDash, FUND_ORDER } from '../state';
import { coversRange, maxDrawdown, sliceRange, totalReturn, volatility } from '../lib/stats';
import { fmtDate, fmtNum, fmtPct } from '../lib/format';
import { Card, Delta, FactValue, Note, Section, SourceLink, cn } from './ui';

export function PeerCompare(props: { onSelect: (id: (typeof FUND_ORDER)[number]) => void }) {
  const { snap, fundId, fundDaily, cur } = useDash();
  return (
    <Section
      id="vergleich"
      title="Fonds im Vergleich"
      icon={Scale}
      intro="Zuerst die vier Themenfonds untereinander, danach drei breite Welt-ETFs als Massstab. Jede Angabe nennt ihre Quelle und ihren Stand; was sich nicht belegen liess, ist als nicht verifiziert markiert."
    >
      <Card>
        <h3 className="mb-2 font-medium text-slate-900 dark:text-slate-50">Die vier Themenfonds</h3>
        <ul className="space-y-2 md:hidden">
          {FUND_ORDER.map((id) => {
            const e = snap.etfs[id];
            const y = sliceRange(fundDaily(id), '1J');
            return (
              <li key={id} className={cn('rounded-xl border border-slate-100 p-3 dark:border-slate-800', id === fundId && 'border-indigo-200 bg-indigo-50/60 dark:border-indigo-400/30 dark:bg-indigo-400/5')}>
                <button type="button" onClick={() => props.onSelect(id)} className="text-left font-medium text-slate-900 dark:text-slate-50">{e.short}</button>
                <div className="text-xs text-slate-500">{e.name}</div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                  <dt className="text-slate-500">TER</dt><dd className="text-right"><FactValue fact={e.fund.ter} format={(v) => fmtNum(Number(v), 2) + ' %'} /></dd>
                  <dt className="text-slate-500">Fondsvolumen</dt><dd className="text-right"><FactValue fact={e.fund.aum} format={(v) => `${e.fund.aumCurrency ?? ''} ${fmtNum(Number(v), Number(v) < 100 ? 1 : 0)} Mio.`} /></dd>
                  <dt className="text-slate-500">Aufgelegt</dt><dd className="text-right"><FactValue fact={e.fund.inception} format={(v) => fmtDate(String(v))} /></dd>
                  <dt className="text-slate-500">Rendite 1 J ({cur})</dt><dd className="text-right">{y.length > 1 ? <Delta value={totalReturn(y)} /> : 'n. v.'}</dd>
                  <dt className="text-slate-500">Volatilität 1 J</dt><dd className="num text-right">{fmtPct(volatility(y), 1, false)}</dd>
                  <dt className="text-slate-500">Max. Rückgang 1 J</dt><dd className="num text-right">{fmtPct(maxDrawdown(y)?.max ?? null)}</dd>
                </dl>
              </li>
            );
          })}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
                <th className="py-1.5 pr-2 font-medium">Fonds</th>
                <th className="py-1.5 pr-2 text-right font-medium">Gebühr (TER)</th>
                <th className="py-1.5 pr-2 text-right font-medium">Fondsvolumen</th>
                <th className="py-1.5 pr-2 font-medium">Aufgelegt</th>
                <th className="py-1.5 pr-2 text-right font-medium">Rendite 1 J ({cur})</th>
                <th className="py-1.5 pr-2 text-right font-medium">Volatilität 1 J</th>
                <th className="py-1.5 text-right font-medium">Max. Rückgang 1 J</th>
              </tr>
            </thead>
            <tbody>
              {FUND_ORDER.map((id) => {
                const e = snap.etfs[id];
                const pts = fundDaily(id);
                const y = sliceRange(pts, '1J');
                const full = coversRange(pts, '1J');
                return (
                  <tr key={id} className={cn('border-b border-slate-100 align-top last:border-0 dark:border-slate-800', id === fundId && 'bg-indigo-50/60 dark:bg-indigo-400/5')}>
                    <td className="py-2 pr-2">
                      <button type="button" onClick={() => props.onSelect(id)} className="text-left font-medium text-slate-900 hover:text-indigo-600 dark:text-slate-50 dark:hover:text-indigo-300">
                        {e.short}
                      </button>
                      <div className="text-xs text-slate-500">{e.name}</div>
                    </td>
                    <td className="py-2 pr-2 text-right"><FactValue fact={e.fund.ter} format={(v) => fmtNum(Number(v), 2) + ' %'} /></td>
                    <td className="py-2 pr-2 text-right"><FactValue fact={e.fund.aum} format={(v) => `${e.fund.aumCurrency ?? ''} ${fmtNum(Number(v), Number(v) < 100 ? 1 : 0)} Mio.`} /></td>
                    <td className="py-2 pr-2"><FactValue fact={e.fund.inception} format={(v) => fmtDate(String(v))} /></td>
                    <td className="py-2 pr-2 text-right">{y.length > 1 ? <><Delta value={totalReturn(y)} />{!full && <div className="text-[11px] text-slate-500">seit {fmtDate(y[0].d)}</div>}</> : <span className="text-slate-400">n. v.</span>}</td>
                    <td className="num py-2 pr-2 text-right">{fmtPct(volatility(y), 1, false)}</td>
                    <td className="num py-2 text-right">{fmtPct(maxDrawdown(y)?.max ?? null)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <ul className="mt-2 space-y-0.5">
          {FUND_ORDER.map((id) => (
            <li key={id} className="text-xs text-slate-500"><span className="font-medium">{snap.etfs[id].short}:</span> <SourceLink source={snap.etfs[id].fund.ter.source} /></li>
          ))}
        </ul>
        <Note className="mt-3">Renditen, Volatilität und Rückgang sind aus den Kursen des Datenstands berechnet. Bei Fonds mit weniger als einem Jahr Historie gilt der kürzere Zeitraum.</Note>
      </Card>

      <Card className="mt-3">
        <h3 className="mb-1 font-medium text-slate-900 dark:text-slate-50">Vergleich mit breiten Welt-ETFs</h3>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          Welt-ETFs streuen über Tausende Firmen. Sie sind kein direkter Ersatz für einen Themenfonds, zeigen aber, was Breite kostet und wie gross solche Fonds sind.
        </p>
        <ul className="space-y-2 md:hidden">
          {snap.peers.map((p) => (
            <li key={p.key} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
              <div className="font-medium text-slate-900 dark:text-slate-50">{p.name}</div>
              <div className="num text-xs text-slate-500">{p.isin}, Index {p.index}</div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                <dt className="text-slate-500">TER</dt><dd className="text-right"><FactValue fact={p.ter} format={(v) => fmtNum(Number(v), 2) + ' %'} /></dd>
                <dt className="text-slate-500">Fondsvolumen</dt><dd className="text-right"><FactValue fact={p.aum} format={(v) => `${p.aumCurrency ?? ''} ${fmtNum(Number(v), 0)} Mio.`} /></dd>
                <dt className="text-slate-500">Replikation</dt><dd className="text-right"><FactValue fact={p.replication} /></dd>
              </dl>
              <div className="mt-1"><SourceLink source={p.ter.source} /></div>
              {p.ter.source?.url !== p.source.url && <div><SourceLink source={p.source} /></div>}
              {p.aum.source?.asOf && <div className="text-[11px] text-slate-500">Fondsvolumen: {/^\d{4}/.test(p.aum.source.asOf) ? 'Abruf ' + fmtDate(p.aum.source.asOf) : p.aum.source.asOf}</div>}
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
                <th className="py-1.5 pr-2 font-medium">Fonds</th>
                <th className="py-1.5 pr-2 text-right font-medium">Gebühr (TER)</th>
                <th className="py-1.5 pr-2 text-right font-medium">Fondsvolumen</th>
                <th className="py-1.5 pr-2 font-medium">Replikation</th>
                <th className="py-1.5 font-medium">Quelle</th>
              </tr>
            </thead>
            <tbody>
              {snap.peers.map((p) => (
                <tr key={p.key} className="border-b border-slate-100 align-top last:border-0 dark:border-slate-800">
                  <td className="py-2 pr-2">
                    <div className="font-medium text-slate-900 dark:text-slate-50">{p.name}</div>
                    <div className="num text-xs text-slate-500">{p.isin}, Index {p.index}</div>
                  </td>
                  <td className="py-2 pr-2 text-right">
                    <FactValue fact={p.ter} format={(v) => fmtNum(Number(v), 2) + ' %'} />
                    {p.ter.source?.asOf && <div className="text-[11px] text-slate-500">Stand {/^\d{4}/.test(p.ter.source.asOf) ? fmtDate(p.ter.source.asOf) : p.ter.source.asOf}</div>}
                  </td>
                  <td className="py-2 pr-2 text-right">
                    <FactValue fact={p.aum} format={(v) => `${p.aumCurrency ?? ''} ${fmtNum(Number(v), 0)} Mio.`} />
                    {p.aum.source?.asOf && <div className="text-[11px] text-slate-500">{/^\d{4}/.test(p.aum.source.asOf) ? 'Abruf ' + fmtDate(p.aum.source.asOf) : p.aum.source.asOf}</div>}
                  </td>
                  <td className="py-2 pr-2"><FactValue fact={p.replication} /></td>
                  <td className="py-2"><SourceLink source={p.ter.source} />{p.ter.source?.url !== p.source.url && <><br /><SourceLink source={p.source} /></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Note className="mt-3">Fondsvolumen ändern sich täglich. Die Werte stammen aus den genannten Quellen zum angegebenen Stand und sind nicht laufend aktualisiert.</Note>
      </Card>
    </Section>
  );
}

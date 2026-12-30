// Gemeinsamer Zustand: Datenstand, gewählter Fonds, Währung, Stand-Hinweis.
import { createContext, useContext, useMemo } from 'react';
import type { AnyCurrency, Currency, EtfEntry, Freshness, FundId, Point, Series, Snapshot } from './types';
import { canConvert, convertPoints } from './lib/currency';

export interface Dash {
  snap: Snapshot;
  fundId: FundId;
  fund: EtfEntry;
  cur: Currency;
  freshness: Freshness;
  /** Kursreihe des gewählten Fonds in der gewählten Währung (täglich) */
  etfDaily: Point[];
  /** Beliebige Reihe in der gewählten Währung; leer, wenn nicht umrechenbar */
  inCur: (s: Series | null | undefined, kind?: 'daily' | 'weekly' | 'intra') => Point[];
  /** Kann diese Währung in die gewählte umgerechnet werden? */
  convertible: (c: AnyCurrency | string) => boolean;
  /** Reihe eines anderen Fonds in Zielwährung */
  fundDaily: (id: FundId) => Point[];
}

const Ctx = createContext<Dash | null>(null);

export function useDash(): Dash {
  const v = useContext(Ctx);
  if (!v) throw new Error('DashProvider fehlt');
  return v;
}

export function DashProvider(props: { snap: Snapshot; fundId: FundId; cur: Currency; freshness: Freshness; children: React.ReactNode }) {
  const { snap, fundId, cur, freshness } = props;
  const value = useMemo<Dash>(() => {
    const cache = new Map<string, Point[]>();
    const inCur: Dash['inCur'] = (s, kind = 'daily') => {
      if (!s) return [];
      const k = `${s.symbol}|${kind}|${cur}|${s[kind].length}|${s[kind][s[kind].length - 1]?.c ?? ''}`;
      const hit = cache.get(k);
      if (hit) return hit;
      const pts = canConvert(snap.fx, s.currency, cur) ? convertPoints(s[kind], s.currency, cur, snap.fx) : [];
      cache.set(k, pts);
      return pts;
    };
    const fund = snap.etfs[fundId];
    return {
      snap,
      fundId,
      fund,
      cur,
      freshness,
      etfDaily: inCur(fund.series),
      inCur,
      convertible: (c) => canConvert(snap.fx, c, cur),
      fundDaily: (id) => inCur(snap.etfs[id]?.series),
    };
  }, [snap, fundId, cur, freshness]);
  return <Ctx.Provider value={value}>{props.children}</Ctx.Provider>;
}

export const FUND_ORDER: FundId[] = ['wcbr', 'qntm', 'boreas', 'corgi'];

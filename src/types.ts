/** Ein Datenpunkt: Datum (YYYY-MM-DD oder ISO mit Zeit) und Schlusskurs c. */
export interface Point {
  d: string;
  c: number;
}

export type Currency = 'EUR' | 'CHF' | 'USD';
/** Alle Währungen, in denen Kurse im Snapshot vorkommen können. */
export type AnyCurrency = Currency | 'GBP' | 'JPY' | 'GBp';

export interface Series {
  key: string;
  name: string;
  /** Yahoo-Symbol, das tatsächlich geladen wurde */
  symbol: string;
  currency: AnyCurrency;
  /** Hinweis, z. B. "ETF als Stellvertreter für den Index" */
  note?: string;
  daily: Point[];
  weekly: Point[];
  intra: Point[];
}

/** Quelle einer Angabe, mit Stand. */
export interface Source {
  label: string;
  url?: string;
  asOf?: string;
}

/** Eine Angabe mit Quelle; value null heisst: nicht verifiziert oder nicht verfügbar. */
export interface Fact<T = string | number> {
  value: T | null;
  unit?: string;
  source?: Source;
  verified: boolean;
}

export interface Holding {
  name: string;
  weight: number; // in Prozent
}

export interface Breakdown {
  label: string;
  weight: number; // in Prozent
}

export interface Listing {
  exchange: string;
  ticker: string;
  currency: string;
  yahoo?: string;
}

export interface FundFacts {
  isin: Fact<string>;
  valor: Fact<string>;
  cusip: Fact<string>;
  ter: Fact<number>;
  aum: Fact<number>;
  aumCurrency?: string;
  replication: Fact<string>;
  distribution: Fact<string>;
  domicile: Fact<string>;
  inception: Fact<string>;
  index: Fact<string>;
  fundCurrency: Fact<string>;
  holdingsCount: Fact<number>;
}

export interface EtfEntry {
  id: FundId;
  name: string;
  short: string;
  theme: 'Cybersecurity' | 'Quantencomputing';
  issuer: string;
  /** Kurzer Hintergrundtext in einfachem Deutsch */
  background: string;
  fund: FundFacts;
  listings: Listing[];
  /** Yahoo-Symbole in der Reihenfolge, in der sie versucht werden */
  yahooCandidates: string[];
  yahooSymbolSource: Source;
  /** Kursreihe; leer, wenn kein Abruf gelang */
  series: Series | null;
  holdings: { items: Holding[]; source?: Source };
  portfolio: { countries: Breakdown[]; sectors: Breakdown[]; source?: Source };
  nav: Fact<number>;
  news: NewsItem[];
  warnings: string[];
}

export type FundId = 'wcbr' | 'qntm' | 'boreas' | 'corgi';

export interface NewsItem {
  title: string;
  publisher: string;
  url: string;
  time: string; // ISO
  related?: string;
}

export interface CalendarItem {
  date: string; // ISO
  title: string;
  kind: 'earnings' | 'fund' | 'macro';
  related?: string;
  source?: Source;
}

export interface PeerFund {
  key: string;
  name: string;
  isin: string;
  index: string;
  ter: Fact<number>;
  aum: Fact<number>;
  aumCurrency?: string;
  replication: Fact<string>;
  distribution: Fact<string>;
  source: Source;
}

export interface Snapshot {
  schema: 1;
  /** Zeitstempel des Datenstands, ISO mit Offset Europe/Zurich */
  generatedAt: string;
  /** Ausgewählter Standardfonds */
  defaultFund: FundId;
  etfs: Record<FundId, EtfEntry>;
  /** Indizes und Vergleichsreihen je Schlüssel */
  series: Record<string, Series>;
  /** Wechselkurse: Wert = Einheiten Fremdwährung pro 1 EUR */
  fx: Record<string, Series>;
  peers: PeerFund[];
  calendar: CalendarItem[];
  /** Anzahl Reihen, die beim letzten Lauf erfolgreich geladen wurden */
  fetchedSeries?: number;
  errors: string[];
}

export type Freshness = 'live' | 'snapshot' | 'stale';

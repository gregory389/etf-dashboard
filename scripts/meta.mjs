// Gepflegte Stammdaten mit Quelle und Stand. Nichts hier ist geschätzt:
// Fehlt eine belegte Angabe, steht value: null und verified: false.
// Recherche vom 10.12.2026. Die justETF-Seiten wurden über einen Zwischenspeicher
// gelesen; deren Abrufdatum steht jeweils in asOf.

const justEtf = (isin, asOf) => ({
  label: 'justETF Fondsprofil',
  url: `https://www.justetf.com/en/etf-profile.html?isin=${isin}`,
  asOf,
});
const f = (value, source, extra = {}) => ({ value, source, verified: value !== null, ...extra });
const nv = (note) => ({ value: null, verified: false, source: note ? { label: note } : undefined });

const JE_WCBR = justEtf('IE00BLPK3577', '2026-10-27');
const JE_QNTM = justEtf('IE0007Y8Y157', '2026-10-26');
const JE_BOREAS = justEtf('IE000N7LUK04', '2026-10-26');
const MC_CORGI = {
  label: 'Market Chameleon, ETF-Profil CQTM',
  url: 'https://marketchameleon.com/Overview/CQTM/ETFProfile/',
  asOf: '2026-12-10',
};
const SEC_CORGI = {
  label: 'SEC, Form N-PORT Corgi ETF Trust I (Stichtag 30.06.2026)',
  url: 'https://www.sec.gov/Archives/edgar/data/0002078265/000089418926024802/cqtm-nport.htm',
  asOf: '2026-06-30',
};
const USER = { label: 'Angabe aus dem Auftrag (nicht unabhängig geprüft)' };

export const ETF_META = {
  wcbr: {
    id: 'wcbr',
    name: 'WisdomTree Cybersecurity UCITS ETF USD Acc',
    short: 'WCBR',
    newsQuery: 'WisdomTree Cybersecurity',
    theme: 'Cybersecurity',
    issuer: 'WisdomTree',
    background:
      'Der Fonds bildet den WisdomTree Team8 Cybersecurity Index nach. Er hält rund 25 Firmen, die Software und Dienste für IT-Sicherheit anbieten, zum grössten Teil aus den USA. Der Index wird mit dem israelischen Sicherheitsunternehmen Team8 entwickelt. Solche Branchenfonds schwanken deutlich stärker als breite Weltfonds.',
    fund: {
      isin: f('IE00BLPK3577', JE_WCBR),
      valor: { value: '59689388', verified: false, source: USER },
      cusip: nv(),
      ter: f(0.45, JE_WCBR, { unit: '%' }),
      aum: f(685, { ...JE_WCBR, asOf: '2026-10-27 (Abruf; Stichtag auf der Seite nicht genannt)' }, { unit: 'Mio.' }),
      aumCurrency: 'EUR',
      replication: f('Physisch, vollständig', JE_WCBR),
      distribution: f('Thesaurierend', JE_WCBR),
      domicile: f('Irland', JE_WCBR),
      inception: f('2021-01-25', JE_WCBR),
      index: f('WisdomTree Team8 Cybersecurity UCITS Index', JE_WCBR),
      fundCurrency: f('USD', JE_WCBR),
      holdingsCount: f(25, JE_WCBR),
    },
    listings: [
      { exchange: 'Xetra', ticker: 'W1TB', currency: 'EUR', yahoo: 'W1TB.DE' },
      { exchange: 'Borsa Italiana', ticker: 'WCBR', currency: 'EUR', yahoo: 'WCBR.MI' },
      { exchange: 'SIX Swiss Exchange', ticker: 'WCBR', currency: 'USD', yahoo: 'WCBR.SW' },
      { exchange: 'London Stock Exchange', ticker: 'WCBR', currency: 'USD', yahoo: 'WCBR.L' },
      { exchange: 'London Stock Exchange', ticker: 'CYSE', currency: 'GBX' },
    ],
    yahooCandidates: ['W1TB.DE', 'WCBR.MI', 'WCBR.SW'],
    yahooSymbolSource: {
      label:
        'Börsenticker laut justETF; Yahoo-Endung nach Börse (.DE Xetra, .MI Mailand, .SW SIX). W1TB.DE zusätzlich bei chartmill gelistet',
      url: 'https://www.chartmill.com/stock/quote/W1TB.DE/profile',
      asOf: '2026-12-10',
    },
    holdings: {
      items: [
        { name: 'CrowdStrike Holdings', weight: 7.17 },
        { name: 'Palo Alto Networks', weight: 6.35 },
        { name: 'SentinelOne', weight: 6.23 },
        { name: 'Fortinet', weight: 5.87 },
        { name: 'Datadog', weight: 5.63 },
        { name: 'Rubrik', weight: 5.6 },
        { name: 'Okta', weight: 5.36 },
        { name: 'Tenable Holdings', weight: 5.22 },
        { name: 'Zscaler', weight: 4.7 },
        { name: 'Netskope', weight: 4.58 },
      ],
      source: { ...JE_WCBR, asOf: '2026-08-27' },
    },
    portfolio: {
      countries: [
        { label: 'USA', weight: 92.42 },
        { label: 'Japan', weight: 4.57 },
        { label: 'Israel', weight: 2.61 },
        { label: 'Andere', weight: 0.4 },
      ],
      sectors: [
        { label: 'Technologie', weight: 99.96 },
        { label: 'Andere', weight: 0.04 },
      ],
      source: { ...JE_WCBR, asOf: '2026-08-27' },
    },
    nav: nv('Kein frei abrufbarer NAV-Datensatz eingebunden'),
  },
  qntm: {
    id: 'qntm',
    name: 'VanEck Quantum Computing UCITS ETF A',
    short: 'QNTM',
    theme: 'Quantencomputing',
    issuer: 'VanEck',
    background:
      'Der Fonds folgt dem MarketVector Global Quantum Leaders Index. Darin stecken rund 30 Firmen, die an Quantencomputern, deren Bauteilen oder Anwendungen arbeiten. Neben spezialisierten Firmen wie IonQ oder D-Wave sind grosse Konzerne wie Microsoft, NEC oder Siemens enthalten. Der Fonds ist erst seit Mai 2025 am Markt, die Kurshistorie ist daher kurz.',
    fund: {
      isin: f('IE0007Y8Y157', JE_QNTM),
      valor: { value: '144737019', verified: false, source: USER },
      cusip: nv(),
      ter: f(0.55, JE_QNTM, { unit: '%' }),
      aum: f(698, { ...JE_QNTM, asOf: '2026-10-26 (Abruf; Stichtag auf der Seite nicht genannt)' }, { unit: 'Mio.' }),
      aumCurrency: 'EUR',
      replication: f('Physisch, vollständig', JE_QNTM),
      distribution: f('Thesaurierend', JE_QNTM),
      domicile: f('Irland', JE_QNTM),
      inception: f('2025-05-21', JE_QNTM),
      index: f('MarketVector Global Quantum Leaders Index', JE_QNTM),
      fundCurrency: f('USD', JE_QNTM),
      holdingsCount: f(31, JE_QNTM),
    },
    listings: [
      { exchange: 'Xetra', ticker: 'QUTM', currency: 'EUR', yahoo: 'QUTM.DE' },
      { exchange: 'Borsa Italiana', ticker: 'QNTM', currency: 'EUR', yahoo: 'QNTM.MI' },
      { exchange: 'SIX Swiss Exchange', ticker: 'QNTM', currency: 'CHF', yahoo: 'QNTM.SW' },
      { exchange: 'London Stock Exchange', ticker: 'QNTM', currency: 'USD' },
      { exchange: 'London Stock Exchange', ticker: 'QNTG', currency: 'GBP' },
    ],
    yahooCandidates: ['QUTM.DE', 'QNTM.MI', 'QNTM.SW'],
    yahooSymbolSource: {
      label: 'Börsenticker laut justETF; Yahoo-Endung nach Börse (.DE Xetra, .MI Mailand, .SW SIX). Nicht direkt bei Yahoo geprüft',
      url: JE_QNTM.url,
      asOf: '2026-12-10',
    },
    holdings: {
      items: [
        { name: 'IonQ', weight: 5.77 },
        { name: 'Microsoft', weight: 5.31 },
        { name: 'NEC', weight: 5.12 },
        { name: 'D-Wave Quantum', weight: 4.95 },
        { name: 'NTT', weight: 4.84 },
        { name: 'Fujitsu', weight: 4.81 },
        { name: 'Hitachi', weight: 4.75 },
        { name: 'Bank of America', weight: 4.72 },
        { name: 'Siemens', weight: 4.62 },
        { name: 'Amazon.com', weight: 4.54 },
      ],
      source: { ...JE_QNTM, asOf: '2026-08-31' },
    },
    portfolio: {
      countries: [
        { label: 'USA', weight: 55.71 },
        { label: 'Japan', weight: 19.52 },
        { label: 'Deutschland', weight: 11.9 },
        { label: 'Südkorea', weight: 8.46 },
        { label: 'Andere', weight: 4.41 },
      ],
      sectors: [
        { label: 'Technologie', weight: 61.98 },
        { label: 'Industrie', weight: 15.39 },
        { label: 'Finanzen', weight: 9.11 },
        { label: 'Telekommunikation', weight: 8.98 },
        { label: 'Basiskonsum', weight: 4.54 },
      ],
      source: { ...JE_QNTM, asOf: '2026-08-31' },
    },
    nav: nv('Kein frei abrufbarer NAV-Datensatz eingebunden'),
  },
  boreas: {
    id: 'boreas',
    name: 'Boreas Solactive Quantum Computing UCITS ETF USD (Acc)',
    short: 'QQCC',
    theme: 'Quantencomputing',
    issuer: 'Boreas',
    background:
      'Der Fonds bildet den Solactive Developed Quantum Computing Index nach und ist seit Februar 2026 am Markt. Er ist sehr klein (wenige Millionen Euro Fondsvolumen) und bisher nur an Xetra gelistet. Bei sehr kleinen Fonds ist das Risiko höher, dass der Anbieter sie wieder schliesst, und die Handelsspannen können breiter sein.',
    fund: {
      isin: f('IE000N7LUK04', JE_BOREAS),
      valor: nv(),
      cusip: nv(),
      ter: f(0.49, JE_BOREAS, { unit: '%' }),
      aum: f(3, { ...JE_BOREAS, asOf: '2026-10-26 (Abruf; Stichtag auf der Seite nicht genannt)' }, { unit: 'Mio.' }),
      aumCurrency: 'EUR',
      replication: f('Physisch, vollständig', JE_BOREAS),
      distribution: f('Thesaurierend', JE_BOREAS),
      domicile: f('Irland', JE_BOREAS),
      inception: f('2026-02-23', JE_BOREAS),
      index: f('Solactive Developed Quantum Computing Index', JE_BOREAS),
      fundCurrency: f('USD', JE_BOREAS),
      holdingsCount: nv('Auf justETF nicht ausgewiesen'),
    },
    listings: [
      { exchange: 'Xetra', ticker: 'QQCC', currency: 'EUR', yahoo: 'QQCC.DE' },
      { exchange: 'Xetra', ticker: 'QQCQ', currency: 'USD' },
    ],
    yahooCandidates: ['QQCC.DE'],
    yahooSymbolSource: {
      label: 'Börsenticker laut justETF; Yahoo-Symbol QQCC.DE nach Börsenkonvention abgeleitet, nicht bei Yahoo bestätigt',
      url: JE_BOREAS.url,
      asOf: '2026-12-10',
    },
    holdings: { items: [], source: { label: 'Positionen auf justETF nicht ausgewiesen; nicht verifiziert' } },
    portfolio: { countries: [], sectors: [], source: { label: 'Nicht verifiziert' } },
    nav: nv('Kein frei abrufbarer NAV-Datensatz eingebunden'),
  },
  corgi: {
    id: 'corgi',
    name: 'Corgi Quantum Computing ETF',
    short: 'CQTM',
    theme: 'Quantencomputing',
    issuer: 'Corgi Strategies (Corgi ETF Trust I)',
    background:
      'Ein in den USA aufgelegter, aktiv verwalteter Fonds (kein UCITS) mit rund 19 Positionen, seit Mai 2026 am Markt. Er ist stark auf reine Quantenfirmen wie IonQ und Rigetti konzentriert. Für Anleger in der Schweiz und der EU sind US-ETFs oft nicht kaufbar, weil das Basisinformationsblatt (KID) fehlt.',
    fund: {
      isin: nv(),
      valor: nv(),
      cusip: {
        value: '218946770',
        verified: false,
        source: { label: 'Angabe aus dem Auftrag. In den geprüften Quellen nicht gefunden: nicht verifiziert' },
      },
      ter: f(0.35, MC_CORGI, { unit: '%' }),
      aum: f(18.03, SEC_CORGI, { unit: 'Mio.' }),
      aumCurrency: 'USD',
      replication: f('Aktiv verwaltet, kein Index', MC_CORGI),
      distribution: nv(),
      domicile: f('USA', SEC_CORGI),
      inception: f('2026-05-06', MC_CORGI),
      index: f('Keiner (aktiv verwaltet)', MC_CORGI),
      fundCurrency: f('USD', SEC_CORGI),
      holdingsCount: f(19, MC_CORGI),
    },
    listings: [{ exchange: 'Cboe BZX (USA)', ticker: 'CQTM', currency: 'USD', yahoo: 'CQTM' }],
    yahooCandidates: ['CQTM'],
    yahooSymbolSource: {
      label: 'Yahoo Finance Kursseite CQTM (Cboe US)',
      url: 'https://finance.yahoo.com/quote/CQTM',
      asOf: '2026-12-10',
    },
    holdings: {
      items: [
        { name: 'IonQ', weight: 17.19 },
        { name: 'Rigetti Computing', weight: 15.83 },
        { name: 'Alphabet', weight: 8.54 },
        { name: 'Quantum Emotion', weight: 7.38 },
        { name: 'BTQ Technologies', weight: 5.58 },
        { name: 'Quantinuum', weight: 5.53 },
        { name: 'Arqit Quantum', weight: 5.11 },
        { name: 'IQM Quantum Computers', weight: 4.95 },
        { name: 'Pasqal', weight: 4.91 },
        { name: 'Infleqtion', weight: 4.29 },
      ],
      source: { ...MC_CORGI, asOf: '2026-12-10 (Abruf; Stichtag nicht genannt)' },
    },
    portfolio: { countries: [], sectors: [], source: { label: 'Nicht verifiziert' } },
    nav: nv('Kein frei abrufbarer NAV-Datensatz eingebunden'),
  },
};

// Welt-ETFs für den Vergleich (Abschnitt 8)
export const PEERS = [
  {
    key: 'vwce',
    name: 'Vanguard FTSE All-World UCITS ETF (USD) Acc',
    isin: 'IE00BK5BQT80',
    index: 'FTSE All-World',
    ter: f(0.14, {
      label: 'Vanguard Schweiz, Mitteilung zur Gebührensenkung',
      url: 'https://www.ch.vanguard/en/private-investor/insights/we-are-lowering-fees-on-one-of-our-most-popular-etfs',
      asOf: '2026-08-02',
    }, { unit: '%' }),
    aum: f(14068, { ...justEtf('IE00BK5BQT80'), asOf: 'Stand unbekannt (Zwischenspeicher)' }, { unit: 'Mio.' }),
    aumCurrency: 'EUR',
    replication: f('Physisch, optimiertes Sampling', justEtf('IE00BK5BQT80')),
    distribution: f('Thesaurierend', justEtf('IE00BK5BQT80')),
    source: justEtf('IE00BK5BQT80', '2026-12-10'),
  },
  {
    key: 'iusq',
    name: 'iShares MSCI ACWI UCITS ETF USD (Acc)',
    isin: 'IE00B6R52259',
    index: 'MSCI All Country World',
    ter: f(0.2, justEtf('IE00B6R52259', '2026-12-10'), { unit: '%' }),
    aum: f(32124, justEtf('IE00B6R52259', '2026-12-10'), { unit: 'Mio.' }),
    aumCurrency: 'EUR',
    replication: f('Physisch, optimiertes Sampling', justEtf('IE00B6R52259')),
    distribution: f('Thesaurierend', justEtf('IE00B6R52259')),
    source: justEtf('IE00B6R52259', '2026-12-10'),
  },
  {
    key: 'spyy',
    name: 'SPDR MSCI All Country World UCITS ETF (Acc)',
    isin: 'IE00B44Z5B48',
    index: 'MSCI All Country World',
    ter: f(0.12, { ...justEtf('IE00B44Z5B48', '2026-12-10'), url: 'https://www.justetf.com/uk/etf-profile.html?isin=IE00B44Z5B48' }, { unit: '%' }),
    aum: f(16355, { ...justEtf('IE00B44Z5B48', '2026-12-10'), url: 'https://www.justetf.com/uk/etf-profile.html?isin=IE00B44Z5B48' }, { unit: 'Mio.' }),
    aumCurrency: 'GBP',
    replication: f('Physisch, optimiertes Sampling', justEtf('IE00B44Z5B48')),
    distribution: f('Thesaurierend', justEtf('IE00B44Z5B48')),
    source: { ...justEtf('IE00B44Z5B48', '2026-12-10'), url: 'https://www.justetf.com/uk/etf-profile.html?isin=IE00B44Z5B48' },
  },
];

// Vergleichsreihen (Abschnitt 5). Yahoo-Symbole nach Yahoo-Konvention.
export const SERIES_META = [
  { key: 'ACWI', name: 'MSCI ACWI', symbol: 'ACWI', note: 'iShares MSCI ACWI ETF (USA) als Stellvertreter für den Index' },
  { key: 'SPX', name: 'S&P 500', symbol: '^GSPC' },
  { key: 'NDX', name: 'Nasdaq 100', symbol: '^NDX' },
  { key: 'SX5E', name: 'Euro Stoxx 50', symbol: '^STOXX50E', currency: 'EUR' },
  { key: 'N225', name: 'Nikkei 225', symbol: '^N225' },
  { key: 'EEM', name: 'Schwellenländer', symbol: 'EEM', note: 'iShares MSCI Emerging Markets ETF (USA) als Stellvertreter' },
  { key: 'SMI', name: 'SMI', symbol: '^SSMI' },
  { key: 'SPI', name: 'SPI', symbol: '^SSHI' },
];

export const FX_META = [
  { key: 'USD', symbol: 'EURUSD=X' },
  { key: 'CHF', symbol: 'EURCHF=X' },
  { key: 'GBP', symbol: 'EURGBP=X' },
  { key: 'JPY', symbol: 'EURJPY=X' },
];

// Kalender: Quartalszahlen der grössten Positionen (Yahoo quoteSummary, nur wenn abrufbar)
export const CALENDAR_SYMBOLS = {
  CRWD: 'CrowdStrike', PANW: 'Palo Alto Networks', FTNT: 'Fortinet', ZS: 'Zscaler', OKTA: 'Okta', S: 'SentinelOne',
  IONQ: 'IonQ', RGTI: 'Rigetti Computing', QBTS: 'D-Wave Quantum', MSFT: 'Microsoft', GOOGL: 'Alphabet',
};

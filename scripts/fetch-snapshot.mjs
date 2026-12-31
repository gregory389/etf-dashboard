#!/usr/bin/env node
// Holt Kurse von Yahoo Finance und schreibt src/data/snapshot.json.
// Scheitert ein Abruf, bleibt die betroffene Reihe aus dem bisherigen Snapshot erhalten
// (oder leer), und der Fehler wird in snapshot.errors vermerkt. Es werden keine Werte erfunden.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ETF_META, PEERS, SERIES_META, FX_META, CALENDAR_SYMBOLS } from './meta.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.argv[2] ?? path.join(root, 'src/data/snapshot.json');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
const HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'];
const errors = [];
let fetched = 0;

// Yahoo drosselt Rechenzentrums-IPs (z. B. GitHub Actions) mit HTTP 429, wenn keine Sitzung besteht.
// Deshalb einmal Cookie und Crumb holen, bei jeder Anfrage mitsenden und bei 429 mit Pause erneut versuchen.
let session = null;
let sessionTried = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ensureSession() {
  if (sessionTried) return session;
  sessionTried = true;
  try {
    const r = await fetch('https://fc.yahoo.com', { headers: { 'User-Agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
    let cookie = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
    if (!cookie) {
      const r2 = await fetch('https://finance.yahoo.com/', { headers: { 'User-Agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
      cookie = (r2.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
    }
    for (const host of HOSTS) {
      const c = await fetch(host + '/v1/test/getcrumb', { headers: { 'User-Agent': UA, Cookie: cookie }, signal: AbortSignal.timeout(15000) });
      if (c.ok) {
        const crumb = (await c.text()).trim();
        if (crumb && !crumb.includes('<')) {
          session = { cookie, crumb };
          console.log('Yahoo-Sitzung mit Crumb aufgebaut.');
          return session;
        }
      }
    }
    if (cookie) session = { cookie, crumb: null };
  } catch (e) {
    console.log(`Hinweis: keine Yahoo-Sitzung (${e.message}); versuche ohne.`);
  }
  return session;
}

async function getJson(pathAndQuery, headers = {}) {
  const s = await ensureSession();
  let q = pathAndQuery;
  if (s?.crumb && !q.includes('crumb=')) q += (q.includes('?') ? '&' : '?') + 'crumb=' + encodeURIComponent(s.crumb);
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    const host = HOSTS[attempt % HOSTS.length];
    try {
      const res = await fetch(host + q, {
        headers: { 'User-Agent': UA, Accept: 'application/json', ...(s?.cookie ? { Cookie: s.cookie } : {}), ...headers },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 429) {
        last = new Error('HTTP 429');
        await sleep(2000 * (attempt + 1) + Math.random() * 1000);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      last = e;
      if (attempt % HOSTS.length === HOSTS.length - 1) await sleep(500);
    }
  }
  throw last;
}

const day = (ts, tz) => new Date(ts * 1000).toLocaleDateString('sv-SE', { timeZone: tz });
const iso = (ts) => new Date(ts * 1000).toISOString();

async function chart(symbol, range, interval) {
  await sleep(300); // schont das Limit des Anbieters
  const q = `/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;
  const j = await getJson(q);
  const r = j?.chart?.result?.[0];
  if (!r || !r.timestamp) throw new Error(j?.chart?.error?.description ?? 'keine Daten');
  const tz = r.meta?.exchangeTimezoneName ?? 'UTC';
  const closes = r.indicators?.quote?.[0]?.close ?? [];
  const pts = [];
  r.timestamp.forEach((t, i) => {
    const c = closes[i];
    if (typeof c === 'number' && Number.isFinite(c) && c > 0) {
      pts.push({ d: interval.endsWith('m') ? iso(t) : day(t, tz), c: Math.round(c * 1e4) / 1e4 });
    }
  });
  // Tagesreihe: Ist der Schlusskurs des letzten Handelstags noch leer (häufig bei Xetra),
  // gilt der letzte gehandelte Kurs (meta.regularMarketPrice), sofern er von diesem Tag stammt.
  const m = r.meta ?? {};
  if (!interval.endsWith('m') && typeof m.regularMarketPrice === 'number' && m.regularMarketPrice > 0 && m.regularMarketTime) {
    const lastDay = day(m.regularMarketTime, tz);
    const lastTs = r.timestamp[r.timestamp.length - 1];
    if (day(lastTs, tz) === lastDay && (pts.length === 0 || pts[pts.length - 1].d < lastDay)) {
      pts.push({ d: lastDay, c: Math.round(m.regularMarketPrice * 1e4) / 1e4 });
    }
  }
  // Doppelte Tage (z. B. letzter, laufender Handelstag) zusammenführen
  const dedup = [];
  for (const p of pts) {
    if (dedup.length && dedup[dedup.length - 1].d === p.d) dedup[dedup.length - 1] = p;
    else dedup.push(p);
  }
  return { points: dedup, currency: r.meta?.currency ?? null, meta: r.meta };
}

async function fullSeries(key, name, symbol, note, prev, currencyFallback) {
  try {
    const daily = await chart(symbol, '5y', '1d');
    const weekly = await chart(symbol, 'max', '1wk').catch(() => ({ points: [] }));
    const intra = await chart(symbol, '1d', '5m').catch(() => ({ points: [] }));
    if (daily.points.length < 2) throw new Error('zu wenige Datenpunkte');
    fetched++;
    console.log(`ok   ${symbol}: ${daily.points.length} Tageskurse bis ${daily.points[daily.points.length - 1].d}`);
    return {
      key, name, symbol, note,
      currency: daily.currency ?? currencyFallback ?? 'USD',
      daily: daily.points, weekly: weekly.points, intra: intra.points,
    };
  } catch (e) {
    errors.push(`${name} (${symbol}): ${e.message}`);
    console.log(`fehl ${symbol}: ${e.message}`);
    return prev ?? null;
  }
}

async function news(symbol) {
  try {
    const j = await getJson(`/v1/finance/search?q=${encodeURIComponent(symbol)}&quotesCount=0&newsCount=6`);
    return (j.news ?? []).map((n) => ({
      title: n.title,
      publisher: n.publisher,
      url: n.link,
      time: iso(n.providerPublishTime),
      related: symbol,
    }));
  } catch (e) {
    errors.push(`Nachrichten ${symbol}: ${e.message}`);
    return null;
  }
}

async function crumb() {
  const s = await ensureSession();
  if (!s?.crumb) {
    errors.push('Kalender: Anmeldung bei Yahoo nicht möglich');
    return null;
  }
  return s;
}

async function calendar() {
  const auth = await crumb();
  if (!auth) return null;
  const out = [];
  for (const [sym, name] of Object.entries(CALENDAR_SYMBOLS)) {
    try {
      const j = await getJson(
        `/v10/finance/quoteSummary/${sym}?modules=calendarEvents&crumb=${encodeURIComponent(auth.crumb)}`,
        { Cookie: auth.cookie },
      );
      const dates = j?.quoteSummary?.result?.[0]?.calendarEvents?.earnings?.earningsDate ?? [];
      const first = dates[0]?.raw;
      if (first && first * 1000 > Date.now() - 86400000) {
        out.push({
          date: iso(first), title: `Quartalszahlen ${name}`, kind: 'earnings', related: sym,
          source: { label: 'Yahoo Finance', url: `https://finance.yahoo.com/quote/${sym}`, asOf: new Date().toISOString().slice(0, 10) },
        });
      }
    } catch (e) {
      errors.push(`Kalender ${sym}: ${e.message}`);
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

function zurichIso(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  const local = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  const off = Math.round((local - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  const sign = off >= 0 ? '+' : '-';
  const hh = String(Math.floor(Math.abs(off) / 60)).padStart(2, '0');
  const mm = String(Math.abs(off) % 60).padStart(2, '0');
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${sign}${hh}:${mm}`;
}

async function main() {
  let prev = null;
  try {
    prev = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {
    /* erster Lauf */
  }

  const etfs = {};
  for (const [id, meta] of Object.entries(ETF_META)) {
    let series = null;
    for (const sym of meta.yahooCandidates) {
      const before = errors.length;
      series = await fullSeries(id, meta.short, sym, undefined, null);
      if (series) {
        errors.splice(before); // frühere Fehlversuche dieses Fonds sind erledigt
        break;
      }
    }
    if (!series) {
      errors.push(`${meta.short}: keines der Symbole ${meta.yahooCandidates.join(', ')} lieferte Kurse`);
      series = prev?.etfs?.[id]?.series ?? null;
    }
    let n = series ? await news(series.symbol) : null;
    // Zum Börsensymbol liefert Yahoo oft keine Meldungen; dann Suche nach dem Fondsnamen (nur wo eindeutig).
    if (n && n.length === 0 && meta.newsQuery) n = await news(meta.newsQuery);
    etfs[id] = {
      ...meta,
      series,
      news: n ?? prev?.etfs?.[id]?.news ?? [],
      warnings: series ? [] : ['Keine Kursdaten verfügbar'],
    };
  }

  const series = {};
  for (const s of SERIES_META) {
    const r = await fullSeries(s.key, s.name, s.symbol, s.note, prev?.series?.[s.key] ?? null, s.currency);
    if (r) series[s.key] = r;
  }

  const fx = {};
  for (const s of FX_META) {
    const r = await fullSeries(s.key, `EUR/${s.key}`, s.symbol, 'Einheiten pro 1 EUR', prev?.fx?.[s.key] ?? null);
    if (r) fx[s.key] = { ...r, currency: s.key };
  }

  const cal = await calendar();

  const snapshot = {
    schema: 1,
    // Ohne einen einzigen erfolgreichen Abruf bleibt der alte Zeitstempel: die Daten sind nicht neuer geworden.
    generatedAt: fetched > 0 || !prev ? zurichIso() : prev.generatedAt,
    fetchedSeries: fetched,
    defaultFund: 'wcbr',
    etfs,
    series,
    fx,
    peers: PEERS,
    calendar: cal ?? prev?.calendar ?? [],
    errors,
  };
  if (fetched === 0 && prev) {
    console.log('Kein einziger Abruf erfolgreich: snapshot.json bleibt unverändert.');
    for (const e of errors.slice(0, 5)) console.log('  - ' + e);
    return;
  }
  await writeFile(OUT, JSON.stringify(snapshot) + '\n');
  const ok = Object.values(etfs).filter((e) => e.series).length;
  console.log(`snapshot.json geschrieben: ${ok}/4 Fonds, ${Object.keys(series).length} Indizes, ${Object.keys(fx).length} Wechselkurse, ${errors.length} Fehler`);
  for (const e of errors) console.log('  - ' + e);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

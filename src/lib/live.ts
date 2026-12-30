// Optionaler Live-Abruf im Browser. Darf jederzeit scheitern; der Snapshot bleibt dann gültig.
import type { Point, Snapshot } from '../types';

export interface LiveQuote {
  symbol: string;
  price: number;
  prevClose: number | null;
  time: string; // ISO
  currency: string;
  intra: Point[];
}

/** Lädt snapshot.json neben der Seite. Gibt null zurück, wenn nicht vorhanden oder nicht neuer. */
export async function loadSiblingSnapshot(current: string, signal?: AbortSignal): Promise<Snapshot | null> {
  // Als lokale Datei geöffnet (file://) gibt es keine Nachbardatei, die der Browser laden dürfte.
  if (typeof location !== 'undefined' && location.protocol === 'file:') return null;
  try {
    const url = new URL('snapshot.json', document.baseURI).toString();
    const res = await fetch(url, { cache: 'no-store', signal });
    if (!res.ok) return null;
    const s = (await res.json()) as Snapshot;
    if (s?.schema !== 1 || !s.generatedAt) return null;
    return Date.parse(s.generatedAt) > Date.parse(current) ? s : null;
  } catch {
    return null;
  }
}

/**
 * Versucht Kurse direkt bei Yahoo zu laden. Im Browser blockiert Yahoo das meist (CORS);
 * dann wirft die Funktion einen Fehler mit verständlicher Meldung.
 */
export async function fetchLive(symbols: string[], signal?: AbortSignal): Promise<Record<string, LiveQuote>> {
  const out: Record<string, LiveQuote> = {};
  for (const sym of symbols) {
    // Scheitert schon das erste Symbol, wird nicht weiter probiert (vermeidet unnötige Anfragen).
    if (sym !== symbols[0] && !Object.keys(out).length) break;
    try {
      const res = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m`,
        { signal, cache: 'no-store' },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      const r = j?.chart?.result?.[0];
      const closes: (number | null)[] = r?.indicators?.quote?.[0]?.close ?? [];
      const ts: number[] = r?.timestamp ?? [];
      const intra: Point[] = [];
      ts.forEach((t, i) => {
        const c = closes[i];
        if (typeof c === 'number' && c > 0) intra.push({ d: new Date(t * 1000).toISOString(), c });
      });
      const price = r?.meta?.regularMarketPrice;
      if (typeof price !== 'number') throw new Error('keine Kursdaten');
      out[sym] = {
        symbol: sym,
        price,
        prevClose: r?.meta?.chartPreviousClose ?? null,
        time: new Date((r?.meta?.regularMarketTime ?? Date.now() / 1000) * 1000).toISOString(),
        currency: r?.meta?.currency ?? '',
        intra,
      };
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e;
    }
  }
  if (!Object.keys(out).length) {
    throw new Error(
      'Live-Kurse sind im Browser nicht abrufbar, der Kursanbieter erlaubt keinen direkten Abruf.',
    );
  }
  return out;
}

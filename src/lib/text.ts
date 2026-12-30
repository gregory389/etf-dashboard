// Kleine Texthilfen.
import type { Freshness, Mood } from './types-reexport';

export const MOOD_LABEL: Record<Mood, string> = { bull: 'Bulle', bear: 'Bär', sideways: 'Seitwärts' };
export const MOOD_TEXT: Record<Mood, string> = {
  bull: 'Der Kurs liegt über seinem 50-Tage-Schnitt und ist in den letzten 20 Handelstagen gestiegen.',
  bear: 'Der Kurs liegt unter seinem 50-Tage-Schnitt und ist in den letzten 20 Handelstagen gefallen.',
  sideways: 'Die beiden Signale zeigen nicht in dieselbe Richtung. Das deutet auf keine klare Richtung hin.',
};

export const FRESH_LABEL: Record<Freshness, string> = { live: 'Live', snapshot: 'Snapshot', stale: 'Veraltet' };

export const STALE_HOURS = 20;

export function freshnessOf(generatedAt: string, isLive: boolean, now = Date.now()): Freshness {
  if (isLive) return 'live';
  return now - Date.parse(generatedAt) > STALE_HOURS * 3.6e6 ? 'stale' : 'snapshot';
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Ersetzt typografische Gedankenstriche durch Kommas (Stilvorgabe: keine Gedankenstriche). */
export function noDashes(s: string): string {
  return s.replace(/\s[–—]\s/g, ', ').replace(/[–—]/g, '-');
}

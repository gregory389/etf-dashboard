#!/usr/bin/env node
// Prüft snapshot.json auf Vollständigkeit und Aktualität.
// Exit 1 bei Strukturfehlern. Fehlende oder alte Kurse sind Warnungen (Exit 0),
// ausser mit --strict: dann ebenfalls Exit 1.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const file = args.find((a) => !a.startsWith('--')) ?? path.join(root, 'src/data/snapshot.json');
const MAX_AGE_H = Number(process.env.MAX_AGE_HOURS ?? 20);

const problems = [];
const warnings = [];
const snap = JSON.parse(await readFile(file, 'utf8'));

if (snap.schema !== 1) problems.push('schema ist nicht 1');
if (!snap.generatedAt || Number.isNaN(Date.parse(snap.generatedAt))) problems.push('generatedAt fehlt oder ist ungültig');
for (const id of ['wcbr', 'qntm', 'boreas', 'corgi']) {
  const e = snap.etfs?.[id];
  if (!e) { problems.push(`Fonds ${id} fehlt`); continue; }
  if (!e.fund?.isin && id !== 'corgi') problems.push(`${id}: Stammdaten fehlen`);
  const s = e.series;
  if (!s || s.daily.length < 2) { warnings.push(`${id}: keine Kursreihe`); continue; }
  checkSeries(`${id}`, s);
}
for (const k of ['ACWI', 'SPX', 'NDX', 'SX5E', 'N225', 'EEM', 'SMI', 'SPI']) {
  const s = snap.series?.[k];
  if (!s) warnings.push(`Index ${k} fehlt`);
  else checkSeries(k, s);
}
for (const k of ['USD', 'CHF']) {
  if (!snap.fx?.[k]?.daily?.length) warnings.push(`Wechselkurs EUR/${k} fehlt (Umrechnung nicht möglich)`);
}
if (!Array.isArray(snap.peers) || snap.peers.length < 3) problems.push('Vergleichsfonds fehlen');

const ageH = (Date.now() - Date.parse(snap.generatedAt)) / 3.6e6;
if (ageH > MAX_AGE_H) warnings.push(`Datenstand ist ${ageH.toFixed(1)} Stunden alt (Grenze ${MAX_AGE_H} h)`);
if (snap.errors?.length) warnings.push(`${snap.errors.length} Abruffehler im letzten Lauf`);

function checkSeries(name, s) {
  for (const p of s.daily) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.d) || !(p.c > 0)) { problems.push(`${name}: ungültiger Punkt ${JSON.stringify(p)}`); return; }
  }
  for (let i = 1; i < s.daily.length; i++) {
    if (s.daily[i].d <= s.daily[i - 1].d) { problems.push(`${name}: Daten nicht aufsteigend bei ${s.daily[i].d}`); return; }
  }
  const last = s.daily[s.daily.length - 1].d;
  const days = (Date.now() - Date.parse(last)) / 864e5;
  if (days > 5) warnings.push(`${name}: letzter Kurs vom ${last}`);
}

console.log(`Datenstand ${snap.generatedAt} (${ageH.toFixed(1)} h alt)`);
for (const w of warnings) console.log('Warnung: ' + w);
for (const p of problems) console.log('Fehler: ' + p);
if (problems.length || (strict && warnings.length)) process.exit(1);
console.log(problems.length ? '' : 'Struktur in Ordnung.');

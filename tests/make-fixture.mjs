// Erzeugt SYNTHETISCHE Testdaten (Zufallspfade) für Browser-Tests. Niemals ausliefern.
import { readFile, writeFile } from 'node:fs/promises';
const [, , src, out] = process.argv;
const snap = JSON.parse(await readFile(src, 'utf8'));
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
function path(start, days, s0, vol, drift = 0.0003) {
  const pts = []; let c = s0; const d = new Date(start + 'T00:00:00Z'); const end = new Date('2026-12-10T00:00:00Z');
  while (d <= end) {
    if (d.getUTCDay() % 6) { c *= Math.exp(drift + vol * gauss()); pts.push({ d: d.toISOString().slice(0, 10), c: +c.toFixed(4) }); }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return pts;
}
const weekly = (p) => p.filter((_, i) => i % 5 === 0);
const intra = (p) => Array.from({ length: 60 }, (_, i) => ({ d: new Date(Date.parse('2026-12-10T08:00:00Z') + i * 3e5).toISOString(), c: +(p[p.length - 1].c * (1 + 0.002 * gauss())).toFixed(4) }));
const mk = (key, name, symbol, currency, start, s0, vol) => { const daily = path(start, 0, s0, vol); return { key, name, symbol, currency, daily, weekly: weekly(daily), intra: intra(daily) }; };
snap.etfs.wcbr.series = mk('wcbr', 'WCBR', 'W1TB.DE', 'EUR', '2021-12-10', 20, 0.02);
snap.etfs.qntm.series = mk('qntm', 'QNTM', 'QUTM.DE', 'EUR', '2025-05-21', 25, 0.025);
snap.etfs.boreas.series = mk('boreas', 'QQCC', 'QQCC.DE', 'EUR', '2026-02-23', 10, 0.03);
snap.etfs.corgi.series = mk('corgi', 'CQTM', 'CQTM', 'USD', '2026-05-06', 25, 0.035);
const idx = { ACWI: ['USD', 100], SPX: ['USD', 4500], NDX: ['USD', 15000], SX5E: ['EUR', 4000], N225: ['JPY', 30000], EEM: ['USD', 40], SMI: ['CHF', 11000], SPI: ['CHF', 14000] };
for (const [k, [c, s0]] of Object.entries(idx)) snap.series[k] = mk(k, k, k, c, '2021-12-10', s0, 0.01);
snap.series.SPX.name = 'S&P 500'; snap.series.ACWI.name = 'MSCI ACWI';
snap.fx = { USD: mk('USD', 'EUR/USD', 'EURUSD=X', 'USD', '2021-12-10', 1.1, 0.004, 0), CHF: mk('CHF', 'EUR/CHF', 'EURCHF=X', 'CHF', '2021-12-10', 0.95, 0.003), JPY: mk('JPY', 'EUR/JPY', 'EURJPY=X', 'JPY', '2021-12-10', 160, 0.005), GBP: mk('GBP', 'EUR/GBP', 'EURGBP=X', 'GBP', '2021-12-10', 0.85, 0.003) };
snap.etfs.wcbr.news = [{ title: 'Testmeldung', publisher: 'Test', url: 'https://example.com', time: '2026-12-09T10:00:00Z' }];
snap.generatedAt = new Date().toISOString();
await writeFile(out, JSON.stringify(snap));

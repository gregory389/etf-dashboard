# Themen-ETFs im Überblick

Deutschsprachiges Informations-Dashboard für vier Fonds: WisdomTree Cybersecurity (WCBR), VanEck Quantum Computing (QNTM), Boreas Solactive Quantum Computing (QQCC) und Corgi Quantum Computing (CQTM). Reine Information, keine Anlageberatung.

Das Ergebnis ist eine einzige Datei `dist/index.html`, die ohne Netz funktioniert. Der Datenstand `src/data/snapshot.json` wird beim Bauen eingebettet.

## Befehle

```bash
npm ci
npm run fetch      # Kurse von Yahoo Finance holen, schreibt src/data/snapshot.json
npm run check      # Snapshot prüfen (Vollständigkeit, Alter); --strict macht Warnungen zu Fehlern
npx tsc -p tsconfig.json --noEmit
npm test           # Vitest, Schwerpunkt src/lib/stats.ts
npm run build      # dist/index.html
```

Browser-Test (Chrome über playwright-core, synthetische Testdaten, nie ausliefern):

```bash
node tests/make-fixture.mjs src/data/snapshot.json /tmp/fixture.json
SNAPSHOT_FILE=/tmp/fixture.json npx vite build --outDir /tmp/dist-fixture
node tests/browser-check.mjs /tmp/dist-fixture/index.html /tmp/shots
```

## Datenmodell (snapshot.json)

- `etfs.<id>`: je Fonds Stammdaten (`fund`, jede Angabe mit Quelle, Stand und `verified`), Kursreihe `series` (daily, weekly, intra), `holdings`, `portfolio`, `nav`, `news`
- `series.<KEY>`: Vergleichsreihen ACWI, SPX, NDX, SX5E, N225, EEM, SMI, SPI
- `fx.<CUR>`: Wechselkurse, Wert = Einheiten Fremdwährung pro 1 EUR
- `peers`: Welt-ETFs für den Vergleich, mit Quelle je Zeile
- `calendar`, `errors`, `generatedAt` (ISO, Zürich)

Die Stammdaten pflegt `scripts/meta.mjs`. Dort steht nichts Geschätztes: Fehlt ein Beleg, ist der Wert `null` und als nicht verifiziert markiert.

## Yahoo-Symbole

| Fonds | versucht (Reihenfolge) | Beleg |
|---|---|---|
| WCBR | W1TB.DE, WCBR.MI, WCBR.SW | Börsenticker laut justETF; W1TB.DE bei chartmill gelistet |
| QNTM | QUTM.DE, QNTM.MI, QNTM.SW | Börsenticker laut justETF; Yahoo-Endung abgeleitet |
| QQCC | QQCC.DE | Börsenticker laut justETF; bei Yahoo nicht bestätigt |
| CQTM | CQTM | Yahoo-Kursseite vorhanden |

Die CUSIP 218946770 (Corgi) und die Valoren stammen aus dem Auftrag und sind nicht unabhängig geprüft.

## Datenfluss im Browser

1. Eingebetteter Snapshot sofort sichtbar.
2. `snapshot.json` neben der Seite wird geladen (cache: no-store) und übernommen, wenn neuer.
3. Live-Abruf direkt bei Yahoo; im Browser meist durch CORS blockiert, dann Hinweis-Toast und Snapshot bleibt.
4. Stand-Hinweis je Abschnitt: Live, Snapshot oder veraltet (älter als 20 Stunden).

## GitHub Pages

Workflow `.github/workflows/snapshot.yml`: werktags stündlich (cron `0 6-17 * * 1-5`, UTC) plus manueller Start. Job 1 holt Daten und committet `snapshot.json`, Job 2 baut `dist/site` (index.html und snapshot.json) und veröffentlicht. Einmalig nötig: Settings, Pages, Source: GitHub Actions.

# Vietnamesisch für Kinder

Eine kostenlose Lern-App für deutschsprachige Kinder von 6 bis 12 Jahren. Der erste Lernschwerpunkt sind vietnamesische Wörter mit nordvietnamesischer Ausrichtung.

## Aktueller Stand

- Karteikarten mit zufälliger Reihenfolge
- Themen: Begrüßung, Familie, Tiere, Essen & Trinken, Farben und Zahlen
- Gelerntes wird lokal im Browser gespeichert und kann zurückgesetzt werden
- 52 geschriebene Beispielwörter in `src/data/words.json`
- Browser-Sprachausgabe ist ein vorläufiger Prototyp und kann je nach Gerät variieren

## Lokal starten

Voraussetzung: Node.js mit npm.

```bash
npm install
npm run dev
```

Produktions-Build erstellen:

```bash
npm run build
```

## Datenschutz im aktuellen Prototyp

Die App hat keine Benutzerkonten und sendet den Lernstand nicht an einen Server. Der Lernstand wird im lokalen Browser gespeichert.

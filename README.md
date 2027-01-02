# Vietnamesisch für Kinder

Eine kostenlose Lern-App für deutschsprachige Kinder von 6 bis 12 Jahren. Der erste Lernschwerpunkt sind vietnamesische Wörter mit nordvietnamesischer Ausrichtung.

## Aktueller Stand

- Karteikarten mit zufälliger Reihenfolge
- Leitner-Wiederholung ohne Kalenderdaten: nach richtigem Abruf nach 1, 3, 7 und 14 Lernrunden erneut fällig; ein Fehler setzt den Lernfortschritt des Wortes zurück
- Eine Lernrunde enthält fällige Wiederholungen und höchstens fünf neue Wörter; ein erfolgreicher Start der nächsten Runde zählt als nächster Lerntag
- Der sichtbare Lernstand zeigt neue Wörter, Wörter nach ein bis vier richtigen Abrufen und sicher gelernte Wörter
- Drei Abfragerichtungen: Deutsch → Vietnamesisch, Vietnamesisch → Deutsch oder zufällig; die Auswahl bleibt im selben Browser gespeichert
- 500 geschriebene vietnamesisch-deutsche Lernkarten, thematisch für Kinder zusammengestellt
- Die interne Lernreihenfolge beginnt mit 50 zentralen Alltagswörtern und führt anschließend themenübergreifend weiter
- Gelerntes wird lokal im Browser gespeichert und kann zurückgesetzt werden
- Die ursprünglichen 52 Einträge liegen in `src/data/words.json`; 448 thematische Ergänzungen in `src/data/words.ts`
- Die Auswahl ist eine kindgerechte Alltagsauswahl und keine exakte Rangfolge aus einem Sprachkorpus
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

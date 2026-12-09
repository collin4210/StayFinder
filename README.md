# StayFinder – Web-Prototyp V2

Funktionaler Prototyp zur Masterarbeit „Digitale Reiseplanung für Menschen mit Mobilitätseinschränkungen“ (TH Köln).
Alle Unterkünfte und Angaben sind fiktiv. Eine Buchung ist nicht möglich.

## Inhalt

| Datei | Zweck |
|---|---|
| `index.html` | Einstiegsseite |
| `css/style.css` | Gestaltung (angelehnt an das Figma-Farbschema) |
| `js/config.js` | Einstellungen: Testmodus, Link zum SUS-Fragebogen |
| `js/hotels.js` | 10 Testunterkünfte mit allen Merkmalen und Lösungsschlüssel |
| `js/logic.js` | Abgleich Mobilitätsprofil/Filter ↔ Unterkunftsdaten (erfüllt / nicht erfüllt / unbekannt) |
| `js/app.js` | Ansichten, Testmodus, Speichern und Export |

Kein Build-Schritt, keine Abhängigkeiten. `index.html` lässt sich auch lokal per Doppelklick öffnen.

## Auf GitHub Pages veröffentlichen

1. Neues Repository auf GitHub anlegen (z. B. `stayfinder-prototyp`), Sichtbarkeit „Public“.
2. Alle Dateien dieses Ordners hochladen („Add file → Upload files“), sodass `index.html` im Hauptverzeichnis liegt.
3. „Settings → Pages“: Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`, speichern.
4. Nach ca. 1 Minute ist der Prototyp unter `https://<benutzername>.github.io/stayfinder-prototyp/` erreichbar.

## SUS-Fragebogen verknüpfen

In `js/config.js` bei `susUrl` den Link zum Google-Formular eintragen. Der Link erscheint nach „Abschließen und speichern“.

## Ablauf im Test

1. Startseite: Kennung der Testperson eingeben (z. B. T1).
2. Oben in der dunklen Leiste: „Szenario anzeigen“ (Persona Petra) und „Test abschließen“.
3. In Ergebnisliste und Detailseiten: Einschätzung „Geeignet / Ungeeignet / Unklar“.
4. Abschluss: Buchungsentscheidung und Sicherheit (1–5).

## Daten

Alle Eingaben werden **nur im Browser** gespeichert (localStorage), nichts wird an einen Server übertragen.

* `#/auswertung` zeigt die Ergebnisse aller Testpersonen dieses Browsers (richtige Einstufungen, kritische Fehler usw.) und exportiert sie als CSV oder JSON.
* Testet eine Person auf ihrem eigenen Gerät, lädt sie am Ende ihr Ergebnis herunter oder kopiert es und schickt es der Testleitung. Unter `#/auswertung` lässt es sich einfügen.
* Gespeichert werden: Profil-Einstellungen, Einstellungen der Filter, geöffnete Seiten und Einschätzungen mit Zeitstempel.

## Lösungsschlüssel

| Nr. | Unterkunft | Erwartet | Grund |
|---|---|---|---|
| 1 | Hotel Lindenallee | geeignet | erfüllt alles |
| 2 | Rheinterrassen Hotel | geeignet | nur Wünsche verfehlt (Lichtschalter 110 cm, Spiegel) |
| 3 | Hotel Altes Zollhaus | ungeeignet | 3 Stufen am Eingang |
| 4 | Hotel am Mediapark | ungeeignet | Badtür 70 cm |
| 5 | Pension Severinstor | ungeeignet | 2. OG ohne Aufzug |
| 6 | Hotel Belgisches Viertel | ungeeignet | Zimmertür 85 cm |
| 7 | Ehrenfeld Loft Hotel | ungeeignet | Eingangsschwelle 4 cm |
| 8 | Domgarten Suites | ungeeignet | „Rollstuhlgerecht“, aber WC-Fläche 120 × 120 cm |
| 9 | Hafenblick Hotel | unklar | Bewegungsflächen im Bad unbekannt |
| 10 | Hotel Stadtwald | unklar | Eingangsschwelle unbekannt |

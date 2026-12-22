# Agoge – Gewohnheiten-Tracker (PWA)

## Überblick
- Eigene Web-App für das iPhone (Home-Bildschirm, offline), Ersatz für Habitify.
- Reines HTML, CSS und JavaScript: kein Framework, kein Build-Schritt.
- Live über GitHub Pages aus dem **öffentlichen** Repository. Veröffentlicht wird nur durch den Projektinhaber („Push origin“ in GitHub Desktop).
- Die maßgebliche Beschreibung aller Regeln und Testfälle ist `Spec-Habit-Tracker.md`.

## Dateien
- `streak.js` – reine Rechenfunktionen: Fälligkeit, Streak, Joker, Rettung, Tageszustände (`calculateDayStatus`). Liste und Kalender nutzen dieselbe Rechnung.
- `storage.js` – Speichern im localStorage (`agoge-data-v6`), Migration alter Speicherformate, Notizen, Avatar-Wahl, Anzeige-Zustand (`agoge-ui`, auch Tag des letzten Backups).
- `backup.js` – Export/Import und Backup-Hinweis (reine Funktionen), `data-view.js` – „Einstellungen“ mit den Unterseiten Gewohnheiten und Backup.
- `nav.js` – Seitenwechsel, Rückweg („‹ Zurück“) und Leiste am unteren Rand. Neue Ansichten dort in `VIEWS` eintragen.
- `swipe.js` – Zurück-Wischen vom linken Rand: Regeln (reine Funktionen) und Fingererkennung; ruft `goBack` aus `nav.js` auf.
- `manage.js` – Gewohnheiten anlegen, umbenennen, archivieren, löschen.
- `counter.js` – Zähler „mehrmals am Tag“: Sätze, Stückzahl, Bezeichnung und Auswertung (reine Funktionen).
- `amounts.js` – Mengen und Dauer: Einheiten, Eingaben, Summen und Auswertung (reine Funktionen).
- `steps.js` – eigene Unterpunkte je Gewohnheit, Häkchen getrennt von den Einträgen (reine Funktionen).
- `today.js` – Reihenfolge der Heute-Liste und „Gestern vergessen?“ (reine Funktionen).
- `rank.js` – Kampftage, Rang, Abzeichen, Avatar-Wahl (reine Funktionen auf Basis von `calculateDayStatus`).
- `rank-texts.js` – Texte zu Rängen, Abzeichen und Kampftagen (Sprüche, Erklärungen, neue Elemente).
- `profile.js` – Profil mit Skin-Auswahl und Ansicht „Ränge“.
- `avatar.js` – Avatar als SVG aus Ebenen (ganze Figur, Porträt, Helm, Abzeichen); `vorschau.html`/`vorschau.js` – Vorschau mit Testdaten (`?vorschau=avatar`, ohne Speicherzugriff).
- `calendar.js` – Monatskalender mit Notizen, `year.js` – 12-Monats-Übersicht, `app.js` – Heute-Liste, `habits.js` – Startliste (nur für die Migration von Version-1-Daten; eine Neuinstallation startet leer).
- `overall.js` – Gesamtkalender in Prozent (reine Funktionen), `overall-view.js` – Ansicht dazu.
- `sw.js` – Service Worker; `CACHE_NAME` bei jeder Änderung an App-Dateien erhöhen.
- `tick-test.html` – vorübergehende Testseite für das Ticken auf dem iPhone (Etappe K2), ohne Speicherzugriff; nach dem Test entfernen.
- `tests.html` / `tests.js` – automatische Tests im Browser.

## Testen
- Testserver: `.claude/launch.json` („habit-tracker“, Port 8000), dann `http://localhost:8000/tests.html` – alle Tests müssen grün sein.
- Danach die App in Handygröße im Browser durchklicken (hell und dunkel).
- Streaks und Joker werden nie gespeichert, immer aus der Historie berechnet.

## Arbeitsregeln
- Erst Plan mit Testfällen und erwarteten Ergebnissen; gebaut wird erst nach Freigabe („Baue noch nichts“ = nur Plan).
- Eigene Annahmen deutlich als *(Annahme)* markieren. Widerspricht ein erwartetes Testergebnis einer Spec-Regel: Widerspruch erklären, nicht still ändern.
- Nach jedem Schritt ein Commit, aber nur nach Zustimmung. Danach an „Push origin“ in GitHub Desktop erinnern.
- Spec bei jeder Etappe aktualisieren (Stand, Entscheidungen, Testfälle).
- Die echten Daten auf dem iPhone dürfen nie verloren gehen: alte Speicherschlüssel nur lesen, neue Formate per Migration, alte Backups bleiben importierbar.
- Antworten auf Deutsch, Fachbegriffe kurz erklären.

## Datenschutz (Repository ist öffentlich)
- Keine Personennamen in Dateien oder Commit-Nachrichten.
- Echte Backups (`agoge-backup-*.json`) nur in `private/`, nie ins Repository. Vor jedem Commit `git status --ignored` prüfen.

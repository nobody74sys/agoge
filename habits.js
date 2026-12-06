// habits.js
// Die ursprüngliche, feste Liste der Gewohnheiten aus Version 1.
//
// Seit Etappe A2 stehen die Gewohnheiten im Speicher (data.habits) und werden in
// der App verwaltet. Diese Liste wird nur noch gebraucht für die einmalige Übernahme
// (Migration) von Daten aus Version 1 – im Speicher oder aus einem Backup im Format 1.
// Das Startdatum bleibt deshalb der 05.12.2026: Aus dieser Zeit stammen die Haken.
// Eine Neuinstallation startet seit Etappe D1 mit leerer Liste.
//
// Felder einer Gewohnheit:
//   id        – kurzer, eindeutiger Name für den Speicher. Nie ändern, sonst
//               passen die gespeicherten Haken nicht mehr zur Gewohnheit.
//   name      – Anzeigename in der App (höchstens 40 Zeichen)
//   rhythm    – "daily" (jeden Tag), "weekdays" (bestimmte Wochentage)
//               oder "weekly" (X-mal pro Woche, beliebige Tage)
//   days      – nur bei "weekdays": Wochentage, 1 = Montag … 7 = Sonntag
//   target    – nur bei "weekly": wie oft pro Woche
//   startDate – ab diesem Tag zählt die Gewohnheit (Format JJJJ-MM-TT)
//   options   – Auswahl: Erst mit einer Wahl ist die Gewohnheit erledigt (nur Ausdauer)
//   archived  – Archivzeiträume (Pausen) { from, to }; to = null heißt "gerade archiviert"
//
// Namen sind bewusst neutral, weil das Repository öffentlich ist. Die echten Namen
// stehen nur im Speicher auf dem Gerät und lassen sich in der App ändern (Umbenennen).
// Ein Name hier wirkt nur bei der einmaligen Migration von Version-1-Daten.

const START = '2026-12-05';

const DEFAULT_HABITS = [
  { id: 'duolingo',    name: 'Duolingo',                       rhythm: 'daily', startDate: START },
  { id: 'deepstash',   name: 'Deepstash (Lesen)',              rhythm: 'daily', startDate: START },
  { id: 'schach',      name: 'Schach-Taktikaufgaben',          rhythm: 'daily', startDate: START },
  { id: 'morgensport', name: 'Morgensport-Routine',            rhythm: 'daily', startDate: START },
  { id: 'vitamine',    name: 'Morgenroutine',                  rhythm: 'daily', startDate: START },
  { id: 'zahnseide',   name: 'Körperpflege',                   rhythm: 'daily', startDate: START },
  { id: 'kraft',       name: 'Krafttraining',                  rhythm: 'weekly', target: 3, startDate: START },
  { id: 'ausdauer',    name: 'Ausdauer',                       rhythm: 'weekly', target: 2, startDate: START,
    options: ['Laufen', 'Radfahren', 'Schwimmen'] },
];

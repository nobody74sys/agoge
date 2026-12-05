// habits.js
// Die feste Liste der Gewohnheiten (Version 1: im Code, nicht in der App änderbar).
//
// Felder:
//   id        – kurzer, eindeutiger Name für den Speicher. Nie ändern, sonst
//               passen die gespeicherten Haken nicht mehr zur Gewohnheit.
//   name      – Anzeigename in der App
//   rhythm    – "daily" (jeden Tag) oder "weekly" (X-mal pro Woche, beliebige Tage)
//   target    – nur bei "weekly": wie oft pro Woche
//   startDate – ab diesem Tag zählt die Gewohnheit (Format JJJJ-MM-TT)
//   options   – Auswahl: Erst mit einer Wahl ist die Gewohnheit erledigt (nur Ausdauer)

const START = '2026-12-05';

const HABITS = [
  { id: 'duolingo',    name: 'Duolingo',                       rhythm: 'daily', startDate: START },
  { id: 'deepstash',   name: 'Deepstash (Lesen)',              rhythm: 'daily', startDate: START },
  { id: 'schach',      name: 'Schach-Taktikaufgaben',          rhythm: 'daily', startDate: START },
  { id: 'morgensport', name: 'Morgensport-Routine',            rhythm: 'daily', startDate: START },
  { id: 'vitamine',    name: 'Vitamine & Tabletten (morgens)', rhythm: 'daily', startDate: START },
  { id: 'zahnseide',   name: 'Zahnseide (morgens)',            rhythm: 'daily', startDate: START },
  { id: 'kraft',       name: 'Krafttraining',                  rhythm: 'weekly', target: 3, startDate: START },
  { id: 'ausdauer',    name: 'Ausdauer',                       rhythm: 'weekly', target: 2, startDate: START,
    options: ['Laufen', 'Radfahren', 'Schwimmen'] },
];

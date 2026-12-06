// storage.js
// Alles rund ums Speichern im localStorage (kleiner Speicher im Browser, nur auf diesem Gerät).
//
// Gespeichert werden nur Rohdaten: welche Gewohnheit an welchem Tag erledigt ist.
// Streaks werden später daraus berechnet und NICHT gespeichert.
//
// Format (als JSON-Text):
// {
//   "version": 1,
//   "userId": "owner",
//   "entries": {
//     "2026-12-05": { "duolingo": { "done": true } }
//   }
// }

const STORAGE_KEY = 'agoge-data-v1';

// Macht aus einem Datum den Tagesschlüssel "JJJJ-MM-TT".
// Wichtig: nach LOKALER Uhrzeit des Geräts. (Die eingebaute Funktion toISOString()
// rechnet in Weltzeit/UTC – kurz nach Mitternacht wäre das bei uns noch "gestern".)
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Leerer Anfangszustand, z. B. nach Neuinstallation.
function emptyData() {
  return { version: 1, userId: 'owner', entries: {} };
}

// Liest die Daten aus dem Speicher. Ist nichts da oder ist der Inhalt kaputt,
// startet die App mit leerer Historie statt abzustürzen.
function loadData() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return emptyData();
    const data = JSON.parse(text);
    if (!data || typeof data.entries !== 'object' || data.entries === null) {
      return emptyData();
    }
    return data;
  } catch (error) {
    console.error('Daten konnten nicht gelesen werden:', error);
    return emptyData();
  }
}

// Schreibt die Daten in den Speicher.
function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Daten konnten nicht gespeichert werden:', error);
  }
}

// Speicherort der Sicherheitskopie, die vor jedem Import angelegt wird
const BEFORE_IMPORT_KEY = 'agoge-before-import';

// Ersetzt alle Daten durch ein importiertes Backup.
// Vorher wird der bisherige Speicherinhalt unverändert (als Text) unter
// BEFORE_IMPORT_KEY abgelegt. Klappt das nicht, wird nichts ersetzt.
// store: normalerweise localStorage; die Tests geben einen Ersatzspeicher hinein.
// Ergebnis: true = ersetzt, false = nichts verändert
function replaceAllData(newData, store = localStorage) {
  const newText = JSON.stringify(newData);
  try {
    const currentText = store.getItem(STORAGE_KEY);
    if (currentText !== null) store.setItem(BEFORE_IMPORT_KEY, currentText);
    store.setItem(STORAGE_KEY, newText);
    return true;
  } catch (error) {
    console.error('Import konnte nicht gespeichert werden:', error);
    return false;
  }
}

// Ist diese Gewohnheit an diesem Tag erledigt?
function isDone(data, day, habitId) {
  const dayEntries = data.entries[day];
  return Boolean(dayEntries && dayEntries[habitId] && dayEntries[habitId].done);
}

// Haken setzen bzw. wieder entfernen. Beim Entfernen wird der Eintrag gelöscht,
// damit nur echte "erledigt"-Tage im Speicher stehen.
function toggleDone(data, day, habitId) {
  if (isDone(data, day, habitId)) {
    delete data.entries[day][habitId];
    if (Object.keys(data.entries[day]).length === 0) {
      delete data.entries[day];
    }
  } else {
    if (!data.entries[day]) data.entries[day] = {};
    data.entries[day][habitId] = { done: true };
  }
  return data;
}

// Haken MIT gewählter Option setzen, z. B. Ausdauer → "Laufen".
// Ergebnis im Speicher: { done: true, option: "Laufen" }
function setDoneWithOption(data, day, habitId, option) {
  if (!data.entries[day]) data.entries[day] = {};
  data.entries[day][habitId] = { done: true, option };
  return data;
}

// Welche Option wurde an diesem Tag gewählt? (oder null)
function chosenOption(data, day, habitId) {
  const dayEntries = data.entries[day];
  return (dayEntries && dayEntries[habitId] && dayEntries[habitId].option) || null;
}

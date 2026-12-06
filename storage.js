// storage.js
// Alles rund ums Speichern im localStorage (kleiner Speicher im Browser, nur auf diesem Gerät).
//
// Gespeichert werden nur Rohdaten: welche Gewohnheit an welchem Tag erledigt ist.
// Streaks werden später daraus berechnet und NICHT gespeichert.
//
// Format ab Etappe A2 (als JSON-Text, Schlüssel "agoge-data-v2"):
// {
//   "version": 2,
//   "userId": "owner",
//   "habits": [ { "id": "duolingo", "name": "Duolingo", "rhythm": "daily",
//                 "startDate": "2026-12-05", "archived": [] }, … ],   ← Reihenfolge = Anzeige
//   "entries": {
//     "2026-12-05": { "duolingo": { "done": true } }
//   }
// }
//
// Version 1 (Schlüssel "agoge-data-v1") hatte nur userId und entries; die
// Gewohnheiten standen fest im Code (habits.js). Beim ersten Start mit Version 2
// werden die Daten einmalig übernommen (Migration). Der alte Schlüssel wird dabei
// nur gelesen und bleibt als Sicherung unverändert stehen.

const STORAGE_KEY = 'agoge-data-v2';
const LEGACY_KEY = 'agoge-data-v1';          // Version 1: nur lesen, nie schreiben
const BROKEN_KEY = 'agoge-data-v2-defekt';   // falls der Speicher je unlesbar wäre: aufbewahren

// Macht aus einem Datum den Tagesschlüssel "JJJJ-MM-TT".
// Wichtig: nach LOKALER Uhrzeit des Geräts. (Die eingebaute Funktion toISOString()
// rechnet in Weltzeit/UTC – kurz nach Mitternacht wäre das bei uns noch "gestern".)
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Leere Daten ohne Gewohnheiten (für Tests und als Grundgerüst)
function emptyData() {
  return { version: 2, userId: 'owner', habits: [], entries: {} };
}

// Unabhängige Kopie einer Gewohnheit, immer mit Archivliste
function copyHabit(habit) {
  const copy = JSON.parse(JSON.stringify(habit));
  if (!Array.isArray(copy.archived)) copy.archived = [];
  return copy;
}

// Anfangszustand, z. B. nach Neuinstallation: Startliste aus habits.js, keine Historie
function defaultData(defaults = DEFAULT_HABITS) {
  return { version: 2, userId: 'owner', habits: defaults.map(copyHabit), entries: {} };
}

// Migration: Daten aus Version 1 (nur Einträge) plus die frühere feste Liste
// ergeben Daten im Format Version 2. Verändert die alten Daten nicht.
function migrateV1(oldData, defaults = DEFAULT_HABITS) {
  return {
    version: 2,
    userId: typeof oldData.userId === 'string' && oldData.userId ? oldData.userId : 'owner',
    habits: defaults.map(copyHabit),
    entries: JSON.parse(JSON.stringify(oldData.entries)),
  };
}

function parseOrNull(text) {
  if (text === null || text === undefined) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

function hasEntries(data) {
  return Boolean(data) && typeof data.entries === 'object' && data.entries !== null
    && !Array.isArray(data.entries);
}

// Liest die Daten aus dem Speicher.
//   1. Daten Version 2 vorhanden → nehmen.
//   2. Sonst Daten Version 1 vorhanden → einmalig übernehmen (Migration) und als
//      Version 2 speichern. Der alte Schlüssel bleibt unverändert.
//   3. Sonst → Startliste ohne Historie.
// Wäre der Speicher Version 2 je unlesbar, wird sein Inhalt unter BROKEN_KEY
// aufbewahrt, statt ihn stillschweigend zu überschreiben.
// store: normalerweise localStorage; die Tests geben einen Ersatzspeicher hinein.
function loadData(store = localStorage) {
  let data = null;
  try {
    const text = store.getItem(STORAGE_KEY);
    if (text !== null) {
      const stored = parseOrNull(text);
      if (hasEntries(stored) && stored.version === 2 && Array.isArray(stored.habits)) {
        return stored;
      }
      store.setItem(BROKEN_KEY, text);
    }
    const legacy = parseOrNull(store.getItem(LEGACY_KEY));
    data = hasEntries(legacy) ? migrateV1(legacy) : defaultData();
    store.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
  } catch (error) {
    console.error('Daten konnten nicht gelesen oder gespeichert werden:', error);
    return data || defaultData();
  }
}

// Schreibt die Daten in den Speicher.
function saveData(data, store = localStorage) {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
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

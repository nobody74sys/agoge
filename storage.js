// storage.js
// Alles rund ums Speichern im localStorage (kleiner Speicher im Browser, nur auf diesem Gerät).
//
// Gespeichert werden nur Rohdaten: welche Gewohnheit an welchem Tag erledigt ist.
// Streaks werden später daraus berechnet und NICHT gespeichert.
//
// Format ab Etappe I (als JSON-Text, Schlüssel "agoge-data-v6"):
// {
//   "version": 6,
//   "userId": "owner",
//   "habits": [ { "id": "duolingo", "name": "Duolingo", "rhythm": "daily",
//                 "startDate": "2026-12-05", "archived": [] }, … ],   ← Reihenfolge = Anzeige
//   "entries": {
//     "2026-12-05": { "duolingo": { "done": true } }              ← mit Zähler zusätzlich "sets",
//                                                                      mit Mengen "amounts"
//   },
//   "notes": {                                                         ← seit Etappe B
//     "2026-12-05": { "duolingo": "nur 10 Minuten" }
//   },
//   "avatar": { "figure": 1, "cloak": "rot", "outfit": null,            ← seit Etappe C
//               "shieldSign": "lambda", "helmet": "standard" }
// }
//
// "avatar" ist die einzige Avatar-Angabe, die gespeichert wird: die eigene Wahl.
// Rang, Kampfserie und Abzeichen werden immer aus der Historie berechnet (rank.js).
//
// Notizen stehen absichtlich getrennt von den Haken: Wird ein Haken entfernt,
// löscht toggleDone den ganzen Eintrag – die Notiz bleibt davon unberührt. Und die
// Streak-Berechnung liest nur "entries", eine Notiz kann den Streak also nie ändern.
//
// Seit Etappe E3 kann eine Gewohnheit einen Zähler ("counter", siehe counter.js) und eigene
// Unterpunkte haben ("steps"); deren Häkchen stehen getrennt in "checks" (siehe steps.js).
// Seit Etappe I kann sie stattdessen Mengen haben ("measures", siehe amounts.js).
// Version 5 (Schlüssel "agoge-data-v5", Etappe E3) war genauso, nur ohne Mengen.
// Version 4 (Schlüssel "agoge-data-v4", Etappe C) war genauso, dazu ohne Zähler und Unterpunkte.
// Version 3 (Schlüssel "agoge-data-v3", Etappe B) zusätzlich ohne "avatar".
// Version 2 (Schlüssel "agoge-data-v2", Etappe A2) zusätzlich ohne "notes".
// Version 1 (Schlüssel "agoge-data-v1") hatte nur userId und entries; die
// Gewohnheiten standen fest im Code (habits.js). Beim ersten Start mit einer neuen
// Version werden die Daten einmalig übernommen (Migration). Alte Schlüssel werden dabei
// nur gelesen und bleiben als Sicherung unverändert stehen.

const STORAGE_KEY = 'agoge-data-v6';
const V5_KEY = 'agoge-data-v5';              // Version 5: nur lesen, nie schreiben
const V4_KEY = 'agoge-data-v4';              // Version 4: nur lesen, nie schreiben
const V3_KEY = 'agoge-data-v3';              // Version 3: nur lesen, nie schreiben
const V2_KEY = 'agoge-data-v2';              // Version 2: nur lesen, nie schreiben
const LEGACY_KEY = 'agoge-data-v1';          // Version 1: nur lesen, nie schreiben
const BROKEN_KEY = 'agoge-data-v6-defekt';   // falls der Speicher je unlesbar wäre: aufbewahren
const DATA_VERSION = 6;
const MAX_NOTE_LENGTH = 200;                 // Zeichen pro Notiz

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
  return { version: DATA_VERSION, userId: 'owner', habits: [], entries: {}, notes: {}, avatar: cleanAvatar() };
}

// Unabhängige Kopie einer Gewohnheit, immer mit Archivliste
function copyHabit(habit) {
  const copy = JSON.parse(JSON.stringify(habit));
  if (!Array.isArray(copy.archived)) copy.archived = [];
  return copy;
}

// Daten mit der früheren Startliste aus habits.js, keine Historie.
// Seit Etappe D1 startet eine Neuinstallation mit LEERER Liste (emptyData); diese
// Funktion wird nur noch in den Tests gebraucht.
function defaultData(defaults = DEFAULT_HABITS) {
  return { version: DATA_VERSION, userId: 'owner', habits: defaults.map(copyHabit), entries: {}, notes: {},
    avatar: cleanAvatar() };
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

// Migration: Daten aus Version 2 ergeben Version 3 – alles bleibt gleich,
// dazu kommt ein leerer Notizbereich. Verändert die alten Daten nicht.
function migrateV2(oldData) {
  return {
    version: 3,
    userId: typeof oldData.userId === 'string' && oldData.userId ? oldData.userId : 'owner',
    habits: oldData.habits.map(copyHabit),
    entries: JSON.parse(JSON.stringify(oldData.entries)),
    notes: {},
  };
}

// Migration: Daten aus Version 3 ergeben Version 4 – alles bleibt gleich,
// dazu kommt die Standard-Avatar-Wahl. Verändert die alten Daten nicht.
function migrateV3(oldData) {
  return {
    version: 4,
    userId: typeof oldData.userId === 'string' && oldData.userId ? oldData.userId : 'owner',
    habits: oldData.habits.map(copyHabit),
    entries: JSON.parse(JSON.stringify(oldData.entries)),
    notes: JSON.parse(JSON.stringify(oldData.notes)),
    avatar: cleanAvatar(),
  };
}

// Migration: Daten aus Version 4 ergeben Version 5 – alles bleibt gleich. Die neue
// Version schützt davor, dass eine ältere App Daten mit Zählern einliest und dabei
// die Sätze verliert. Verändert die alten Daten nicht.
function migrateV4(oldData) {
  return {
    version: 5,
    userId: typeof oldData.userId === 'string' && oldData.userId ? oldData.userId : 'owner',
    habits: oldData.habits.map(copyHabit),
    entries: JSON.parse(JSON.stringify(oldData.entries)),
    notes: JSON.parse(JSON.stringify(oldData.notes)),
    avatar: cleanAvatar(oldData.avatar),
  };
}

// Migration: Daten aus Version 5 ergeben Version 6 – alles bleibt gleich, auch die abgehakten
// Unterpunkte ("checks"). Die neue Version schützt davor, dass eine ältere App Daten mit
// Mengen einliest und sie dabei verliert. Verändert die alten Daten nicht.
function migrateV5(oldData) {
  const data = { ...migrateV4(oldData), version: DATA_VERSION };
  if (isObjectMap(oldData.checks)) data.checks = JSON.parse(JSON.stringify(oldData.checks));
  return data;
}

// Ältere Daten über alle Zwischenstufen in die aktuelle Version bringen
function migrateToCurrent(oldData, version, defaults = DEFAULT_HABITS) {
  let data = oldData;
  if (version <= 1) data = migrateV1(data, defaults);
  if (version <= 2) data = migrateV2(data);
  if (version <= 3) data = migrateV3(data);
  if (version <= 4) data = migrateV4(data);
  return migrateV5(data);
}

function parseOrNull(text) {
  if (text === null || text === undefined) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

function isObjectMap(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasEntries(data) {
  return Boolean(data) && isObjectMap(data.entries);
}

// Gültige Daten der angegebenen Version?
function isDataVersion(data, version) {
  if (!hasEntries(data) || data.version !== version) return false;
  if (version >= 2 && !Array.isArray(data.habits)) return false;
  if (version >= 3 && !isObjectMap(data.notes)) return false;
  // Die Avatar-Wahl wird hier absichtlich nicht verlangt: Fehlt sie oder ist sie
  // kaputt, gilt der Standard (loadData). Daran dürfen nie die Gewohnheitsdaten hängen.
  return true;
}

// Liest die Daten aus dem Speicher.
//   1. Daten Version 6 vorhanden → nehmen (die Avatar-Wahl wird dabei bereinigt).
//   2. Sonst Daten Version 5 vorhanden → einmalig übernehmen (Migration).
//   3. Sonst Daten Version 4, 3, 2 oder 1 vorhanden → über alle Zwischenstufen nach Version 6.
//   4. Sonst (Neuinstallation) → leere Liste ohne Gewohnheiten (seit Etappe D1).
//      Die Startliste aus habits.js gilt nur noch für die Übernahme von Version-1-Daten.
// Das Ergebnis von 2–4 wird als Version 6 gespeichert. Alte Schlüssel bleiben unverändert.
// Wäre der Speicher Version 6 je unlesbar, wird sein Inhalt unter BROKEN_KEY
// aufbewahrt, statt ihn stillschweigend zu überschreiben.
// store: normalerweise localStorage; die Tests geben einen Ersatzspeicher hinein.
function loadData(store = localStorage) {
  let data = null;
  try {
    const text = store.getItem(STORAGE_KEY);
    if (text !== null) {
      const stored = parseOrNull(text);
      if (isDataVersion(stored, DATA_VERSION)) {
        stored.avatar = cleanAvatar(stored.avatar);
        return stored;
      }
      store.setItem(BROKEN_KEY, text);
    }
    const v5 = parseOrNull(store.getItem(V5_KEY));
    const v4 = parseOrNull(store.getItem(V4_KEY));
    const v3 = parseOrNull(store.getItem(V3_KEY));
    const v2 = parseOrNull(store.getItem(V2_KEY));
    const legacy = parseOrNull(store.getItem(LEGACY_KEY));
    if (isDataVersion(v5, 5)) data = migrateToCurrent(v5, 5);
    else if (isDataVersion(v4, 4)) data = migrateToCurrent(v4, 4);
    else if (isDataVersion(v3, 3)) data = migrateToCurrent(v3, 3);
    else if (isDataVersion(v2, 2)) data = migrateToCurrent(v2, 2);
    else if (hasEntries(legacy)) data = migrateToCurrent(legacy, 1);
    else data = emptyData();
    store.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
  } catch (error) {
    console.error('Daten konnten nicht gelesen oder gespeichert werden:', error);
    return data || emptyData();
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
  data.entries[day][habitId] = { ...data.entries[day][habitId], done: true, option }; // Mengen bleiben
  return data;
}

// Welche Option wurde an diesem Tag gewählt? (oder null)
function chosenOption(data, day, habitId) {
  const dayEntries = data.entries[day];
  return (dayEntries && dayEntries[habitId] && dayEntries[habitId].option) || null;
}

// ---------- Notizen (Etappe B) ----------
// Je Gewohnheit und Tag höchstens eine kurze Notiz. Sie ändert nie den Erledigt-Status.

// Notiz an diesem Tag (oder null)
function noteFor(data, day, habitId) {
  const dayNotes = data.notes && data.notes[day];
  return (dayNotes && typeof dayNotes[habitId] === 'string') ? dayNotes[habitId] : null;
}

// Notiz setzen, ändern oder löschen. Leerzeichen außen werden entfernt;
// ein leerer Text löscht die Notiz.
// Ergebnis: { ok: true, note } (note = null, wenn gelöscht) oder { ok: false, error }
function setNote(data, day, habitId, rawText) {
  const text = String(rawText === null || rawText === undefined ? '' : rawText).trim();
  if (text.length > MAX_NOTE_LENGTH) {
    return { ok: false, error: `Die Notiz darf höchstens ${MAX_NOTE_LENGTH} Zeichen lang sein.` };
  }
  if (!data.notes) data.notes = {};
  if (text === '') {
    if (data.notes[day]) {
      delete data.notes[day][habitId];
      if (Object.keys(data.notes[day]).length === 0) delete data.notes[day];
    }
    return { ok: true, note: null };
  }
  if (!data.notes[day]) data.notes[day] = {};
  data.notes[day][habitId] = text;
  return { ok: true, note: text };
}

// ---------- Avatar-Wahl (Etappe C) ----------

// Neue Avatar-Wahl übernehmen. Unbekannte Werte werden durch den Standard ersetzt
// (cleanAvatar in rank.js). Ergebnis: die gespeicherte Wahl
function setAvatar(data, choice) {
  data.avatar = cleanAvatar({ ...cleanAvatar(data.avatar), ...choice });
  return data.avatar;
}

// ---------- Anzeige-Zustand (Etappe C) ----------
// Merkt sich nur, was die Oberfläche schon gezeigt hat: an welchem Tag der Hinweis
// "Kampftag erfüllt" kam und welcher Rang zuletzt gemeldet wurde. Seit Etappe G1 auch
// den Tag des letzten Backups und bis wann der Backup-Hinweis ausgeblendet ist ("Später").
// Das sind keine Gewohnheitsdaten: eigener Schlüssel, nicht im Backup. Geht er verloren,
// kommt höchstens ein Hinweis einmal zu viel.
const UI_KEY = 'agoge-ui';

function loadUiState(store = localStorage) {
  let stored = null;
  try {
    stored = parseOrNull(store.getItem(UI_KEY));
  } catch (error) {
    stored = null;
  }
  const source = isObjectMap(stored) ? stored : {};
  const dayOrNull = (value) => (typeof value === 'string' && isRealDay(value) ? value : null); // backup.js
  return {
    celebratedDay: typeof source.celebratedDay === 'string' ? source.celebratedDay : null,
    seenRank: typeof source.seenRank === 'string' ? source.seenRank : null,
    lastBackupDay: dayOrNull(source.lastBackupDay),
    backupSnoozedUntil: dayOrNull(source.backupSnoozedUntil),
    yesterdayHiddenOn: dayOrNull(source.yesterdayHiddenOn), // Karte "Gestern vergessen?" ausgeblendet am
    doneCollapsed: source.doneCollapsed === true,           // "Erledigt" in der Heute-Liste eingeklappt
  };
}

function saveUiState(state, store = localStorage) {
  try {
    store.setItem(UI_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Anzeige-Zustand konnte nicht gespeichert werden:', error);
  }
}

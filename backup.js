// backup.js
// Export und Import aller Daten als JSON-Datei (Backup).
//
// Alles hier sind "reine Funktionen": Sie bekommen ihre Eingaben übergeben und
// lesen weder Speicher noch Uhr. Deshalb lassen sie sich in tests.html prüfen.
// Das Antippen der Knöpfe steht in data-view.js.
//
// Aufbau einer Backup-Datei:
// {
//   "app": "agoge",               ← Kennung: Datei stammt aus Agoge
//   "formatVersion": 1,           ← Aufbau der Datei (steigt, wenn sich das Format ändert)
//   "exportedAt": "2026-12-06T20:15:00",
//   "data": { "version": 1, "userId": "owner", "entries": { … } }   ← genau der Speicherinhalt
// }

const BACKUP_APP_ID = 'agoge';
const BACKUP_FORMAT_VERSION = 1;
const BACKUP_MAX_BYTES = 5 * 1024 * 1024; // 5 MB, echte Backups sind viel kleiner
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Dateiname, z. B. "agoge-backup-v1-2026-12-06.json"
function exportFileName(day) {
  return `agoge-backup-v${BACKUP_FORMAT_VERSION}-${day}.json`;
}

// Zeitpunkt nach Gerätezeit, z. B. "2026-12-06T20:15:00"
function localTimestamp(date) {
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  return `${dateKey(date)}T${time}`;
}

// Inhalt der Backup-Datei als Text (eingerückt, damit man ihn notfalls lesen kann)
function buildExportText(data, now) {
  const backup = {
    app: BACKUP_APP_ID,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: localTimestamp(now),
    data,
  };
  return JSON.stringify(backup, null, 2);
}

// Kurze Übersicht über Daten: wie viele Gewohnheiten und Einträge, welcher Zeitraum.
// Ergebnis: { habits, entries, from, to } (from/to = null, wenn keine Einträge)
function backupSummary(data) {
  const habitIds = new Set();
  let entries = 0;
  let from = null;
  let to = null;
  for (const [day, dayEntries] of Object.entries(data.entries)) {
    for (const [habitId, entry] of Object.entries(dayEntries)) {
      if (!entry.done) continue;
      habitIds.add(habitId);
      entries += 1;
      if (from === null || day < from) from = day;
      if (to === null || day > to) to = day;
    }
  }
  return { habits: habitIds.size, entries, from, to };
}

function isRealDay(key) {
  return DAY_KEY_PATTERN.test(key) && utcToKey(keyToUTC(key)) === key; // z. B. kein 31.02.
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function importError(message) {
  return { ok: false, error: message };
}

// Prüft den Text einer Backup-Datei.
// Ergebnis bei Erfolg: { ok: true, data, summary, exportedAt }
//   data = saubere Kopie im Speicherformat (nur bekannte Felder, nur erledigte Einträge)
// Ergebnis bei Fehler: { ok: false, error: "Grund für den Nutzer" }
// Verändert nichts: weder den Speicher noch die übergebenen Daten.
function parseImport(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    return importError('Die Datei ist leer.');
  }
  if (text.length > BACKUP_MAX_BYTES) {
    return importError('Die Datei ist zu groß für ein Agoge-Backup.');
  }

  let backup;
  try {
    backup = JSON.parse(text);
  } catch (error) {
    return importError('Die Datei ist kein Agoge-Backup (Inhalt nicht lesbar).');
  }

  if (!isPlainObject(backup) || backup.app !== BACKUP_APP_ID) {
    return importError('Die Datei stammt nicht aus Agoge.');
  }
  if (!Number.isInteger(backup.formatVersion) || backup.formatVersion < 1) {
    return importError('Die Datei hat keine gültige Formatversion.');
  }
  if (backup.formatVersion > BACKUP_FORMAT_VERSION) {
    return importError('Die Datei ist neuer als diese App. Bitte zuerst die App aktualisieren.');
  }

  const source = backup.data;
  if (!isPlainObject(source) || source.version !== 1 || !isPlainObject(source.entries)) {
    return importError('Die Datei ist beschädigt (Datenteil fehlt oder ist unvollständig).');
  }

  // Saubere Kopie aufbauen und dabei jeden Eintrag prüfen
  const entries = {};
  for (const [day, dayEntries] of Object.entries(source.entries)) {
    if (!isRealDay(day)) {
      return importError(`Die Datei ist beschädigt (ungültiges Datum „${day}“).`);
    }
    if (!isPlainObject(dayEntries)) {
      return importError(`Die Datei ist beschädigt (Einträge vom ${day}).`);
    }
    for (const [habitId, entry] of Object.entries(dayEntries)) {
      if (habitId === '' || !isPlainObject(entry) || typeof entry.done !== 'boolean') {
        return importError(`Die Datei ist beschädigt (Eintrag „${habitId}“ vom ${day}).`);
      }
      if (entry.option !== undefined && typeof entry.option !== 'string') {
        return importError(`Die Datei ist beschädigt (Auswahl bei „${habitId}“ vom ${day}).`);
      }
      if (!entry.done) continue; // "nicht erledigt" wird ohnehin nicht gespeichert
      if (!entries[day]) entries[day] = {};
      entries[day][habitId] = entry.option === undefined
        ? { done: true }
        : { done: true, option: entry.option };
    }
  }

  const data = {
    version: 1,
    userId: typeof source.userId === 'string' && source.userId ? source.userId : 'owner',
    entries,
  };
  const exportedAt = typeof backup.exportedAt === 'string' ? backup.exportedAt : null;
  return { ok: true, data, summary: backupSummary(data), exportedAt };
}

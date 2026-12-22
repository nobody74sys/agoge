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
//   "formatVersion": 6,           ← Aufbau der Datei (steigt, wenn sich das Format ändert)
//   "exportedAt": "2026-12-06T20:15:00",
//   "data": { "version": 6, "userId": "owner", "habits": [ … ], "entries": { … }, "notes": { … },
//             "avatar": { … } }
// }                                 ↑ genau der Speicherinhalt
//
// Ältere Backups bleiben importierbar und werden dabei wie beim App-Update migriert:
//   Format 1 (Etappe A1): ohne Gewohnheitsliste und ohne Notizen
//   Format 2 (Etappe A2): mit Gewohnheitsliste, ohne Notizen
//   Format 3 (Etappe B):  mit Notizen, ohne Avatar-Wahl
//   Format 4 (Etappe C):  mit Avatar-Wahl, ohne Zähler und Unterpunkte
//   Format 5 (Etappe E3): mit Zähler und Unterpunkten, ohne Mengen
// Fehlt die Avatar-Wahl oder enthält sie Unbekanntes, gilt der Standard. Eine
// Skin-Angabe darf nie verhindern, dass echte Daten zurückkommen.

const BACKUP_APP_ID = 'agoge';
const BACKUP_FORMAT_VERSION = 6;
const BACKUP_MAX_BYTES = 5 * 1024 * 1024; // 5 MB, echte Backups sind viel kleiner
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Dateiname mit Datum und Uhrzeit (Gerätezeit), z. B. "agoge-backup-v6-2026-12-06-1430.json".
// Die Uhrzeit sorgt dafür, dass sich zwei Backups vom selben Tag nicht überschreiben.
// Für den Import spielt der Name keine Rolle: Geprüft wird nur der Inhalt. Deshalb
// bleiben auch ältere Backups ohne Uhrzeit (z. B. "agoge-backup-v1-2026-12-06.json") importierbar.
function exportFileName(now) {
  const time = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
  return `agoge-backup-v${BACKUP_FORMAT_VERSION}-${dateKey(now)}-${time}.json`;
}

// "2026-12-06" → "06.12.2026"
function germanDate(day) {
  const [y, m, d] = day.split('-');
  return `${d}.${m}.${y}`;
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

// Kurze Übersicht über Daten: wie viele Gewohnheiten (davon archiviert),
// Einträge und Notizen, welcher Zeitraum (der erledigten Einträge).
// Ergebnis: { habits, archived, entries, notes, from, to } (from/to = null, wenn keine Einträge)
function backupSummary(data) {
  let entries = 0;
  let from = null;
  let to = null;
  for (const [day, dayEntries] of Object.entries(data.entries)) {
    for (const entry of Object.values(dayEntries)) {
      if (!entry.done) continue;
      entries += 1;
      if (from === null || day < from) from = day;
      if (to === null || day > to) to = day;
    }
  }
  const archived = data.habits.filter((habit) =>
    (habit.archived || []).some((period) => period.to === null)).length;
  let notes = 0;
  for (const dayNotes of Object.values(data.notes || {})) notes += Object.keys(dayNotes).length;
  return { habits: data.habits.length, archived, entries, notes, from, to };
}

function isRealDay(key) {
  return DAY_KEY_PATTERN.test(key) && utcToKey(keyToUTC(key)) === key; // z. B. kein 31.02.
}

// ---------- Backup-Hinweis (Etappe G1) ----------
// Gerechnet wird in Kalendertagen, nicht in Stunden.

const BACKUP_REMIND_DAYS = 30; // ab so vielen Tagen ohne Backup kommt der Hinweis
const BACKUP_SNOOZE_DAYS = 7;  // so lange blendet "Später" ihn aus

function daysBetween(from, to) {
  return Math.round((keyToUTC(to) - keyToUTC(from)) / (24 * 60 * 60 * 1000));
}

// Text für die Seite "Backup". lastBackupDay = null: noch kein Backup bekannt
function lastBackupText(lastBackupDay, today) {
  if (!lastBackupDay) return 'Noch kein Backup bekannt.';
  const age = daysBetween(lastBackupDay, today);
  const text = `Letztes Backup: ${germanDate(lastBackupDay)}`;
  if (age < 0) return `${text}.`; // Geräteuhr wurde zurückgestellt
  return `${text} (${age === 0 ? 'heute' : age === 1 ? 'gestern' : `vor ${age} Tagen`}).`;
}

// Kurzer Stand für die Einstellungen, z. B. "vor 3 Tagen"
function backupAgeText(lastBackupDay, today) {
  if (!lastBackupDay) return 'noch kein Backup bekannt';
  const age = daysBetween(lastBackupDay, today);
  if (age < 0) return `am ${germanDate(lastBackupDay)}`; // Geräteuhr wurde zurückgestellt
  return age === 0 ? 'heute' : age === 1 ? 'gestern' : `vor ${age} Tagen`;
}

// Ist ein Backup fällig? Wie der Hinweis, aber ohne Rücksicht auf "Später".
function backupIsDue(habits, lastBackupDay, today) {
  return backupReminderText(habits, lastBackupDay, null, today) !== '';
}

// Text des Hinweises in der Heute-Liste, '' = kein Hinweis.
// Ohne bekanntes Backup zählen die Tage ab dem frühesten Startdatum der Gewohnheiten.
function backupReminderText(habits, lastBackupDay, snoozedUntil, today) {
  if (snoozedUntil && today < snoozedUntil) return '';
  const since = lastBackupDay || habits.map((habit) => habit.startDate).sort()[0];
  if (!since) return '';
  const age = daysBetween(since, today);
  if (age < BACKUP_REMIND_DAYS) return '';
  return lastBackupDay
    ? `Dein letztes Backup ist ${age} Tage her.`
    : 'Noch kein Backup bekannt. Deine Haken liegen nur auf diesem Gerät.';
}

// Tag, an dem eine importierte Datei exportiert wurde ("2026-11-10T20:15:00" → "2026-11-10").
// null, wenn die Angabe fehlt, ungültig ist oder in der Zukunft liegt.
function backupDayOfImport(exportedAt, today) {
  const day = typeof exportedAt === 'string' ? exportedAt.slice(0, 10) : '';
  return isRealDay(day) && day <= today ? day : null;
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function importError(message) {
  return { ok: false, error: message };
}

// Prüft eine Gewohnheit aus einem Backup im Format 2.
// Ergebnis: saubere Kopie (nur bekannte Felder) oder ein Fehlertext (String)
function cleanHabit(habit, usedIds) {
  if (!isPlainObject(habit) || typeof habit.id !== 'string' || habit.id === '') {
    return 'Gewohnheit ohne gültige Kennung';
  }
  const label = `Gewohnheit „${habit.id}“`;
  if (usedIds.has(habit.id)) return `${label} ist doppelt`;
  usedIds.add(habit.id);
  if (typeof habit.name !== 'string' || habit.name.trim() === '' || habit.name.length > 40) {
    return `${label}: ungültiger Name`;
  }
  if (typeof habit.startDate !== 'string' || !isRealDay(habit.startDate)) {
    return `${label}: ungültiges Startdatum`;
  }
  const clean = { id: habit.id, name: habit.name, rhythm: habit.rhythm };
  if (habit.rhythm === 'weekdays') {
    const days = habit.days;
    if (!Array.isArray(days) || days.length === 0 || new Set(days).size !== days.length
      || !days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7)) {
      return `${label}: ungültige Wochentage`;
    }
    clean.days = [...days];
  } else if (habit.rhythm === 'weekly') {
    if (!Number.isInteger(habit.target) || habit.target < 1 || habit.target > 7) {
      return `${label}: ungültiges Wochenziel`;
    }
    clean.target = habit.target;
  } else if (habit.rhythm !== 'daily') {
    return `${label}: unbekannter Rhythmus`;
  }
  clean.startDate = habit.startDate;
  if (habit.options !== undefined) {
    if (!Array.isArray(habit.options) || !habit.options.every((o) => typeof o === 'string' && o)) {
      return `${label}: ungültige Auswahl`;
    }
    clean.options = [...habit.options];
  }
  const archived = habit.archived === undefined ? [] : habit.archived;
  if (!Array.isArray(archived)) return `${label}: ungültige Archivzeiträume`;
  clean.archived = [];
  for (const period of archived) {
    const validTo = period && (period.to === null
      || (typeof period.to === 'string' && isRealDay(period.to) && period.to >= period.from));
    if (!isPlainObject(period) || typeof period.from !== 'string' || !isRealDay(period.from) || !validTo) {
      return `${label}: ungültiger Archivzeitraum`;
    }
    clean.archived.push({ from: period.from, to: period.to });
  }
  if (clean.archived.filter((period) => period.to === null).length > 1) {
    return `${label}: ungültiger Archivzeitraum`;
  }
  if (habit.counter !== undefined) { // Zähler (Format 5, siehe counter.js)
    const reps = isPlainObject(habit.counter) ? habit.counter.reps : undefined;
    if (reps !== null && (typeof reps !== 'number' || !checkReps(reps).ok)) return `${label}: ungültiger Zähler`;
    clean.counter = { reps };
    const { unit } = habit.counter; // was gezählt wird (Etappe G2, darf fehlen)
    if (unit !== undefined) {
      if (typeof unit !== 'string' || unit.trim() === '' || unit.length > 40) return `${label}: ungültiger Zähler`;
      clean.counter.unit = unit;
    }
  }
  if (habit.steps !== undefined) { // Unterpunkte (Format 5, siehe steps.js)
    clean.steps = cleanSteps(habit.steps);
    if (clean.steps === null) return `${label}: ungültige Unterpunkte`;
  }
  if (habit.measures !== undefined) { // Einheiten für Mengen (Format 6, siehe amounts.js)
    clean.measures = cleanMeasures(habit.measures);
    if (clean.measures === null) return `${label}: ungültige Einheiten`;
  }
  return clean;
}

// Prüft den Text einer Backup-Datei.
// defaults: Startliste für Backups im Format 1 (normalerweise aus habits.js)
// Ergebnis bei Erfolg: { ok: true, data, summary, exportedAt, migrated }
//   data = saubere Kopie im aktuellen Speicherformat (nur bekannte Felder, nur erledigte Einträge)
//   migrated = true, wenn ein älteres Backup (Format 1 bis 5) übernommen wurde
// Ergebnis bei Fehler: { ok: false, error: "Grund für den Nutzer" }
// Verändert nichts: weder den Speicher noch die übergebenen Daten.
function parseImport(text, defaults = DEFAULT_HABITS) {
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

  // Formatversion der Datei = Version des Datenteils:
  // 1 (ohne Gewohnheiten), 2 (mit Gewohnheiten), 3 (zusätzlich Notizen), 4 (zusätzlich Avatar-Wahl),
  // 5 (zusätzlich Zähler und Unterpunkte), 6 (zusätzlich Mengen)
  const source = backup.data;
  const dataVersion = backup.formatVersion;
  if (!isPlainObject(source) || source.version !== dataVersion || !isPlainObject(source.entries)
    || (dataVersion >= 2 && !Array.isArray(source.habits))
    || (dataVersion >= 3 && !isPlainObject(source.notes))) {
    return importError('Die Datei ist beschädigt (Datenteil fehlt oder ist unvollständig).');
  }

  let habits;
  if (dataVersion >= 2) {
    habits = [];
    const usedIds = new Set();
    for (const habit of source.habits) {
      const clean = cleanHabit(habit, usedIds);
      if (typeof clean === 'string') return importError(`Die Datei ist beschädigt (${clean}).`);
      habits.push(clean);
    }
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
      if (entry.sets !== undefined && !areValidSets(entry.sets)) {
        return importError(`Die Datei ist beschädigt (Sätze bei „${habitId}“ vom ${day}).`);
      }
      const amounts = entry.amounts === undefined ? undefined
        : cleanAmounts(entry.amounts, (habits || []).find((habit) => habit.id === habitId));
      if (amounts === null) {
        return importError(`Die Datei ist beschädigt (Mengen bei „${habitId}“ vom ${day}).`);
      }
      if (!entry.done) continue; // "nicht erledigt" wird ohnehin nicht gespeichert
      if (!entries[day]) entries[day] = {};
      const clean = { done: true };
      if (entry.option !== undefined) clean.option = entry.option;
      if (entry.sets !== undefined) clean.sets = [...entry.sets];
      if (amounts) {
        if (entry.ticked === true) clean.ticked = true;
        clean.amounts = amounts;
      }
      entries[day][habitId] = clean;
    }
  }

  // Notizen prüfen (nur Format 3): echtes Datum, Text mit höchstens 200 Zeichen
  const notes = {};
  if (dataVersion >= 3) {
    for (const [day, dayNotes] of Object.entries(source.notes)) {
      if (!isRealDay(day)) {
        return importError(`Die Datei ist beschädigt (ungültiges Datum „${day}“ bei den Notizen).`);
      }
      if (!isPlainObject(dayNotes)) {
        return importError(`Die Datei ist beschädigt (Notizen vom ${day}).`);
      }
      for (const [habitId, note] of Object.entries(dayNotes)) {
        if (habitId === '' || typeof note !== 'string' || note.trim().length > MAX_NOTE_LENGTH) {
          return importError(`Die Datei ist beschädigt (Notiz „${habitId}“ vom ${day}).`);
        }
        if (note.trim() === '') continue; // leere Notiz = keine Notiz
        if (!notes[day]) notes[day] = {};
        notes[day][habitId] = note.trim();
      }
    }
  }

  // Abgehakte Unterpunkte prüfen (ab Format 5, darf fehlen)
  const checks = {};
  if (dataVersion >= 5 && source.checks !== undefined) {
    if (!isPlainObject(source.checks)) return importError('Die Datei ist beschädigt (Unterpunkte).');
    for (const [day, dayChecks] of Object.entries(source.checks)) {
      if (!isRealDay(day) || !isPlainObject(dayChecks)
        || !Object.entries(dayChecks).every(([habitId, list]) => habitId !== '' && areValidChecks(list))) {
        return importError(`Die Datei ist beschädigt (Unterpunkte vom „${day}“).`);
      }
      if (Object.keys(dayChecks).length > 0) checks[day] = JSON.parse(JSON.stringify(dayChecks));
    }
  }

  const userId = typeof source.userId === 'string' && source.userId ? source.userId : 'owner';
  const cleaned = { version: DATA_VERSION, userId, habits, entries, notes, avatar: cleanAvatar(source.avatar) };
  if (Object.keys(checks).length > 0) cleaned.checks = checks;
  const data = dataVersion < DATA_VERSION ? migrateToCurrent(cleaned, dataVersion, defaults) : cleaned;
  const exportedAt = typeof backup.exportedAt === 'string' ? backup.exportedAt : null;
  return { ok: true, data, summary: backupSummary(data), exportedAt,
    migrated: dataVersion < BACKUP_FORMAT_VERSION };
}

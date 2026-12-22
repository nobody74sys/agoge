// manage.js
// Gewohnheiten verwalten: anlegen, umbenennen, Reihenfolge ändern, archivieren,
// wiederherstellen, endgültig löschen.
//
// Reine Funktionen wie in storage.js: Sie ändern das übergebene data-Objekt und
// lesen weder Uhr noch Speicher ("heute" wird übergeben). Speichern macht der Aufrufer.
// Fehler kommen als { ok: false, error: "Text für den Nutzer" } zurück, dann ist
// nichts verändert.

const MAX_NAME_LENGTH = 40;

const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

function failed(error) {
  return { ok: false, error };
}

// Prüft einen Namen. Ergebnis: { ok: true, name } (ohne Leerzeichen außen) oder Fehler
function checkName(rawName) {
  const name = String(rawName || '').trim();
  if (name === '') return failed('Bitte einen Namen eingeben.');
  if (name.length > MAX_NAME_LENGTH) {
    return failed(`Der Name darf höchstens ${MAX_NAME_LENGTH} Zeichen lang sein.`);
  }
  return { ok: true, name };
}

function findHabit(data, habitId) {
  return data.habits.find((habit) => habit.id === habitId) || null;
}

// Ist die Gewohnheit gerade archiviert (offener Archivzeitraum)?
function isArchivedNow(habit) {
  return (habit.archived || []).some((period) => period.to === null);
}

// Stand für die Einstellungen, z. B. "8 aktiv, 1 archiviert"
function habitCountText(habits) {
  if (!habits.length) return 'noch keine';
  const archived = habits.filter(isArchivedNow).length;
  return `${habits.length - archived} aktiv${archived ? `, ${archived} archiviert` : ''}`;
}

// Neue, nie zuvor benutzte Kennung, z. B. "h-mio3k2x8"
function newHabitId(data, now) {
  const used = new Set(data.habits.map((habit) => habit.id));
  for (const area of [data.entries, data.notes || {}, data.checks || {}]) {
    for (const day of Object.keys(area)) {
      for (const habitId of Object.keys(area[day])) used.add(habitId);
    }
  }
  let n = now.getTime();
  let id = `h-${n.toString(36)}`;
  while (used.has(id)) {
    n += 1;
    id = `h-${n.toString(36)}`;
  }
  return id;
}

// Neue Gewohnheit anlegen. Startdatum ist heute. Rhythmus und Startdatum sind
// danach nicht mehr änderbar.
// input: { name, rhythm: "daily" | "weekdays" | "weekly", days: [1..7], target: 1..7,
//          counter: true = mehrmals am Tag zählen (counter.js) }
// Ergebnis: { ok: true, habit } oder Fehler
function addHabit(data, input, today, now) {
  const checked = checkName(input.name);
  if (!checked.ok) return checked;

  const habit = { id: newHabitId(data, now), name: checked.name, rhythm: input.rhythm };
  if (input.rhythm === 'weekdays') {
    const days = [...new Set(input.days || [])]
      .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
      .sort((a, b) => a - b);
    if (days.length === 0) return failed('Bitte mindestens einen Wochentag wählen.');
    habit.days = days;
  } else if (input.rhythm === 'weekly') {
    const target = Number(input.target);
    if (!Number.isInteger(target) || target < 1 || target > 7) {
      return failed('Bitte wählen, wie oft pro Woche (1 bis 7).');
    }
    habit.target = target;
  } else if (input.rhythm !== 'daily') {
    return failed('Bitte einen Rhythmus wählen.');
  }
  habit.startDate = today;
  habit.archived = [];
  if (input.counter) setCounter(habit, true);

  data.habits.push(habit);
  return { ok: true, habit };
}

// Nur der Name ändert sich; Kennung, Historie und Streak bleiben gleich.
function renameHabit(data, habitId, rawName) {
  const habit = findHabit(data, habitId);
  if (!habit) return failed('Gewohnheit nicht gefunden.');
  const checked = checkName(rawName);
  if (!checked.ok) return checked;
  habit.name = checked.name;
  return { ok: true, habit };
}

// Eine Gewohnheit um eine Stelle nach oben (-1) oder unten (+1) schieben.
// Gezählt wird nur unter den Gewohnheiten derselben Gruppe (aktiv bzw. archiviert),
// damit ↑/↓ in der Liste immer sichtbar etwas bewirkt.
function moveHabit(data, habitId, direction) {
  const habit = findHabit(data, habitId);
  if (!habit) return failed('Gewohnheit nicht gefunden.');
  const group = isArchivedNow(habit);
  const sameGroup = data.habits.filter((h) => isArchivedNow(h) === group);
  const position = sameGroup.indexOf(habit);
  const neighbour = sameGroup[position + direction];
  if (!neighbour) return { ok: true, moved: false }; // schon ganz oben bzw. unten

  const i = data.habits.indexOf(habit);
  const j = data.habits.indexOf(neighbour);
  data.habits[i] = neighbour;
  data.habits[j] = habit;
  return { ok: true, moved: true };
}

// Archivieren = Pause ab heute. Es wird nichts gelöscht.
function archiveHabit(data, habitId, today) {
  const habit = findHabit(data, habitId);
  if (!habit) return failed('Gewohnheit nicht gefunden.');
  if (!Array.isArray(habit.archived)) habit.archived = [];
  if (isArchivedNow(habit)) return { ok: true, habit };
  habit.archived.push({ from: today, to: null });
  return { ok: true, habit };
}

// Wiederherstellen: Die Pause endet gestern, ab heute ist die Gewohnheit wieder fällig.
// Am selben Tag wie das Archivieren verschwindet der Zeitraum ganz.
function restoreHabit(data, habitId, today) {
  const habit = findHabit(data, habitId);
  if (!habit) return failed('Gewohnheit nicht gefunden.');
  const open = (habit.archived || []).find((period) => period.to === null);
  if (!open) return { ok: true, habit };
  if (open.from >= today) {
    habit.archived = habit.archived.filter((period) => period !== open);
  } else {
    open.to = addDays(today, -1);
  }
  return { ok: true, habit };
}

// Wie viele Einträge (erledigte Tage) hat diese Gewohnheit? Für die Rückfrage beim Löschen.
function countEntries(data, habitId) {
  let count = 0;
  for (const dayEntries of Object.values(data.entries)) {
    if (dayEntries[habitId] && dayEntries[habitId].done) count += 1;
  }
  return count;
}

// Wie viele Notizen hat diese Gewohnheit? Für die Rückfrage beim Löschen.
function countNotes(data, habitId) {
  let count = 0;
  for (const dayNotes of Object.values(data.notes || {})) {
    if (typeof dayNotes[habitId] === 'string') count += 1;
  }
  return count;
}

// Endgültig löschen: Gewohnheit, alle ihre Einträge, Notizen und Unterpunkte. Nur für archivierte Gewohnheiten.
function deleteHabit(data, habitId) {
  const habit = findHabit(data, habitId);
  if (!habit) return failed('Gewohnheit nicht gefunden.');
  if (!isArchivedNow(habit)) return failed('Nur archivierte Gewohnheiten können gelöscht werden.');
  data.habits = data.habits.filter((h) => h !== habit);
  for (const day of Object.keys(data.entries)) {
    delete data.entries[day][habitId];
    if (Object.keys(data.entries[day]).length === 0) delete data.entries[day];
  }
  for (const day of Object.keys(data.notes || {})) {
    delete data.notes[day][habitId];
    if (Object.keys(data.notes[day]).length === 0) delete data.notes[day];
  }
  deleteStepChecks(data, habitId); // steps.js
  return { ok: true };
}

// Rhythmus als Text, z. B. "täglich", "Mo, Mi, Fr", "3× pro Woche"
function rhythmText(habit) {
  if (habit.rhythm === 'weekdays') return habit.days.map((d) => WEEKDAY_SHORT[d - 1]).join(', ');
  if (habit.rhythm === 'weekly') return `${habit.target}× pro Woche`;
  return 'täglich';
}

// Was zeigt die Heute-Liste, wenn sie leer ist? (Etappe D1)
//   "none"        = keine aktive Gewohnheit (Neuinstallation oder alles archiviert)
//   "nothing-due" = es gibt Gewohnheiten, aber heute ist keine fällig
//   null          = mindestens eine Gewohnheit ist heute fällig
function todayEmptyKind(habits, day) {
  if (!habits.some((habit) => !isArchivedNow(habit))) return 'none';
  if (!habits.some((habit) => isDueOn(habit, day))) return 'nothing-due';
  return null;
}

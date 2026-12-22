// today.js
// Regeln für die Heute-Liste (Etappe H), reine Funktionen: In welcher Reihenfolge stehen
// die Gewohnheiten (H1), und was blieb gestern offen (H2)?
// Nur Anzeige: Die Reihenfolge in "Daten" und alle Einträge bleiben, wie sie sind.

// Gruppen von oben nach unten. Innerhalb einer Gruppe gilt die Reihenfolge aus "Daten".
//   counter = Zähler, immer oben, auch nach dem ersten Satz
//   open    = heute noch offen
//   reached = Wochenziel schon erreicht, heute nicht abgehakt
//   done    = heute erledigt
const TODAY_GROUPS = ['counter', 'open', 'reached', 'done'];

function todayGroup(habit, data, day) {
  if (isCounter(habit)) return 'counter';
  if (isDone(data, day, habit.id)) return 'done';
  if (habit.rhythm === 'weekly') {
    const { weekCount, weekTarget } = calculateStreak(habit, data.entries, day);
    if (weekCount >= weekTarget) return 'reached';
  }
  return 'open';
}

// Alle heute fälligen Gewohnheiten in Anzeige-Reihenfolge: [{ habit, group }]
// held = { habitId: Gruppe }: Diese Zeilen bleiben vorerst in ihrer bisherigen Gruppe,
// damit direkt nach dem Antippen nichts unter dem Finger wegrutscht.
function todayOrder(data, day, held = {}) {
  const rows = data.habits
    .filter((habit) => isDueOn(habit, day))
    .map((habit) => ({ habit, group: held[habit.id] || todayGroup(habit, data, day) }));
  return TODAY_GROUPS.flatMap((group) => rows.filter((row) => row.group === group));
}

// Gewohnheiten, die gestern fällig waren und keinen Haken haben.
// Wochenziele fehlen hier (kein einzelner Tag ist Pflicht), archivierte ebenso.
function openYesterday(data, today) {
  const yesterday = addDays(today, -1);
  return data.habits.filter((habit) => habit.rhythm !== 'weekly' && !isArchivedNow(habit)
    && isDueOn(habit, yesterday) && !isDone(data, yesterday, habit.id));
}

// Reicht gestern ein Tipp zum Nachtragen? Bei Zählern (wie viele Sätze?), Mengen (wie viel?) und bei
// Gewohnheiten mit Auswahl (welche Option?) öffnet sich stattdessen der Kalender.
function needsCalendar(habit) {
  return isCounter(habit) || hasMeasures(habit) || Boolean(habit.options && habit.options.length);
}

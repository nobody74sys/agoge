// overall.js
// Gesamtkalender (Etappe E1): alle Gewohnheiten zusammen, Erfüllung pro Tag in Prozent.
//
// Reine Funktionen wie in rank.js: Sie lesen weder Uhr noch Speicher und lassen sich
// mit Testdaten prüfen (tests.html). Es gibt KEINE zweite Streak-Logik: Die
// Tageszustände kommen aus calculateDayStatus, die Kampftage aus calculateBattleDays.
//
// Regeln (Spec Abschnitt 14):
//   - Prozent = erledigte / fällige Gewohnheiten (täglich und feste Wochentage)
//   - Joker-Tage und gerettete Tage sind fällig, zählen aber NICHT als erledigt
//   - Wochenziele zählen nicht in die Tagesprozente, sie stehen je Woche daneben

// Ganze Prozent. 0 und 100 sind für "gar nichts" und "wirklich alles" reserviert:
// 299 von 300 sind 99 %, nicht gerundet 100 %.
// due = 0 → null (nichts fällig, keine Prozentzahl)
function percentOf(done, due) {
  if (due === 0) return null;
  if (done === 0) return 0;
  if (done === due) return 100;
  return Math.min(99, Math.max(1, Math.round((done / due) * 100)));
}

// Farbstufe: 0 = 0 %, 1 = bis 49 %, 2 = 50–79 %, 3 = 80–99 %, 4 = 100 %
function percentLevel(percent) {
  if (percent === 0) return 0;
  if (percent < 50) return 1;
  if (percent < 80) return 2;
  if (percent < 100) return 3;
  return 4;
}

// Alles für den Gesamtkalender.
// Ergebnis: { first, days, weeks }
//   first = frühester Start einer Gewohnheit (oder null, wenn noch keine begonnen hat)
//   days  = { "JJJJ-MM-TT": { done, due, percent, battle } } vom frühesten Start bis heute
//           battle = true: Kampftag (auch mit Joker-Tag oder gerettetem Tag)
//   weeks = { Montag: { reached, total } } – erreichte Wochenziele. Eine Woche mit
//           Archivtagen zählt nur mit, wenn das Ziel trotzdem erreicht wurde (neutral).
function calculateOverall(habits, entries, today) {
  const started = habits.filter((habit) => habit.startDate <= today);
  const days = {};
  const weeks = {};
  if (started.length === 0) return { first: null, days, weeks };
  const first = started.reduce((min, h) => (h.startDate < min ? h.startDate : min), today);

  const statuses = battleStatuses(started, entries, today);
  const battleDays = calculateBattleDays(started, entries, today, statuses).days;
  for (let day = first; day <= today; day = addDays(day, 1)) {
    let done = 0;
    let due = 0;
    for (const { days: statusOf } of statuses) {
      const status = statusOf[day]; // undefined = vor dem Start dieser Gewohnheit
      if (status === undefined || status === 'off' || status === 'paused') continue;
      due += 1;
      if (status === 'done') done += 1;
    }
    days[day] = { done, due, percent: percentOf(done, due), battle: battleDays[day] === 'battle' };
  }

  for (const habit of started.filter((h) => h.rhythm === 'weekly')) {
    const { weeks: weekStats } = calculateDayStatus(habit, entries, today);
    for (const [week, { count, target }] of Object.entries(weekStats)) {
      const reached = count >= target;
      const neutral = range7(week).some((day) => day >= habit.startDate && isArchivedOn(habit, day));
      if (neutral && !reached) continue;
      if (!weeks[week]) weeks[week] = { reached: 0, total: 0 };
      weeks[week].total += 1;
      if (reached) weeks[week].reached += 1;
    }
  }
  return { first, days, weeks };
}

// Die 7 Tage einer Woche ab Montag
function range7(week) {
  return [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(week, i));
}

// Schnitt über einen Zeitraum: alle erledigten / alle fälligen, ohne heute
// (der Tag läuft noch). Nicht der Schnitt der Tagesprozente – ein Tag mit vielen
// fälligen Gewohnheiten zählt also mehr.
// Ergebnis: { done, due, percent } (percent = null, wenn nichts fällig war)
function overallAverage(days, from, to, today) {
  let done = 0;
  let due = 0;
  for (const [day, stats] of Object.entries(days)) {
    if (day < from || day > to || day >= today) continue;
    done += stats.done;
    due += stats.due;
  }
  return { done, due, percent: percentOf(done, due) };
}

// Was war an diesem Tag? Für die Liste unter dem Kalender.
// Fällige Gewohnheiten mit ihrem Zustand; Wochenziele nur, wenn an dem Tag abgehakt.
// Ergebnis: [ { name, status, weekly } ] in der Reihenfolge der Heute-Liste
function overallDayDetails(habits, entries, day, today) {
  const details = [];
  for (const habit of habits) {
    if (habit.startDate > day || day > today) continue;
    const status = calculateDayStatus(habit, entries, today).days[day];
    const weekly = habit.rhythm === 'weekly';
    if (weekly ? status !== 'done' : status === 'off' || status === 'paused') continue;
    details.push({ name: habit.name, status, weekly });
  }
  return details;
}

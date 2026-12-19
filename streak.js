// streak.js
// Berechnet den Streak einer Gewohnheit aus den gespeicherten Rohdaten.
//
// calculateStreak ist eine "reine Funktion": Sie bekommt alles als Eingabe
// (Gewohnheit, Einträge, heutiges Datum) und liest weder Uhr noch Speicher.
// Deshalb lässt sie sich mit erfundenen Testdaten prüfen (siehe tests.html).

// ---------- Datumshilfen ----------
// Alle Daten sind Tagesschlüssel im Format "JJJJ-MM-TT".
// Gerechnet wird in Weltzeit (UTC). Dort gibt es keine Zeitumstellung,
// sodass ein Tag immer genau 24 Stunden hat und nie einer verschluckt wird.

const DAY_MS = 24 * 60 * 60 * 1000;

function keyToUTC(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function utcToKey(ms) {
  const date = new Date(ms);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Tag um n Tage verschieben, z. B. addDays("2026-12-31", 1) → "2027-01-01"
function addDays(key, n) {
  return utcToKey(keyToUTC(key) + n * DAY_MS);
}

// Wochentag: 1 = Montag … 7 = Sonntag (deutsche Zählweise, Woche beginnt Montag)
function weekdayOf(key) {
  const jsDay = new Date(keyToUTC(key)).getUTCDay(); // 0 = Sonntag
  return jsDay === 0 ? 7 : jsDay;
}

// ---------- Fällig, Rhythmus, Archiv ----------

// Liegt dieser Tag in einem Archivzeitraum (Pause)?
// archived: Liste von { from, to }; to = letzter archivierter Tag, null = noch archiviert.
function isArchivedOn(habit, day) {
  return (habit.archived || []).some(
    (period) => period.from <= day && (period.to === null || day <= period.to)
  );
}

// Ist die Gewohnheit an diesem Tag fällig?
//   - erst ab dem Startdatum
//   - nicht an archivierten Tagen (Archivieren wirkt wie eine Pause)
//   - bei "weekdays" nur an den gewählten Wochentagen (days: 1 = Mo … 7 = So)
// Wochenziele ("weekly") dürfen an jedem Tag abgehakt werden.
function isDueOn(habit, day) {
  if (day < habit.startDate) return false;
  if (isArchivedOn(habit, day)) return false;
  if (habit.rhythm === 'weekdays') return habit.days.includes(weekdayOf(day));
  return true;
}

// Gibt es zwischen after (ausschließlich) und until (einschließlich) noch einen fälligen Tag?
function hasDueDayBetween(habit, after, until) {
  for (let day = addDays(after, 1); day <= until; day = addDays(day, 1)) {
    if (isDueOn(habit, day)) return true;
  }
  return false;
}

// ---------- Streak ----------

// War die Gewohnheit an diesem Tag erledigt?
function wasDone(entries, day, habitId) {
  const dayEntries = entries[day];
  return Boolean(dayEntries && dayEntries[habitId] && dayEntries[habitId].done);
}

const MAX_JOKERS = 4;   // höchstens so viele Joker auf dem Konto
const RESCUE_DAYS = 7;  // Länge des Rettungsfensters in Tagen

// Streak einer täglichen Gewohnheit, chronologisch vom Startdatum bis heute.
// Regeln (Spec Abschnitt 6):
//   - Joker: +1 am Starttag und zu Beginn jedes Montags, höchstens 4
//   - erledigter Tag: +1
//   - heute noch offen: bricht nichts
//   - vergangener, nicht erledigter Tag mit Joker und Streak > 0: Joker weg, Tag zählt +1.
//     Läuft gerade eine Rettung, ist sie damit gescheitert (Regel 9).
//   - vergangener, nicht erledigter Tag ohne Joker (oder bei Streak 0): Bruch, Streak auf 0.
//     War der Streak größer als 0, beginnt ein 7-Tage-Rettungsfenster (Regel 6, 11).
//     Ein zweiter Bruch ersetzt eine laufende Rettung (Regel 10).
//   - Rettung gelingt, wenn der letzte fällige Fenstertag erledigt ist:
//     alter Streak + 1 (Bruchtag) + Tage seitdem (Regel 6, 8).
//   - nicht fällige Tage (Ruhetage bei "Wochentage", archivierte Tage) werden
//     übersprungen; Joker gibt es trotzdem jeden Montag (Etappe A2).
//   Gilt für "daily" und "weekdays".
//
// Ergebnis: { streak, jokers, rescueUntil }
//   rescueUntil = letzter Tag einer laufenden Rettung ("JJJJ-MM-TT") oder null.
//   Bei Wochenzielen siehe calculateWeeklyStreak.
function calculateStreak(habit, entries, today) {
  if (habit.rhythm === 'weekly') {
    const { streak, jokers, rescueUntil, weekCount, weekTarget } =
      calculateWeeklyStreak(habit, entries, today);
    return { streak, jokers, rescueUntil, weekCount, weekTarget };
  }
  const { streak, jokers, rescueUntil } = runDailyStreak(habit, entries, today);
  return { streak, jokers, rescueUntil };
}

// Zustand jedes Tages für den Kalender (dieselbe Rechnung wie für die Liste).
// Ergebnis: { days, weeks }
//   days:  { "JJJJ-MM-TT": Zustand } für alle Tage vom Start bis heute.
//          Zustände täglich/Wochentage: "done", "joker", "rescued", "missed",
//            "open" (heute offen), "off" (Ruhetag, nicht fällig), "paused" (archiviert)
//          Zustände Wochenziel: "done", "empty" (nicht abgehakt, bricht nichts allein),
//            "paused" (archiviert)
//   weeks: nur bei Wochenzielen: { Montag: { count, target } }
//          dazu state: "joker" (Joker-Woche) oder "rescued" (gerettet), sonst fehlt state
function calculateDayStatus(habit, entries, today) {
  if (habit.rhythm === 'weekly') {
    const { days, weeks } = calculateWeeklyStreak(habit, entries, today);
    return { days, weeks };
  }
  return { days: runDailyStreak(habit, entries, today).days, weeks: null };
}

// Die eigentliche Rechnung für tägliche Gewohnheiten (nur einmal vorhanden,
// damit Liste und Kalender nie unterschiedlich rechnen).
function runDailyStreak(habit, entries, today) {
  let streak = 0;
  let jokers = 0;
  let rescue = null; // laufende Rettung: { oldStreak, until, breakDay } oder null
  const days = {};

  // Textvergleich klappt, weil das Format JJJJ-MM-TT ist
  for (let day = habit.startDate; day <= today; day = addDays(day, 1)) {
    // 1. Joker-Gutschrift, bevor der Tag bewertet wird
    if (day === habit.startDate || weekdayOf(day) === 1) {
      jokers = Math.min(MAX_JOKERS, jokers + 1);
    }

    // 2. Nicht fällige Tage (Ruhetag beim Rhythmus "Wochentage" oder archiviert)
    //    zählen nicht und brechen nichts. Ein Haken an so einem Tag wird ignoriert.
    //    Endet hier ein Rettungsfenster, ohne dass sie gelungen ist, ist sie gescheitert.
    if (!isDueOn(habit, day)) {
      days[day] = isArchivedOn(habit, day) ? 'paused' : 'off';
      if (rescue && day >= rescue.until) rescue = null;
      continue;
    }

    // 3. Fälligen Tag bewerten
    const done = wasDone(entries, day, habit.id);
    if (done) {
      streak += 1;
      days[day] = 'done';
    } else if (day < today) {
      // Ein Joker schützt nur einen laufenden Streak (Regel 4). Steht der Streak
      // auf 0, gibt es nichts zu schützen: Der Joker bleibt auf dem Konto.
      if (jokers > 0 && streak > 0) {
        jokers -= 1;
        streak += 1;
        rescue = null; // Joker im Fenster: Rettung gescheitert
        days[day] = 'joker';
      } else {
        rescue = streak > 0
          ? { oldStreak: streak, until: addDays(day, RESCUE_DAYS), breakDay: day }
          : null;
        streak = 0;
        days[day] = 'missed';
      }
    } else {
      days[day] = 'open'; // heute, noch nicht abgehakt
    }

    // 4. Rettung gelungen? Sie gelingt am letzten fälligen Tag des Fensters, wenn er
    //    abgehakt ist (alle fälligen Tage davor waren es auch, sonst gäbe es keine
    //    Rettung mehr). Bei täglichen Gewohnheiten ist das der 7. Tag.
    //    Dann zählt der Bruchtag als "gerettet".
    if (rescue && done && day <= rescue.until && !hasDueDayBetween(habit, day, rescue.until)) {
      streak = rescue.oldStreak + 1 + streak;
      days[rescue.breakDay] = 'rescued';
      rescue = null;
    }
  }

  return { streak, jokers, rescueUntil: rescue ? rescue.until : null, days };
}

// ---------- Wochenziele ----------

// Montag der Woche, in der dieser Tag liegt
function weekStartOf(day) {
  return addDays(day, 1 - weekdayOf(day));
}

const WEEKLY_MAX_JOKERS = 3;        // höchstens so viele Joker je Wochenziel
const WEEKLY_JOKER_INTERVAL = 4;    // alle 4 Wochen ein neuer Joker
const WEEKLY_RESCUE_WEEKS = 2;      // so viele Wochen muss das Ziel für die Rettung erreicht werden

// Streak einer Gewohnheit mit Wochenziel (z. B. Kraft 3×), gezählt in Wochen.
// Regeln (Spec Abschnitt 6, W1–W11):
//   - Woche = Montag bis Sonntag, gezählt ab dem Starttag (W1, W5)
//   - Ziel erreicht (auch übererfüllt, z. B. 4/3): +1 (W2, W4)
//   - laufende Woche zählt +1, sobald das Ziel erreicht ist; sonst bricht sie nichts (W3)
//   - Joker: +1 in der Startwoche und dann alle 4 Wochen, höchstens 3 (W6)
//   - abgelaufene Woche, in der genau 1 Haken fehlt, mit Joker und Streak > 0:
//     Joker weg, Woche zählt +1. Läuft gerade eine Rettung, ist sie gescheitert (W7)
//   - sonst verfehlt: Streak auf 0 (W8). War er größer als 0, beginnt die Rettung:
//     zwei Wochen mit erreichtem Ziel ohne Joker → alter Streak + 1 (Bruchwoche)
//     + Wochen seitdem (W9)
//   - Woche mit archivierten Tagen ist neutral: erreicht +1, verfehlt bricht nichts,
//     verbraucht keinen Joker und verlängert eine laufende Rettung um eine Woche (W10)
//
// Ergebnis: { streak, jokers, rescueUntil, weekCount, weekTarget, days, weeks }
//   rescueUntil = letzter Tag (Sonntag) einer laufenden Rettung oder null
//   weekCount = Haken in der laufenden Woche, weekTarget = Wochenziel
//   days, weeks = Zustände für den Kalender (siehe calculateDayStatus)
function calculateWeeklyStreak(habit, entries, today) {
  let streak = 0;
  let jokers = 0;
  let rescue = null; // laufende Rettung: { oldStreak, breakWeek, until, weeksLeft } oder null
  let weekCount = 0;
  const currentWeek = weekStartOf(today);
  const days = {};
  const weeks = {};

  if (habit.startDate <= today) {
    let weekNumber = 0; // 0 = Startwoche
    for (let week = weekStartOf(habit.startDate); week <= currentWeek; week = addDays(week, 7)) {
      // 1. Joker-Gutschrift zu Beginn der Woche
      if (weekNumber % WEEKLY_JOKER_INTERVAL === 0) jokers = Math.min(WEEKLY_MAX_JOKERS, jokers + 1);
      weekNumber += 1;

      // 2. Haken dieser Woche zählen, nur Tage ab Start und bis heute.
      //    Archivierte Tage zählen nicht; eine Woche mit Archivtagen ist "neutral".
      let count = 0;
      let neutral = false;
      for (let i = 0; i < 7; i += 1) {
        const day = addDays(week, i);
        if (day < habit.startDate) continue;
        if (isArchivedOn(habit, day)) {
          neutral = true;
          if (day <= today) days[day] = 'paused';
          continue;
        }
        if (day > today) continue;
        const done = wasDone(entries, day, habit.id);
        if (done) count += 1;
        days[day] = done ? 'done' : 'empty';
      }
      weeks[week] = { count, target: habit.target };

      // 3. Woche bewerten
      if (count >= habit.target) {
        streak += 1;
        if (rescue) {
          rescue.weeksLeft -= 1;
          if (rescue.weeksLeft === 0) { // Rettung gelungen
            streak = rescue.oldStreak + 1 + streak;
            weeks[rescue.breakWeek].state = 'rescued';
            rescue = null;
          }
        }
      } else if (neutral) {
        if (rescue) rescue.until = addDays(rescue.until, 7);
      } else if (week < currentWeek) {
        if (habit.target - count === 1 && jokers > 0 && streak > 0) {
          jokers -= 1;
          streak += 1;
          rescue = null; // Joker im Fenster: Rettung gescheitert
          weeks[week].state = 'joker';
        } else {
          rescue = streak > 0
            ? { oldStreak: streak, breakWeek: week, until: addDays(week, 6 + 7 * WEEKLY_RESCUE_WEEKS),
              weeksLeft: WEEKLY_RESCUE_WEEKS }
            : null;
          streak = 0;
        }
      }
      weekCount = count; // nach der Schleife: Stand der laufenden Woche
    }
  }

  return { streak, jokers, rescueUntil: rescue ? rescue.until : null,
    weekCount, weekTarget: habit.target, days, weeks };
}

// ---------- 12-Monats-Übersicht (Etappe B) ----------

// Die letzten 12 Monate bis einschließlich zum Monat von heute, jeder Tag mit Zustand.
// Die Zustände kommen unverändert aus calculateDayStatus – also aus derselben Rechnung
// wie Streak, Heute-Liste und Monatskalender. Ergänzt werden nur Tage, die diese
// Rechnung nicht kennt:
//   "before" = vor dem Startdatum, "future" = nach heute
// Ergebnis: [ { month: "JJJJ-MM", days: [ { day: "JJJJ-MM-TT", status } ] } ] (ältester Monat zuerst)
function calculateYearOverview(habit, entries, today) {
  const { days: statusOf } = calculateDayStatus(habit, entries, today);
  const [y, m] = today.split('-').map(Number);
  const firstDay = utcToKey(Date.UTC(y, m - 1 - 11, 1));   // 1. Tag vor 11 Monaten
  const lastDay = utcToKey(Date.UTC(y, m, 0));              // letzter Tag des aktuellen Monats

  const months = [];
  for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) {
    const month = day.slice(0, 7);
    if (months.length === 0 || months[months.length - 1].month !== month) {
      months.push({ month, days: [] });
    }
    let status;
    if (day > today) status = 'future';
    else if (day < habit.startDate) status = 'before';
    else status = statusOf[day];
    months[months.length - 1].days.push({ day, status });
  }
  return months;
}

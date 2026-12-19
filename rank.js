// rank.js
// Kampftage, Rang, Abzeichen und Avatar-Wahl (Etappe C).
//
// Alles hier sind "reine Funktionen": Sie bekommen Gewohnheiten, Einträge und den
// heutigen Tag und lesen weder Uhr noch Speicher. Deshalb lassen sie sich mit
// Testdaten prüfen (tests.html).
//
// Es gibt KEINE zweite Streak-Logik: Ob ein Tag erledigt, Joker-Tag, gerettet oder
// verpasst ist, kommt unverändert aus calculateDayStatus (streak.js) – derselben
// Rechnung wie Heute-Liste, Kalender und 12-Monats-Übersicht.
// Gespeichert wird später nur die Avatar-Wahl, nie Rang, Serie oder Abzeichen.

// ---------- Ränge ----------
// min = nötiger Bestwert in Kampftagen. Erklärungstexte kommen in eine eigene Datei.
const RANKS = [
  { id: 'pais',         name: 'Pais',         min: 0 },
  { id: 'paidiskos',    name: 'Paidiskos',    min: 3 },
  { id: 'doryphoros',   name: 'Doryphoros',   min: 7 },
  { id: 'aspidophoros', name: 'Aspidophoros', min: 14 },
  { id: 'hoplit',       name: 'Hoplit',       min: 30 },
  { id: 'enomotarch',   name: 'Enomotarch',   min: 60 },
  { id: 'pentekonter',  name: 'Pentekonter',  min: 100 },
  { id: 'lochagos',     name: 'Lochagos',     min: 180 },
  { id: 'polemarch',    name: 'Polemarch',    min: 365 },
];

const BADGES = [
  { id: 'schild',      name: 'Mit dem Schild' },
  { id: 'kranz',       name: 'Olivenkranz' },
  { id: 'eisen',       name: 'Eisenbarren' },
  { id: 'gymnasion',   name: 'Gymnasion' },
  { id: 'dreihundert', name: 'Die 300' },
];

const IRON_DAYS = 30;         // Eisenbarren: so viele erledigte Tage in Folge
const GYMNASION_WEEKS = 4;    // Gymnasion: so viele Wochen in Folge alle Wochenziele
const DREIHUNDERT_BEST = 300; // Die 300: nötiger Bestwert

// Zustände aus calculateDayStatus, die als "erledigt" gelten
const COVERED = ['done', 'joker', 'rescued'];

// Zählt für Kampftage mit? Nur täglich und feste Wochentage (entschieden 06.12.2026);
// Wochenziele haben kein festes "fällig an diesem Tag".
function countsForBattle(habit) {
  return habit.rhythm !== 'weekly';
}

// Tageszustände aller Gewohnheiten, die für Kampftage zählen und schon begonnen haben.
// Ergebnis: [ { habit, days } ] – days wie bei calculateDayStatus
function battleStatuses(habits, entries, today) {
  return habits
    .filter((habit) => countsForBattle(habit) && habit.startDate <= today)
    .map((habit) => ({ habit, days: calculateDayStatus(habit, entries, today).days }));
}

// ---------- Kampftage ----------

// Bewertet jeden Tag vom frühesten Start bis heute über alle Gewohnheiten:
//   "battle"  = Kampftag: mindestens eine fällig, alle fälligen erledigt
//               (erledigt, Joker-Tag oder gerettet)
//   "broken"  = mindestens eine fällige Gewohnheit verpasst → Serie endet
//   "neutral" = nichts fällig → zählt nicht, bricht nichts
//   "open"    = heute, noch nicht alles erledigt → zählt (noch) nicht, bricht nichts
// Ergebnis: { days, current, best, openToday, dueToday }
//   current   = laufende Kampfserie, best = beste je erreichte Serie
//   openToday = heute noch offene fällige Gewohnheiten, dueToday = heute fällige
function calculateBattleDays(habits, entries, today, statuses = battleStatuses(habits, entries, today)) {
  const days = {};
  let current = 0;
  let best = 0;
  let openToday = 0;
  let dueToday = 0;
  if (statuses.length === 0) return { days, current, best, openToday, dueToday };

  const first = statuses.reduce((min, s) => (s.habit.startDate < min ? s.habit.startDate : min), today);
  for (let day = first; day <= today; day = addDays(day, 1)) {
    let due = 0;
    let open = 0;
    let missed = false;
    for (const { days: statusOf } of statuses) {
      const status = statusOf[day];   // undefined = vor dem Start dieser Gewohnheit
      if (COVERED.includes(status)) due += 1;
      else if (status === 'missed') { due += 1; missed = true; }
      else if (status === 'open') { due += 1; open += 1; }
      // "off" (Ruhetag) und "paused" (archiviert) sind nicht fällig
    }
    if (day === today) { openToday = open; dueToday = due; }

    if (due === 0) {
      days[day] = 'neutral';
    } else if (missed) {
      days[day] = 'broken';
      current = 0;
    } else if (open > 0) {
      days[day] = 'open'; // kann nur heute sein
    } else {
      days[day] = 'battle';
      current += 1;
      best = Math.max(best, current);
    }
  }
  return { days, current, best, openToday, dueToday };
}

// ---------- Rang ----------

// Index des Rangs für einen Bestwert (0 = Pais)
function rankIndexFor(best) {
  let index = 0;
  RANKS.forEach((rank, i) => { if (best >= rank.min) index = i; });
  return index;
}

// Rang, nächster Rang und wie viele Kampftage noch fehlen.
// Der Rang hängt am Bestwert. Den nächsten Rang erreicht man aber nur mit einer
// Serie dieser Länge, also zählt die LAUFENDE Serie: Bestwert 35, aktuell 2 →
// bis Enomotarch (60) fehlen noch 58.
// Ergebnis: { rank, next, remaining } (next/remaining = null beim höchsten Rang)
function rankProgress(best, current) {
  const index = rankIndexFor(best);
  const next = RANKS[index + 1] || null;
  return { rank: RANKS[index], next, remaining: next ? next.min - current : null };
}

// Alle Ränge mit "freigeschaltet ja/nein" (für die Ansicht "Ränge")
function ranksWithStatus(best) {
  return RANKS.map((rank) => ({ ...rank, unlocked: best >= rank.min }));
}

// Hinweis bei einem noch nicht erreichten Rang, z. B. "ab 30 Kampftagen"
function unlockHint(rank) {
  return `ab ${rank.min} Kampftag${rank.min === 1 ? '' : 'en'}`;
}

// ---------- Abzeichen ----------

// "Mit dem Schild": irgendwo eine gelungene Streak-Rettung
// (ein geretteter Tag oder, seit Etappe E2, eine gerettete Woche bei einem Wochenziel)
function hasRescue(statuses, habits, entries, today) {
  return statuses.some(({ days }) => Object.values(days).includes('rescued'))
    || habits.some((habit) => habit.rhythm === 'weekly'
      && Object.values(calculateDayStatus(habit, entries, today).weeks).some((week) => week.state === 'rescued'));
}

// "Olivenkranz": eine abgeschlossene Woche Mo–So (Sonntag liegt vor heute), in der
// jeder fällige Tag jeder Gewohnheit "erledigt" ist – ohne Joker-Tag, ohne geretteten
// Tag – und mindestens ein Tag fällig war. Wochenziele zählen nicht mit
// (entschieden 06.12.2026), Ruhetage und archivierte Tage sind neutral.
function hasPerfectWeek(statuses, today) {
  if (statuses.length === 0) return false;
  const first = statuses.reduce((min, s) => (s.habit.startDate < min ? s.habit.startDate : min), today);
  for (let week = weekStartOf(first); addDays(week, 6) < today; week = addDays(week, 7)) {
    let due = 0;
    let perfect = true;
    for (let i = 0; i < 7 && perfect; i += 1) {
      const day = addDays(week, i);
      for (const { days } of statuses) {
        const status = days[day];
        if (status === undefined || status === 'off' || status === 'paused') continue;
        due += 1;
        if (status !== 'done') { perfect = false; break; }
      }
    }
    if (perfect && due > 0) return true;
  }
  return false;
}

// "Eisenbarren": eine Gewohnheit an 30 fälligen Tagen in Folge erledigt,
// ohne Joker-Tag und ohne geretteten Tag. Ruhetage und archivierte Tage
// unterbrechen nicht, zählen aber auch nicht mit.
function hasIronRun(statuses) {
  return statuses.some(({ days }) => {
    let run = 0;
    for (const day of Object.keys(days).sort()) {
      const status = days[day];
      if (status === 'off' || status === 'paused') continue;
      run = status === 'done' ? run + 1 : 0;
      if (run >= IRON_DAYS) return true;
    }
    return false;
  });
}

// "Gymnasion": 4 Wochen in Folge alle Wochenziele (Kraft und Ausdauer) erreicht.
//   - Eine Woche zählt, wenn jede schon begonnene Gewohnheit mit Wochenziel ihr Ziel erreicht.
//   - Die laufende Woche zählt, sobald alle Ziele erreicht sind; sonst bricht sie nichts.
//   - Eine Woche mit Archivtagen ist neutral: zählt nicht, bricht nicht (entschieden 06.12.2026).
//   - Eine abgelaufene Woche mit verfehltem Ziel beginnt die Zählung von vorn.
function hasGymnasionRun(habits, entries, today) {
  const weeklyHabits = habits.filter((habit) => habit.rhythm === 'weekly' && habit.startDate <= today);
  if (weeklyHabits.length === 0) return false;
  const weeksOf = weeklyHabits.map((habit) => calculateDayStatus(habit, entries, today).weeks);
  const first = weeklyHabits.reduce((min, h) => (h.startDate < min ? h.startDate : min), today);
  const currentWeek = weekStartOf(today);

  let run = 0;
  for (let week = weekStartOf(first); week <= currentWeek; week = addDays(week, 7)) {
    let active = 0;
    let reached = true;
    let neutral = false;
    weeklyHabits.forEach((habit, i) => {
      const stats = weeksOf[i][week];
      if (!stats) return; // Gewohnheit hat in dieser Woche noch nicht begonnen
      active += 1;
      for (let d = 0; d < 7; d += 1) {
        const day = addDays(week, d);
        if (day >= habit.startDate && isArchivedOn(habit, day)) neutral = true;
      }
      if (stats.count < stats.target) reached = false;
    });
    if (active === 0 || neutral) continue;
    if (reached) {
      run += 1;
      if (run >= GYMNASION_WEEKS) return true;
    } else if (week < currentWeek) {
      run = 0;
    }
  }
  return false;
}

// Alle Abzeichen. best = Bestwert in Kampftagen (aus calculateBattleDays).
// Ergebnis: { schild, kranz, eisen, gymnasion, dreihundert } jeweils true/false
function calculateBadges(habits, entries, today, best, statuses = battleStatuses(habits, entries, today)) {
  return {
    schild: hasRescue(statuses, habits, entries, today),
    kranz: hasPerfectWeek(statuses, today),
    eisen: hasIronRun(statuses),
    gymnasion: hasGymnasionRun(habits, entries, today),
    dreihundert: best >= DREIHUNDERT_BEST,
  };
}

// Alles auf einmal (rechnet die Tageszustände nur einmal):
// { battle, progress, badges }
function calculateProgress(habits, entries, today) {
  const statuses = battleStatuses(habits, entries, today);
  const battle = calculateBattleDays(habits, entries, today, statuses);
  return {
    battle,
    progress: rankProgress(battle.best, battle.current),
    badges: calculateBadges(habits, entries, today, battle.best, statuses),
  };
}

// ---------- Avatar-Wahl ----------
// Gespeichert wird nur diese Wahl. outfit = Rang-Kennung der gewählten Ausstattung
// oder null = "immer der höchste erreichte Rang".

const FIGURES = [1, 2, 3]; // alte Grundfigur (bis Etappe E), nicht mehr wählbar, siehe FIGURE_LOOKS
const CLOAKS = ['rot', 'purpur', 'ocker'];
const SHIELD_SIGNS = ['lambda', 'keule', 'rosette'];
const HELMETS = ['standard', 'dreihundert'];

// Aussehen (Etappe F), alles ab dem ersten Rang wählbar. Farben dazu in avatar.js.
const LOOK_VALUES = {
  body: ['mann', 'frau'],
  skin: ['hell', 'warm', 'oliv', 'braun', 'dunkel'],
  hair: ['kurz', 'locken', 'lang', 'zopf', 'hochgesteckt', 'glatze'],
  hairColor: ['schwarz', 'dunkelbraun', 'braun', 'blond', 'rot', 'grau'],
  beard: ['keiner', 'stoppeln', 'kurz', 'voll'], // nur bei "mann" zu sehen
  garment: ['leinen', 'weiss', 'blau', 'oliv'],
};

// So sehen die alten Grundfiguren im neuen Stil aus. Gilt für jedes Feld, das in
// gespeicherten Daten oder älteren Backups noch fehlt.
const FIGURE_LOOKS = {
  1: { body: 'mann', skin: 'warm', hair: 'kurz', hairColor: 'dunkelbraun', beard: 'kurz', garment: 'leinen' },
  2: { body: 'mann', skin: 'warm', hair: 'lang', hairColor: 'schwarz', beard: 'voll', garment: 'leinen' },
  3: { body: 'mann', skin: 'warm', hair: 'locken', hairColor: 'braun', beard: 'keiner', garment: 'leinen' },
};

const DEFAULT_AVATAR = {
  figure: 1, cloak: 'rot', outfit: null, shieldSign: 'lambda', helmet: 'standard', helmetOn: true, ...FIGURE_LOOKS[1],
};

// Macht aus beliebigen (z. B. importierten) Angaben eine gültige Wahl.
// Unbekannte oder fehlende Werte werden durch den Standard ersetzt.
function cleanAvatar(raw) {
  const source = (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) ? raw : {};
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  const figure = pick(source.figure, FIGURES, DEFAULT_AVATAR.figure);
  const look = {};
  for (const [key, allowed] of Object.entries(LOOK_VALUES)) look[key] = pick(source[key], allowed, FIGURE_LOOKS[figure][key]);
  return {
    figure,
    cloak: pick(source.cloak, CLOAKS, DEFAULT_AVATAR.cloak),
    outfit: pick(source.outfit, RANKS.map((rank) => rank.id), null),
    shieldSign: pick(source.shieldSign, SHIELD_SIGNS, DEFAULT_AVATAR.shieldSign),
    helmet: pick(source.helmet, HELMETS, DEFAULT_AVATAR.helmet),
    helmetOn: pick(source.helmetOn, [true, false], DEFAULT_AVATAR.helmetOn),
    ...look,
  };
}

// Was tatsächlich gezeigt wird. Ist die gewählte Ausstattung (noch) nicht
// freigeschaltet, z. B. nach einer Korrektur, gilt der höchste erlaubte Rang.
// Die gespeicherte Wahl bleibt dabei unverändert. Der Sonderhelm braucht "Die 300".
// Ergebnis: die bereinigte Wahl, dabei outfit = gezeigte Rang-Kennung, dazu rankIndex
function resolveAvatar(choice, best, badges = {}) {
  const clean = cleanAvatar(choice);
  const maxIndex = rankIndexFor(best);
  const chosenIndex = RANKS.findIndex((rank) => rank.id === clean.outfit);
  const rankIndex = chosenIndex === -1 ? maxIndex : Math.min(chosenIndex, maxIndex);
  return {
    ...clean,
    outfit: RANKS[rankIndex].id,
    rankIndex,
    helmet: clean.helmet === 'dreihundert' && badges.dreihundert ? 'dreihundert' : 'standard',
  };
}

// ---------- Startseite (Etappe C4) ----------

// Hinweis unter dem Datum, solange heute noch fällige Gewohnheiten offen sind.
// Wochenziele zählen nicht (sie sind für Kampftage nie "fällig").
// battle = Ergebnis von calculateBattleDays
function openHintText(battle) {
  if (battle.dueToday === 0 || battle.openToday === 0) return '';
  return `Noch ${battle.openToday} offen für den Kampftag`;
}

// Soll nach einem Antippen das Vollbild „Kampftag erfüllt“ erscheinen?
// Ja, wenn heute durch dieses Antippen zum Kampftag wurde und es heute noch nicht
// gezeigt wurde (celebratedDay aus dem Anzeige-Zustand, überlebt auch Neuladen).
function shouldCelebrate(before, after, today, celebratedDay) {
  return after.days[today] === 'battle' && before.days[today] !== 'battle' && celebratedDay !== today;
}

// Neuer Rang erreicht? seenRank = zuletzt gemeldeter Rang (Anzeige-Zustand).
//   - noch nie etwas gemeldet (erster Start mit Etappe C): still merken, nichts melden
//   - höherer Rang als gemeldet: melden
//   - gleicher oder niedrigerer Rang (z. B. nach Korrektur oder Import): still merken
// Ergebnis: { announce: Rang oder null, seenRank: neue Rang-Kennung }
function rankAnnouncement(seenRank, rankId) {
  const index = RANKS.findIndex((rank) => rank.id === rankId);
  const seenIndex = RANKS.findIndex((rank) => rank.id === seenRank);
  const announce = seenIndex !== -1 && index > seenIndex ? RANKS[index] : null;
  return { announce, seenRank: rankId };
}

// ---------- Profil: Skin-Auswahl (Etappe C5) ----------
// Welche Knöpfe gibt es, welche sind wählbar (enabled) und welcher ist gerade aktiv?
//   - Ausstattung: "automatisch" (immer höchster Rang) oder jeder erreichte Rang
//   - Schildzeichen: erst mit Schild (ab Aspidophoros) wählbar
//   - Helm auf/ab: erst mit Helm (ab Hoplit) · Sonderhelm: erst mit „Die 300“
//   - Aussehen (LOOK_VALUES): immer wählbar; der Bart fehlt bei der Frau (leere Liste)
// "aktiv" zeigt, was tatsächlich zu sehen ist (nach dem Rückfall aus resolveAvatar).
// lockedHint = Text für nicht wählbare Knöpfe, sonst null.
// Ergebnis: { body, skin, hair, …, cloak, outfit, shieldSign, helmetOn, helmet } – je eine Liste
//   [ { value, enabled, active, lockedHint } ]
function skinOptions(choice, best, badges = {}) {
  const clean = cleanAvatar(choice);
  const shown = resolveAvatar(clean, best, badges);
  const maxIndex = rankIndexFor(best);
  const shieldIndex = RANKS.findIndex((rank) => rank.id === 'aspidophoros');
  const helmetIndex = RANKS.findIndex((rank) => rank.id === 'hoplit');
  const option = (value, enabled, active, lockedHint = null) =>
    ({ value, enabled, active, lockedHint: enabled ? null : lockedHint });
  const look = {};
  for (const [key, values] of Object.entries(LOOK_VALUES)) {
    look[key] = key === 'beard' && clean.body === 'frau' ? [] : values.map((v) => option(v, true, clean[key] === v));
  }
  return {
    ...look,
    cloak: CLOAKS.map((v) => option(v, true, clean.cloak === v)),
    outfit: [
      option(null, true, clean.outfit === null),
      ...RANKS.map((rank, i) => option(rank.id, i <= maxIndex,
        clean.outfit !== null && shown.outfit === rank.id, unlockHint(rank))),
    ],
    shieldSign: SHIELD_SIGNS.map((v) => option(v, maxIndex >= shieldIndex, clean.shieldSign === v,
      `ab ${RANKS[shieldIndex].name}`)),
    helmetOn: [true, false].map((v) => option(v, maxIndex >= helmetIndex, clean.helmetOn === v,
      `ab ${RANKS[helmetIndex].name}`)),
    helmet: HELMETS.map((v) => option(v, v === 'standard' || Boolean(badges.dreihundert),
      shown.helmet === v, 'ab „Die 300“')),
  };
}

// Fortschritt zum nächsten Rang als Anteil 0 … 1 (für den Balken im Profil)
function progressShare(progress, current) {
  if (!progress.next) return 1;
  return Math.max(0, Math.min(1, current / progress.next.min));
}

// tests.js
// Prüft calculateStreak und die Datumshilfen mit erfundenen Testdaten.
// Ergebnis wird auf tests.html als grüne/rote Liste angezeigt.
// Die T-Fälle entsprechen Abschnitt 7 der Spec.

// Testgewohnheit: Duolingo, Start Mo 07.12.2026
const DUO = { id: 'duolingo', name: 'Duolingo', rhythm: 'daily', startDate: '2026-12-07' };

// Baut Einträge aus einer Liste erledigter Tage, z. B. done(['2026-12-07', '2026-12-08'])
function done(days, habitId = 'duolingo') {
  const entries = {};
  for (const day of days) entries[day] = { [habitId]: { done: true } };
  return entries;
}

// Alle Tage von bis (jeweils einschließlich), z. B. range('2026-12-14', '2026-12-20')
function range(from, to) {
  const days = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

// Kurzschreibweise für das erwartete Ergebnis
function result(streak, jokers, rescueUntil = null) {
  return { streak, jokers, rescueUntil };
}

// Anzeige-Zustand der Heute-Liste (Etappe H), wenn nichts gespeichert ist
const NO_TODAY_UI = { yesterdayHiddenOn: null, doneCollapsed: false };

const MO_FR = range('2026-12-07', '2026-12-11');

// Ausgangslage T2: Mo, Di erledigt, Mi verpasst, Do–So erledigt
const T2_DAYS = ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];
// Ausgangslage T3: wie T2, zusätzlich Fr 11. verpasst
const T3_DAYS = ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12', '2026-12-13'];
// Ausgangslage T4d: wie T3, aber So 13. verpasst
const T4D_DAYS = ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12'];
// Ausgangslage T4e: wie T3, aber Sa 12. verpasst
const T4E_DAYS = ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-13'];

// T5: Start Mo 02.11., jeden Tag bis So 13.12. erledigt
const T5_HABIT = { ...DUO, startDate: '2026-11-02' };
const T5_DAYS = range('2026-11-02', '2026-12-13');

// Wochenziele (Start Mo 07.12., bei T14 Sa 05.12.)
const KRAFT = { id: 'kraft', name: 'Krafttraining', rhythm: 'weekly', target: 3, startDate: '2026-12-07' };
const AUSDAUER = { id: 'ausdauer', name: 'Ausdauer', rhythm: 'weekly', target: 2, startDate: '2026-12-07' };
const AUSDAUER_AB_SA = { ...AUSDAUER, startDate: '2026-12-05' };
const T6_KRAFT = ['2026-12-07', '2026-12-10', '2026-12-12'];
const T11_KRAFT = ['2026-12-07', '2026-12-08', '2026-12-09',
                   '2026-12-14', '2026-12-15', '2026-12-16',
                   '2026-12-21', '2026-12-22'];

// Erwartetes Ergebnis bei Wochenzielen
// Seit Etappe E2 gibt es auch hier Joker (1 zum Start) und Rettung.
function weekly(streak, weekCount, weekTarget, jokers = 1, rescueUntil = null) {
  return { streak, jokers, rescueUntil, weekCount, weekTarget };
}

// Etappe 5: Antippen im Kalender nachspielen. Startet mit den erledigten Tagen
// baseDays und tippt dann nacheinander die Tage in taps an – genau dieselbe
// Speicheraktion (toggleDone) wie im Kalender.
function afterTaps(baseDays, taps, habitId = 'duolingo') {
  const testData = { version: 1, userId: 'test', entries: done(baseDays, habitId) };
  for (const day of taps) toggleDone(testData, day, habitId);
  return testData.entries;
}

// Nur ausgewählte Tage aus der Zustandsliste, damit der Vergleich übersichtlich bleibt
function pick(days, keys) {
  const picked = {};
  for (const key of keys) picked[key] = days[key];
  return picked;
}

const T5_TODAY = '2026-12-13';

// ---------- Backup (Etappe A1) ----------

// Mehrere Eintragslisten zu einer zusammenführen (gleicher Tag → beide Gewohnheiten)
function mergeEntries(...lists) {
  const merged = {};
  for (const list of lists) {
    for (const [day, dayEntries] of Object.entries(list)) {
      merged[day] = { ...merged[day], ...dayEntries };
    }
  }
  return merged;
}

// Testdaten: Duolingo wie T3 (mit Joker-Tag und laufender Rettung), Kraft wie T6,
// Ausdauer am Mi 09.12. mit „Laufen“
const BACKUP_HABITS = [DUO, KRAFT, AUSDAUER];
const BACKUP_DATA = {
  version: 6,
  userId: 'owner',
  habits: BACKUP_HABITS.map(copyHabit),
  entries: mergeEntries(
    done(T3_DAYS),
    done(T6_KRAFT, 'kraft'),
    { '2026-12-09': { ausdauer: { done: true, option: 'Laufen' } } },
  ),
  notes: {},
  avatar: { ...DEFAULT_AVATAR },
};
const BACKUP_TODAY = '2026-12-13';
const BACKUP_NOW = new Date(2026, 11, 13, 20, 15, 0); // So 13.12.2026, 20:15 Uhr
const BACKUP_TEXT = buildExportText(BACKUP_DATA, BACKUP_NOW);

// Alles, was die App aus den Daten anzeigt: Streak, Joker, Rettung, Kalendertage
function fingerprint(data, today = BACKUP_TODAY) {
  return data.habits.map((habit) => ({
    id: habit.id,
    result: calculateStreak(habit, data.entries, today),
    status: calculateDayStatus(habit, data.entries, today),
  }));
}

// Ersatz für localStorage, damit die Tests die echten Daten im Browser nicht anfassen.
// failOn: bei diesem Schlüssel schlägt das Speichern fehl (z. B. Speicher voll)
function fakeStore(initial = {}, failOn = null) {
  const items = { ...initial };
  return {
    items,
    getItem: (key) => (key in items ? items[key] : null),
    setItem: (key, value) => {
      if (key === failOn) throw new Error('Speicher voll');
      items[key] = String(value);
    },
  };
}

// Import in eine leere App nachspielen: prüfen, speichern, wieder laden
function importIntoEmptyApp(text) {
  const store = fakeStore();
  const parsed = parseImport(text);
  replaceAllData(parsed.data, store);
  return { store, loaded: JSON.parse(store.items[STORAGE_KEY]) };
}


// ---------- Gewohnheiten verwalten und Migration (Etappe A2) ----------

// Daten im Format Version 1, wie sie vor A2 im Speicher standen
const V1_DATA = { version: 1, userId: 'owner', entries: BACKUP_DATA.entries };
const V1_STORE_TEXT = JSON.stringify(V1_DATA);

// App-Start mit Altdaten nachspielen: Ersatzspeicher mit Schlüssel v1, dann loadData
function startWithV1() {
  const store = fakeStore({ [LEGACY_KEY]: V1_STORE_TEXT });
  const loaded = loadData(store);
  return { store, loaded };
}

// So hat die App vor A2 gerechnet: feste Liste aus habits.js plus Einträge
const BEFORE_A2 = { habits: DEFAULT_HABITS, entries: V1_DATA.entries };

// Kleine Testdaten mit eigenen Gewohnheiten
function dataOf(habits, entries, notes = {}) {
  return { version: 6, userId: 'owner', habits: habits.map(copyHabit), entries, notes, avatar: { ...DEFAULT_AVATAR } };
}

const MED_NOW = new Date(2026, 11, 13, 9, 0, 0);
const ids = (data) => data.habits.map((habit) => habit.id);
const withArchive = (habit, archived) => ({ ...habit, archived });

// Wochentage Mo, Mi, Fr ab Mo 07.12.
const MWF = { id: 'sport', name: 'Sport', rhythm: 'weekdays', days: [1, 3, 5], startDate: '2026-12-07' };

const OLD_STORE_TEXT = JSON.stringify({ version: 6, userId: 'owner', habits: [copyHabit(DUO)], entries: done(MO_FR), notes: {},
  avatar: { ...DEFAULT_AVATAR } });
// Speicherinhalt im Format 3 (Stand nach Etappe B), mit Notiz
const V3_STORE_TEXT = JSON.stringify({ version: 3, userId: 'owner', habits: [copyHabit(DUO)], entries: done(MO_FR),
  notes: { '2026-12-08': { duolingo: 'gut gelaufen' } } });
// Speicherinhalt im Format 2 (Stand nach Etappe A2)
const V2_STORE_TEXT = JSON.stringify({ version: 2, userId: 'owner', habits: [copyHabit(DUO)], entries: done(MO_FR) });

// Kaputte oder fremde Dateien (A-T2): [Beschreibung, Dateiinhalt]
const backupWith = (changes) => JSON.stringify({ ...JSON.parse(BACKUP_TEXT), ...changes });
const dataWith = (entries) => backupWith({ data: { ...BACKUP_DATA, entries } });
const habitsWith = (habits) => backupWith({ data: { ...BACKUP_DATA, habits } });
const BAD_FILES = [
  ['leere Datei', ''],
  ['nur Leerzeichen', '   \n'],
  ['kein JSON (Text)', 'Hallo, ich bin ein Einkaufszettel'],
  ['abgeschnittenes JSON', BACKUP_TEXT.slice(0, 200)],
  ['JSON-Liste statt Backup', '[1, 2, 3]'],
  ['fremde App', backupWith({ app: 'habitify' })],
  ['ohne App-Kennung', JSON.stringify({ formatVersion: 1, data: BACKUP_DATA })],
  ['ohne Formatversion', backupWith({ formatVersion: undefined })],
  ['Formatversion als Text', backupWith({ formatVersion: '1' })],
  ['Formatversion 0', backupWith({ formatVersion: 0 })],
  ['Formatversion 99 (zu neu)', backupWith({ formatVersion: 99 })],
  ['ohne Datenteil', backupWith({ data: undefined })],
  ['Datenteil mit falscher Version', backupWith({ data: { ...BACKUP_DATA, version: 8 } })],
  ['Einträge als Liste', backupWith({ data: { ...BACKUP_DATA, entries: [] } })],
  ['ungültiges Datum 2026-13-45', dataWith({ '2026-13-45': { duolingo: { done: true } } })],
  ['Datum 30.02.', dataWith({ '2026-02-30': { duolingo: { done: true } } })],
  ['Datum in falschem Format', dataWith({ '07.12.2026': { duolingo: { done: true } } })],
  ['Tag ist kein Objekt', dataWith({ '2026-12-07': true })],
  ['done ist Text', dataWith({ '2026-12-07': { duolingo: { done: 'ja' } } })],
  ['Eintrag ohne done', dataWith({ '2026-12-07': { duolingo: {} } })],
  ['Option ist eine Zahl', dataWith({ '2026-12-09': { ausdauer: { done: true, option: 5 } } })],
  ['leere Gewohnheits-Kennung', dataWith({ '2026-12-07': { '': { done: true } } })],
  ['Format 6 ohne Gewohnheitsliste', backupWith({ data: { version: 6, userId: 'owner', entries: {}, notes: {} } })],
  ['Format 6 mit Datenteil Version 3', backupWith({ data: { ...BACKUP_DATA, version: 3 } })],
  ['Format 6 mit Datenteil Version 1', backupWith({ data: { version: 1, userId: 'owner', entries: {} } })],
  ['Format 6 ohne Notizen', backupWith({ data: { ...BACKUP_DATA, notes: undefined } })],
  ['Format 6 mit Notizen als Liste', backupWith({ data: { ...BACKUP_DATA, notes: [] } })],
  ['Gewohnheit ohne Kennung', habitsWith([{ ...DUO, id: '' }])],
  ['Gewohnheit doppelt', habitsWith([DUO, DUO])],
  ['Name leer', habitsWith([{ ...DUO, name: '  ' }])],
  ['Name 41 Zeichen', habitsWith([{ ...DUO, name: 'x'.repeat(41) }])],
  ['unbekannter Rhythmus', habitsWith([{ ...DUO, rhythm: 'monthly' }])],
  ['Wochentage leer', habitsWith([{ ...DUO, rhythm: 'weekdays', days: [] }])],
  ['Wochentag 8', habitsWith([{ ...DUO, rhythm: 'weekdays', days: [1, 8] }])],
  ['Wochenziel 0', habitsWith([{ ...KRAFT, target: 0 }])],
  ['Startdatum ungültig', habitsWith([{ ...DUO, startDate: '2026-02-30' }])],
  ['Archivzeitraum rückwärts', habitsWith([{ ...DUO, archived: [{ from: '2026-12-10', to: '2026-12-08' }] }])],
  ['zwei offene Archivzeiträume', habitsWith([{ ...DUO,
    archived: [{ from: '2026-12-08', to: null }, { from: '2026-12-10', to: null }] }])],
];

// Backup im Format 1 (aus Etappe A1): dieselben Einträge, ohne Gewohnheitsliste
const V1_BACKUP_TEXT = JSON.stringify({
  app: 'agoge', formatVersion: 1, exportedAt: '2026-12-06T13:33:46',
  data: { version: 1, userId: 'owner', entries: BACKUP_DATA.entries },
});


// ---------- Notizen (Etappe B) ----------

// Backup-Testdaten wie oben, dazu drei Notizen (eine mit Umlauten und Emoji)
const NOTES = {
  '2026-12-09': { duolingo: 'Joker-Tag, keine Zeit', ausdauer: 'nur 10 Minuten, Knie zwickt 🦵' },
  '2026-12-11': { duolingo: 'Übermüdet – morgen früher ins Bett' },
};
const NOTES_DATA = dataOf(BACKUP_HABITS, BACKUP_DATA.entries, NOTES);
const NOTES_TEXT = buildExportText(NOTES_DATA, BACKUP_NOW);

// Backup im Format 2 (aus Etappe A2): mit Gewohnheitsliste, ohne Notizen
const V2_BACKUP_TEXT = JSON.stringify({
  app: 'agoge', formatVersion: 2, exportedAt: '2026-12-06T14:30:00',
  data: { version: 2, userId: 'owner', habits: BACKUP_DATA.habits, entries: BACKUP_DATA.entries },
});

// Kaputte Notizen (B-T9)
const notesWith = (notes) => backupWith({ data: { ...BACKUP_DATA, notes } });
const BAD_NOTE_FILES = [
  ['Notiz ist eine Zahl', notesWith({ '2026-12-09': { duolingo: 5 } })],
  ['Notiz mit 201 Zeichen', notesWith({ '2026-12-09': { duolingo: 'x'.repeat(201) } })],
  ['Notiz mit ungültigem Datum', notesWith({ '2026-02-30': { duolingo: 'Hallo' } })],
  ['Notizen eines Tages als Text', notesWith({ '2026-12-09': 'Hallo' })],
  ['Notiz ohne Gewohnheits-Kennung', notesWith({ '2026-12-09': { '': 'Hallo' } })],
];

// Eine Notiz setzen und das Datenobjekt zurückgeben
function withNote(data, day, habitId, text) {
  setNote(data, day, habitId, text);
  return data;
}

// ---------- 12-Monats-Übersicht (Etappe B) ----------

// Zustand eines Tages in der Übersicht
function overviewStatus(habit, entries, today, day) {
  for (const { days } of calculateYearOverview(habit, entries, today)) {
    const found = days.find((d) => d.day === day);
    if (found) return found.status;
  }
  return undefined;
}

// B-T11: Weicht irgendein Kästchen von calculateDayStatus ab? Ergebnis: Liste der Abweichungen
function overviewMismatches(habit, entries, today) {
  const { days: expected } = calculateDayStatus(habit, entries, today);
  const wrong = [];
  for (const { days } of calculateYearOverview(habit, entries, today)) {
    for (const { day, status } of days) {
      const should = day > today ? 'future' : day < habit.startDate ? 'before' : expected[day];
      if (status !== should || status === undefined) wrong.push(`${habit.id} ${day}: ${status}`);
    }
  }
  return wrong;
}

const OVERVIEW_SETS = [
  [DUO, done(T2_DAYS), '2026-12-13'],
  [DUO, done(T3_DAYS), '2026-12-13'],
  [DUO, done([...T3_DAYS, ...range('2026-12-14', '2026-12-18')]), '2026-12-18'],
  [DUO, done(T4D_DAYS), '2026-12-14'],
  [T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11', '2026-11-12']), T5_TODAY],
  [T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']), T5_TODAY],
  [MWF, done(['2026-12-07', '2026-12-14', '2026-12-16', '2026-12-18'], 'sport'), '2026-12-18'],
  [withArchive(DUO, [{ from: '2026-12-12', to: '2026-12-15' }]), done(MO_FR), '2026-12-16'],
  [KRAFT, done(T11_KRAFT, 'kraft'), '2026-12-28'],
  [withArchive(KRAFT, [{ from: '2026-12-16', to: '2026-12-20' }]), done(['2026-12-14'], 'kraft'), '2026-12-27'],
  [{ ...DUO, startDate: '2025-10-15' }, done(range('2025-10-15', '2026-12-01')), '2027-01-10'],
];

// Jeder Testfall: Name, tatsächliches Ergebnis, erwartetes Ergebnis
const cases = [
  // --- Spec-Testfälle T1–T5 ---
  ['T1: Mo–Fr erledigt, heute Sa offen → Streak 5, Joker 1',
    calculateStreak(DUO, done(MO_FR), '2026-12-12'), result(5, 1)],

  ['T2: Mi verpasst (Joker), So abends → Streak 7, Joker 0',
    calculateStreak(DUO, done(T2_DAYS), '2026-12-13'), result(7, 0)],
  ['T2: am Mo 14. morgens → Streak 7, Joker 1',
    calculateStreak(DUO, done(T2_DAYS), '2026-12-14'), result(7, 1)],

  ['T3: zusätzlich Fr verpasst, So abends → Streak 2, Joker 0, Rettung bis 18.12.',
    calculateStreak(DUO, done(T3_DAYS), '2026-12-13'), result(2, 0, '2026-12-18')],

  ['T4a: Do 17. abends → Streak 6, Rettung läuft bis 18.12.',
    calculateStreak(DUO, done([...T3_DAYS, ...range('2026-12-14', '2026-12-17')]), '2026-12-17'),
    result(6, 1, '2026-12-18')],
  ['T4a: Fr 18. morgens, noch offen → Rettung läuft noch (Regel 8)',
    calculateStreak(DUO, done([...T3_DAYS, ...range('2026-12-14', '2026-12-17')]), '2026-12-18'),
    result(6, 1, '2026-12-18')],
  ['T4a: Fr 18. abends → Rettung gelingt, Streak 12',
    calculateStreak(DUO, done([...T3_DAYS, ...range('2026-12-14', '2026-12-18')]), '2026-12-18'),
    result(12, 1)],
  ['T4a: So 20. abends → Streak 14, Joker 1',
    calculateStreak(DUO, done([...T3_DAYS, ...range('2026-12-14', '2026-12-20')]), '2026-12-20'),
    result(14, 1)],

  ['T4b: Mi 16. verpasst (Joker im Fenster) → Rettung scheitert, Streak 9, Joker 0',
    calculateStreak(DUO, done([...T3_DAYS, '2026-12-14', '2026-12-15', ...range('2026-12-17', '2026-12-20')]), '2026-12-20'),
    result(9, 0)],

  ['T4c: Sa 19. verpasst (nach dem Fenster) → Streak 14, Joker 0',
    calculateStreak(DUO, done([...T3_DAYS, ...range('2026-12-14', '2026-12-18'), '2026-12-20']), '2026-12-20'),
    result(14, 0)],

  ['T4d: So 13. verpasst, Mo 14. morgens → Streak 0, Joker 1, neue Rettung bis 20.12. (Regel 10)',
    calculateStreak(DUO, done(T4D_DAYS), '2026-12-14'), result(0, 1, '2026-12-20')],
  ['T4d: So 20. abends → Rettung gelingt, 1 + 1 + 7 = 9, Joker 1',
    calculateStreak(DUO, done([...T4D_DAYS, ...range('2026-12-14', '2026-12-20')]), '2026-12-20'),
    result(9, 1)],

  ['T4e: Sa 12. verpasst, So 13. abends → keine Rettung (Regel 11)',
    calculateStreak(DUO, done(T4E_DAYS), '2026-12-13'), result(1, 0)],
  ['T4e: So 20. abends → Streak 8, Joker 1',
    calculateStreak(DUO, done([...T4E_DAYS, ...range('2026-12-14', '2026-12-20')]), '2026-12-20'),
    result(8, 1)],

  ['T5 vorher: 6 Wochen lückenlos → Streak 42, Joker 4 (Obergrenze)',
    calculateStreak(T5_HABIT, done(T5_DAYS), '2026-12-13'), result(42, 4)],
  ['T5 nachher: Di 10.11. nachträglich entfernt → Streak 42, Joker 4',
    calculateStreak(T5_HABIT, done(T5_DAYS.filter((d) => d !== '2026-11-10')), '2026-12-13'), result(42, 4)],

  ['T9: Mo, Di verpasst (nie abgehakt), heute Mi → Streak 0, Joker 1 bleibt (Regel 4)',
    calculateStreak(DUO, {}, '2026-12-09'), result(0, 1)],

  ['T10: Mo verpasst, Di erledigt, Mi verpasst, heute Do → Streak 2 (Di + Mi-Joker), Joker 0',
    calculateStreak(DUO, done(['2026-12-08']), '2026-12-10'), result(2, 0)],

  // --- Weitere Streak-Fälle aus Etappe 2 ---
  ['S2: Mo–Sa erledigt, heute Sa → Streak 6',
    calculateStreak(DUO, done([...MO_FR, '2026-12-12']), '2026-12-12').streak, 6],

  ['S3: Mi verpasst, Do+Fr erledigt, heute Sa offen → Streak 5 (Mi ist Joker-Tag)',
    calculateStreak(DUO, done(['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11']), '2026-12-12').streak, 5],

  ['S4: nichts erledigt, heute Mo 07.12. → Streak 0, Joker 1',
    calculateStreak(DUO, {}, '2026-12-07'), result(0, 1)],

  ['S5: heute So 06.12., vor dem Start → Streak 0, Joker 0',
    calculateStreak(DUO, done(['2026-12-06']), '2026-12-06'), result(0, 0)],

  ['S6: wie T1, Di nachträglich entfernt → Streak 5 (Di ist Joker-Tag), Joker 0',
    calculateStreak(DUO, done(MO_FR.filter((d) => d !== '2026-12-08')), '2026-12-12'), result(5, 0)],

  // --- Wochenziele (Etappe 4, Regeln W1–W6) ---
  ['T6: Mi 09. abends → Kraft „1/3“, Wochen-Streak 0, kein Bruch',
    calculateStreak(KRAFT, done(T6_KRAFT, 'kraft'), '2026-12-09'), weekly(0, 1, 3)],
  ['T6: So 13. abends → Kraft „3/3“, Wochen-Streak 1',
    calculateStreak(KRAFT, done(T6_KRAFT, 'kraft'), '2026-12-13'), weekly(1, 3, 3)],
  ['T6: So 13. abends → Ausdauer „1/2“, Wochen-Streak 0 (Woche läuft noch)',
    calculateStreak(AUSDAUER, done(['2026-12-09'], 'ausdauer'), '2026-12-13'), weekly(0, 1, 2)],
  ['T6: Mo 14. morgens → Kraft „0/3“, Wochen-Streak 1',
    calculateStreak(KRAFT, done(T6_KRAFT, 'kraft'), '2026-12-14'), weekly(1, 0, 3)],
  ['T6: Mo 14. morgens → Ausdauer „0/2“, Wochen-Streak 0',
    calculateStreak(AUSDAUER, done(['2026-12-09'], 'ausdauer'), '2026-12-14'), weekly(0, 0, 2)],

  ['T11: So 27. abends (Woche 3 erst 2×) → „2/3“, Wochen-Streak 2',
    calculateStreak(KRAFT, done(T11_KRAFT, 'kraft'), '2026-12-27'), weekly(2, 2, 3)],
  ['T11 / E-T5: 3, 3, 2 Haken, Mo 28. morgens → Joker springt ein, Wochen-Streak 3, Joker 0',
    calculateStreak(KRAFT, done(T11_KRAFT, 'kraft'), '2026-12-28'), weekly(3, 0, 3, 0)],

  ['T12: Mo, Di, Mi erledigt, heute Mi → „3/3“, Wochen-Streak 1 sofort (W3)',
    calculateStreak(KRAFT, done(['2026-12-07', '2026-12-08', '2026-12-09'], 'kraft'), '2026-12-09'), weekly(1, 3, 3)],

  ['T13: Mo–Do erledigt, So abends → „4/3“, Wochen-Streak 1 (W4)',
    calculateStreak(KRAFT, done(range('2026-12-07', '2026-12-10'), 'kraft'), '2026-12-13'), weekly(1, 4, 3)],

  ['T14: Start Sa 05.12., Startwoche leer, Mo 07. morgens → „0/2“, Streak 0 (W5)',
    calculateStreak(AUSDAUER_AB_SA, done(['2026-12-09', '2026-12-11'], 'ausdauer'), '2026-12-07'), weekly(0, 0, 2)],
  ['T14: So 13. abends → „2/2“, Wochen-Streak 1',
    calculateStreak(AUSDAUER_AB_SA, done(['2026-12-09', '2026-12-11'], 'ausdauer'), '2026-12-13'), weekly(1, 2, 2)],

  // --- Kalender: nachträglich ändern und neu berechnen (Etappe 5) ---
  ['T5 im Kalender: 10.11. antippen → Streak 42, Joker 4',
    calculateStreak(T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10']), T5_TODAY), result(42, 4)],
  ['T5 im Kalender: 10.11. zeigt Joker-Tag',
    calculateDayStatus(T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10']), T5_TODAY).days['2026-11-10'], 'joker'],

  ['T15: zusätzlich 11.11. → Streak 42, Joker 4',
    calculateStreak(T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11']), T5_TODAY), result(42, 4)],
  ['T15: 10. und 11.11. sind Joker-Tage',
    pick(calculateDayStatus(T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11']), T5_TODAY).days,
      ['2026-11-10', '2026-11-11']),
    { '2026-11-10': 'joker', '2026-11-11': 'joker' }],

  ['T16: zusätzlich 12.11. → Bruch, Rettung gelingt, Streak 42, Joker 4',
    calculateStreak(T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11', '2026-11-12']), T5_TODAY),
    result(42, 4)],
  ['T16: 12.11. zeigt gerettet',
    calculateDayStatus(T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11', '2026-11-12']), T5_TODAY)
      .days['2026-11-12'], 'rescued'],

  ['T17: zusätzlich 13.11. → keine Rettung, Streak 30, Joker 4',
    calculateStreak(T5_HABIT, afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']), T5_TODAY),
    result(30, 4)],
  ['T17: 12. und 13.11. zeigen verpasst',
    pick(calculateDayStatus(T5_HABIT,
      afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']), T5_TODAY).days,
    ['2026-11-12', '2026-11-13']),
    { '2026-11-12': 'missed', '2026-11-13': 'missed' }],

  ['T18: 13.11. wieder auf erledigt → zurück zu Streak 42, Joker 4',
    calculateStreak(T5_HABIT,
      afterTaps(T5_DAYS, ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-13']), T5_TODAY),
    result(42, 4)],

  ['T19: Kraft wie T6, Do 10.12. entfernt, So 13. abends → „2/3“, Streak 0',
    calculateStreak(KRAFT, afterTaps(T6_KRAFT, ['2026-12-10'], 'kraft'), '2026-12-13'), weekly(0, 2, 3)],
  ['T19: Mo 14. morgens → Streak 0 (Woche 1 verfehlt)',
    calculateStreak(KRAFT, afterTaps(T6_KRAFT, ['2026-12-10'], 'kraft'), '2026-12-14'), weekly(0, 0, 3)],
  ['T19: Kalender zeigt für Woche 1 „2/3“',
    calculateDayStatus(KRAFT, afterTaps(T6_KRAFT, ['2026-12-10'], 'kraft'), '2026-12-13').weeks['2026-12-07'],
    { count: 2, target: 3 }],

  ['T20: Tageszustände für T3 (So 13.12.)',
    calculateDayStatus(DUO, done(T3_DAYS), '2026-12-13').days,
    { '2026-12-07': 'done', '2026-12-08': 'done', '2026-12-09': 'joker', '2026-12-10': 'done',
      '2026-12-11': 'missed', '2026-12-12': 'done', '2026-12-13': 'done' }],
  ['T20: mit T4a bis Fr 18.12. → der 11. wechselt auf gerettet',
    calculateDayStatus(DUO, done([...T3_DAYS, ...range('2026-12-14', '2026-12-18')]), '2026-12-18')
      .days['2026-12-11'], 'rescued'],
  ['Heute noch offen → Zustand „open“',
    calculateDayStatus(DUO, done(MO_FR), '2026-12-12').days['2026-12-12'], 'open'],

  // --- Motivationsspruch (T8, Etappe 6) ---
  ['T8a: gleicher Tag → derselbe Spruch',
    quoteForDay('2026-12-06') === quoteForDay('2026-12-06'), true],
  ['T8b: 365 Tage ab 06.12.2026 → nie derselbe Spruch an zwei Folgetagen',
    range('2026-12-06', '2027-12-05').filter((d) => quoteForDay(d) === quoteForDay(addDays(d, 1))).length, 0],
  ['T8c: so viele Tage hintereinander, wie es Sprüche gibt → jeder Spruch genau einmal',
    new Set(range('2026-12-06', addDays('2026-12-06', QUOTES.length - 1)).map(quoteForDay)).size, QUOTES.length],
  ['T8d: mindestens 60 Sprüche',
    QUOTES.length >= 60, true],
  ['T8d: kein Spruch länger als 90 Zeichen',
    QUOTES.filter((q) => q.length > 90), []],
  ['T8d: kein Spruch doppelt',
    new Set(QUOTES).size, QUOTES.length],

  // --- Speichern mit Option (Grundlage für T7) ---
  ['Ausdauer „Laufen“ wählen → gespeichert { done: true, option: "Laufen" }',
    setDoneWithOption(emptyData(), '2026-12-09', 'ausdauer', 'Laufen').entries,
    { '2026-12-09': { ausdauer: { done: true, option: 'Laufen' } } }],
  ['Nochmal antippen → Haken und Option weg',
    toggleDone(setDoneWithOption(emptyData(), '2026-12-09', 'ausdauer', 'Laufen'), '2026-12-09', 'ausdauer').entries,
    {}],

  // --- Backup: Export und Import (Etappe A1) ---
  ['A-T9: Dateiname am 06.12.2026 um 14:30 → agoge-backup-v6-2026-12-06-1430.json (seit Etappe I: v6)',
    exportFileName(new Date(2026, 11, 6, 14, 30, 59)), 'agoge-backup-v6-2026-12-06-1430.json'],
  ['A-T9: einstellige Stunde und Minute mit führender Null → …-0905.json',
    exportFileName(new Date(2026, 11, 6, 9, 5, 0)), 'agoge-backup-v6-2026-12-06-0905.json'],
  ['A-T9: zwei Backups am selben Tag → verschiedene Namen',
    exportFileName(new Date(2026, 11, 6, 8, 0)) !== exportFileName(new Date(2026, 11, 6, 20, 15)), true],
  ['A-T9: Name passt weiter zum Schutzmuster agoge-backup-*.json in .gitignore',
    /^agoge-backup-.*\.json$/.test(exportFileName(new Date(2026, 11, 6, 14, 30))), true],
  ['Export: Kennung, Formatversion und Zeitpunkt stehen in der Datei',
    (({ app, formatVersion, exportedAt }) => ({ app, formatVersion, exportedAt }))(JSON.parse(BACKUP_TEXT)),
    { app: 'agoge', formatVersion: 6, exportedAt: '2026-12-13T20:15:00' }],
  ['Export: Datenteil ist genau der Speicherinhalt',
    JSON.parse(BACKUP_TEXT).data, BACKUP_DATA],
  ['Export verändert die Daten nicht',
    (buildExportText(BACKUP_DATA, BACKUP_NOW), BACKUP_DATA.entries['2026-12-09']),
    { ausdauer: { done: true, option: 'Laufen' } }],

  ['Import: gültige Datei wird angenommen',
    parseImport(BACKUP_TEXT).ok, true],
  ['Import: Daten nach der Rundreise identisch',
    parseImport(BACKUP_TEXT).data, BACKUP_DATA],
  ['A-T10: Ausdauer „Laufen“ bleibt nach der Rundreise erhalten',
    parseImport(BACKUP_TEXT).data.entries['2026-12-09'].ausdauer, { done: true, option: 'Laufen' }],
  ['Import: Vorschau 3 Gewohnheiten, 9 Einträge, 07.12.–13.12.',
    parseImport(BACKUP_TEXT).summary, { habits: 3, archived: 0, entries: 9, notes: 0, from: '2026-12-07', to: '2026-12-13' }],
  ['Import: Exportzeitpunkt wird für die Rückfrage gelesen',
    parseImport(BACKUP_TEXT).exportedAt, '2026-12-13T20:15:00'],
  ['Import: Einträge mit done: false werden weggelassen',
    parseImport(dataWith({ '2026-12-07': { duolingo: { done: true }, kraft: { done: false } },
      '2026-12-08': { kraft: { done: false } } })).data.entries,
    { '2026-12-07': { duolingo: { done: true } } }],
  ['Import: leeres Backup ist gültig, Vorschau 0 Einträge',
    parseImport(dataWith({})).summary, { habits: 3, archived: 0, entries: 0, notes: 0, from: null, to: null }],

  ['A-T1: Import in leere App → gleiche Streaks, Joker, Rettung und Kalendertage',
    fingerprint(importIntoEmptyApp(BACKUP_TEXT).loaded), fingerprint(BACKUP_DATA)],
  ['A-T1: Kontrolle, dass der Vergleich etwas prüft (Duolingo: Streak 2, Rettung bis 18.12.)',
    fingerprint(importIntoEmptyApp(BACKUP_TEXT).loaded)[0].result, result(2, 0, '2026-12-18')],
  ['A-T1: leere App hat danach keine Sicherheitskopie (es gab nichts zu sichern)',
    importIntoEmptyApp(BACKUP_TEXT).store.getItem(BEFORE_IMPORT_KEY), null],

  ['A-T2: jede kaputte oder fremde Datei wird abgelehnt',
    BAD_FILES.filter(([, text]) => parseImport(text).ok !== false).map(([label]) => label), []],
  ['A-T2: jede Ablehnung hat eine Fehlermeldung',
    BAD_FILES.filter(([, text]) => !parseImport(text).error).map(([label]) => label), []],
  ['A-T11: Formatversion 99 → „neuer als diese App“',
    parseImport(backupWith({ formatVersion: 99 })).error.includes('neuer als diese App'), true],

  ['A-T13: Import über vorhandene Daten → Sicherheitskopie ist der alte Stand, Zeichen für Zeichen',
    (() => {
      const store = fakeStore({ [STORAGE_KEY]: OLD_STORE_TEXT });
      replaceAllData(parseImport(BACKUP_TEXT).data, store);
      return store.items[BEFORE_IMPORT_KEY] === OLD_STORE_TEXT;
    })(), true],
  ['A-T13: … und der Speicher enthält danach das Backup',
    (() => {
      const store = fakeStore({ [STORAGE_KEY]: OLD_STORE_TEXT });
      replaceAllData(parseImport(BACKUP_TEXT).data, store);
      return JSON.parse(store.items[STORAGE_KEY]);
    })(), BACKUP_DATA],
  ['Speichern schlägt fehl → false, alter Stand bleibt',
    (() => {
      const store = fakeStore({ [STORAGE_KEY]: OLD_STORE_TEXT }, STORAGE_KEY);
      return [replaceAllData(BACKUP_DATA, store), store.items[STORAGE_KEY] === OLD_STORE_TEXT];
    })(), [false, true]],
  ['Sicherheitskopie schlägt fehl → false, nichts ersetzt',
    (() => {
      const store = fakeStore({ [STORAGE_KEY]: OLD_STORE_TEXT }, BEFORE_IMPORT_KEY);
      return [replaceAllData(BACKUP_DATA, store), store.items[STORAGE_KEY] === OLD_STORE_TEXT];
    })(), [false, true]],

  // --- Migration (Etappe A2) ---
  ['A-T4: Migration → gleiche Streaks, Joker, Rettung und Kalendertage wie vorher',
    fingerprint(startWithV1().loaded), fingerprint(BEFORE_A2)],
  ['A-T4: Kontrolle, dass der Vergleich etwas prüft (Kraft „3/3“, Wochen-Streak 1)',
    fingerprint(startWithV1().loaded).find((f) => f.id === 'kraft').result, weekly(1, 3, 3)],
  ['A-T4: alter Schlüssel ist Zeichen für Zeichen unverändert',
    startWithV1().store.items[LEGACY_KEY] === V1_STORE_TEXT, true],
  ['A-T4: neuer Schlüssel enthält Version 6 mit den 8 Gewohnheiten (seit Etappe I: Version 6)',
    (({ version, habits }) => [version, habits.map((h) => h.id)])(JSON.parse(startWithV1().store.items[STORAGE_KEY])),
    [6, DEFAULT_HABITS.map((h) => h.id)]],
  ['A-T4: Einträge (auch Ausdauer „Laufen“) unverändert übernommen',
    startWithV1().loaded.entries, V1_DATA.entries],
  ['A-T15: Migration zweimal → gleiches Ergebnis, Speicher unverändert',
    (() => {
      const { store, loaded } = startWithV1();
      const textAfterFirst = store.items[STORAGE_KEY];
      const second = loadData(store);
      return [JSON.stringify(second) === JSON.stringify(loaded), store.items[STORAGE_KEY] === textAfterFirst,
        store.items[LEGACY_KEY] === V1_STORE_TEXT];
    })(), [true, true, true]],
  ['A-T15: Daten v6 vorhanden → v1 wird nicht erneut übernommen',
    (() => {
      const store = fakeStore({ [LEGACY_KEY]: V1_STORE_TEXT, [STORAGE_KEY]: OLD_STORE_TEXT });
      return loadData(store).entries;
    })(), done(MO_FR)],
  ['A-T16/D-T1: leerer Speicher → keine Gewohnheiten, keine Historie, kein v1-Schlüssel (seit Etappe D1 leer statt Startliste)',
    (() => {
      const store = fakeStore();
      const loaded = loadData(store);
      return [ids(loaded), loaded.entries, store.getItem(LEGACY_KEY)];
    })(), [[], {}, null]],
  ['Speicher v6 unlesbar → Inhalt aufbewahrt, Daten aus v1 übernommen',
    (() => {
      const store = fakeStore({ [STORAGE_KEY]: 'kaputt{', [LEGACY_KEY]: V1_STORE_TEXT });
      const loaded = loadData(store);
      return [store.items[BROKEN_KEY], loaded.entries === undefined ? null : Object.keys(loaded.entries).length];
    })(), ['kaputt{', Object.keys(V1_DATA.entries).length]],

  // --- Neue Gewohnheit (A-T5) ---
  ['A-T5: „Meditation“, täglich, heute angelegt → erscheint in der Heute-Liste',
    (() => {
      const data = defaultData();
      addHabit(data, { name: 'Meditation', rhythm: 'daily' }, '2026-12-13', MED_NOW);
      return data.habits.filter((h) => isDueOn(h, '2026-12-13')).map((h) => h.name).includes('Meditation');
    })(), true],
  ['A-T5: … Streak 0, Joker 1, Startdatum heute',
    (() => {
      const data = defaultData();
      const { habit } = addHabit(data, { name: 'Meditation', rhythm: 'daily' }, '2026-12-13', MED_NOW);
      return [calculateStreak(habit, data.entries, '2026-12-13'), habit.startDate, habit.archived];
    })(), [result(0, 1), '2026-12-13', []]],
  ['Neue Gewohnheit „Yoga“ Di + Do → Wochentage [2, 4], neue Kennung',
    (() => {
      const data = defaultData();
      const { habit } = addHabit(data, { name: '  Yoga ', rhythm: 'weekdays', days: [4, 2, 4] }, '2026-12-13', MED_NOW);
      return [habit.name, habit.days, habit.id.startsWith('h-'), DEFAULT_HABITS.some((h) => h.id === habit.id)];
    })(), ['Yoga', [2, 4], true, false]],
  ['Neue Gewohnheit „Sauna“ 1× pro Woche → Wochenziel 1',
    (() => {
      const data = defaultData();
      const { habit } = addHabit(data, { name: 'Sauna', rhythm: 'weekly', target: 1 }, '2026-12-13', MED_NOW);
      return [habit.rhythm, habit.target, calculateStreak(habit, data.entries, '2026-12-13')];
    })(), ['weekly', 1, weekly(0, 0, 1)]],
  ['Zwei Gewohnheiten in derselben Millisekunde → verschiedene Kennungen',
    (() => {
      const data = defaultData();
      const a = addHabit(data, { name: 'A', rhythm: 'daily' }, '2026-12-13', MED_NOW).habit;
      const b = addHabit(data, { name: 'B', rhythm: 'daily' }, '2026-12-13', MED_NOW).habit;
      return a.id !== b.id;
    })(), true],

  // --- Umbenennen (A-T6) ---
  ['A-T6: Duolingo (T5) umbenennen → Streak 42, Joker 4, Historie und Kennung gleich',
    (() => {
      const data = dataOf([T5_HABIT], done(T5_DAYS));
      renameHabit(data, 'duolingo', 'Duolingo Spanisch');
      const habit = data.habits[0];
      return [habit.name, habit.id, calculateStreak(habit, data.entries, T5_TODAY),
        JSON.stringify(data.entries) === JSON.stringify(done(T5_DAYS))];
    })(), ['Duolingo Spanisch', 'duolingo', result(42, 4), true]],

  // --- Archivieren und Wiederherstellen (A-T7, A-T18) ---
  ['A-T7: archiviert → nicht mehr in der Heute-Liste',
    (() => {
      const data = dataOf([T5_HABIT], done(T5_DAYS));
      archiveHabit(data, 'duolingo', T5_TODAY);
      return [isDueOn(data.habits[0], T5_TODAY), isArchivedNow(data.habits[0])];
    })(), [false, true]],
  ['A-T7: am selben Tag wiederhergestellt → Zeitraum weg, Streak 42, Joker 4',
    (() => {
      const data = dataOf([T5_HABIT], done(T5_DAYS));
      archiveHabit(data, 'duolingo', T5_TODAY);
      restoreHabit(data, 'duolingo', T5_TODAY);
      return [data.habits[0].archived, calculateStreak(data.habits[0], data.entries, T5_TODAY)];
    })(), [[], result(42, 4)]],
  ['A-T7: Streak beim Archivieren am Do 10.12. (morgens) → Streak 38, Joker 4',
    calculateStreak(T5_HABIT, done(range('2026-11-02', '2026-12-09')), '2026-12-10'), result(38, 4)],
  ['A-T7: archiviert Do 10.12., wiederhergestellt So 13.12. → Streak unverändert 38, Joker 4',
    (() => {
      const data = dataOf([T5_HABIT], done(range('2026-11-02', '2026-12-09')));
      archiveHabit(data, 'duolingo', '2026-12-10');
      restoreHabit(data, 'duolingo', '2026-12-13');
      return [data.habits[0].archived, calculateStreak(data.habits[0], data.entries, '2026-12-13')];
    })(), [[{ from: '2026-12-10', to: '2026-12-12' }], result(38, 4)]],
  ['A-T18: Mo–Fr erledigt, archiviert Sa 12.–Di 15., heute Mi 16. offen → Streak 5, Joker 2',
    calculateStreak(withArchive(DUO, [{ from: '2026-12-12', to: '2026-12-15' }]), done(MO_FR), '2026-12-16'),
    result(5, 2)],
  ['A-T18: Haken an einem archivierten Tag zählt nicht',
    calculateStreak(withArchive(DUO, [{ from: '2026-12-12', to: '2026-12-15' }]),
      done([...MO_FR, '2026-12-13']), '2026-12-16'), result(5, 2)],
  ['A-T18: Kalender zeigt Sa–Di als archiviert',
    pick(calculateDayStatus(withArchive(DUO, [{ from: '2026-12-12', to: '2026-12-15' }]), done(MO_FR), '2026-12-16').days,
      ['2026-12-11', '2026-12-12', '2026-12-15', '2026-12-16']),
    { '2026-12-11': 'done', '2026-12-12': 'paused', '2026-12-15': 'paused', '2026-12-16': 'open' }],
  ['Rettungsfenster ganz archiviert → Rettung scheitert am Fensterende',
    calculateStreak(withArchive(DUO, [{ from: '2026-12-11', to: '2026-12-17' }]),
      done(['2026-12-07', '2026-12-08']), '2026-12-18'), result(0, 1)],

  // --- Rhythmus Wochentage (A-T17) ---
  ['A-T17: Mo/Mi/Fr, alles erledigt, heute Di 15. → Streak 4, Joker 2',
    calculateStreak(MWF, done(['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14'], 'sport'), '2026-12-15'),
    result(4, 2)],
  ['A-T17: Ruhetage brechen nichts und zeigen „nicht fällig“',
    pick(calculateDayStatus(MWF, done(['2026-12-07', '2026-12-09'], 'sport'), '2026-12-10').days,
      ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10']),
    { '2026-12-07': 'done', '2026-12-08': 'off', '2026-12-09': 'done', '2026-12-10': 'off' }],
  ['A-T17: Haken an einem Ruhetag zählt nicht',
    calculateStreak(MWF, done(['2026-12-07', '2026-12-08', '2026-12-09'], 'sport'), '2026-12-09'), result(2, 1)],
  ['A-T17: Mi verpasst (Joker), Fr verpasst (Bruch), Mo + Mi erledigt → Rettung läuft bis 18.12.',
    calculateStreak(MWF, done(['2026-12-07', '2026-12-14', '2026-12-16'], 'sport'), '2026-12-16'),
    result(2, 1, '2026-12-18')],
  ['A-T17: … Fr 18. erledigt → Rettung gelingt, 2 + 1 + 3 = 6',
    calculateStreak(MWF, done(['2026-12-07', '2026-12-14', '2026-12-16', '2026-12-18'], 'sport'), '2026-12-18'),
    result(6, 1)],
  ['A-T17: … Fr 11. zeigt gerettet',
    calculateDayStatus(MWF, done(['2026-12-07', '2026-12-14', '2026-12-16', '2026-12-18'], 'sport'), '2026-12-18')
      .days['2026-12-11'], 'rescued'],
  ['A-T17: ab Do 17. archiviert → Mi 16. ist letzter fälliger Fenstertag, Rettung gelingt: 5',
    calculateStreak(withArchive(MWF, [{ from: '2026-12-17', to: null }]),
      done(['2026-12-07', '2026-12-14', '2026-12-16'], 'sport'), '2026-12-17'), result(5, 1)],

  // --- Wochenziel mit Archivtagen (A-T19) ---
  ['A-T19: Kraft, Woche 2 nur 1× aber mit Archivtagen → neutral, Wochen-Streak 2',
    calculateStreak(withArchive(KRAFT, [{ from: '2026-12-16', to: '2026-12-20' }]),
      done([...range('2026-12-07', '2026-12-09'), '2026-12-14', ...range('2026-12-21', '2026-12-23')], 'kraft'),
      '2026-12-27'), weekly(2, 3, 3)],
  ['A-T19: Kontrolle ohne Archiv → Wochen-Streak 1, Rettung läuft bis So 03.01.',
    calculateStreak(KRAFT,
      done([...range('2026-12-07', '2026-12-09'), '2026-12-14', ...range('2026-12-21', '2026-12-23')], 'kraft'),
      '2026-12-27'), weekly(1, 3, 3, 1, '2027-01-03')],
  ['A-T19: Kalender zeigt Archivtage, Woche 2 „1/3“',
    (() => {
      const status = calculateDayStatus(withArchive(KRAFT, [{ from: '2026-12-16', to: '2026-12-20' }]),
        done(['2026-12-14'], 'kraft'), '2026-12-27');
      return [status.days['2026-12-15'], status.days['2026-12-16'], status.weeks['2026-12-14']];
    })(), ['empty', 'paused', { count: 1, target: 3 }]],

  // --- Reihenfolge (A-T20) ---
  ['A-T20: Deepstash nach oben, speichern, neu laden → Reihenfolge bleibt',
    (() => {
      const store = fakeStore();
      const data = defaultData(); // seit Etappe D1 startet ein leerer Speicher ohne Liste
      moveHabit(data, 'deepstash', -1);
      saveData(data, store);
      return ids(loadData(store)).slice(0, 3);
    })(), ['deepstash', 'duolingo', 'schach']],
  ['A-T20: Erste Gewohnheit nach oben → nichts passiert',
    (() => {
      const data = defaultData();
      const moved = moveHabit(data, 'duolingo', -1).moved;
      return [moved, ids(data)];
    })(), [false, DEFAULT_HABITS.map((h) => h.id)]],
  ['A-T20: Archivierte werden beim Verschieben übersprungen',
    (() => {
      const data = defaultData();
      archiveHabit(data, 'morgensport', '2026-12-13');
      moveHabit(data, 'vitamine', -1);
      return data.habits.filter((h) => !isArchivedNow(h)).map((h) => h.id).slice(0, 5);
    })(), ['duolingo', 'deepstash', 'vitamine', 'schach', 'zahnseide']],

  // --- Endgültig löschen (A-T21) ---
  ['A-T21: Löschen → Gewohnheit und alle ihre Einträge weg, andere bleiben',
    (() => {
      const med = { id: 'med', name: 'Meditation', rhythm: 'daily', startDate: '2026-12-07',
        archived: [{ from: '2026-12-10', to: null }] };
      const data = dataOf([DUO, med], mergeEntries(done(['2026-12-07', '2026-12-08']), done(['2026-12-08', '2026-12-09'], 'med')));
      const before = countEntries(data, 'med');
      deleteHabit(data, 'med');
      return [before, ids(data), data.entries];
    })(), [2, ['duolingo'], done(['2026-12-07', '2026-12-08'])]],
  ['A-T21: Aktive Gewohnheit lässt sich nicht löschen, nichts verändert',
    (() => {
      const data = dataOf([DUO], done(MO_FR));
      return [deleteHabit(data, 'duolingo').ok, ids(data), Object.keys(data.entries).length];
    })(), [false, ['duolingo'], 5]],

  // --- Backup aus A1 nach A2 importieren (A-T22) ---
  ['A-T22: Backup im Format 1 → angenommen und migriert',
    (({ ok, migrated, data }) => [ok, migrated, data.version, ids(data)])(parseImport(V1_BACKUP_TEXT)),
    [true, true, 6, DEFAULT_HABITS.map((h) => h.id)]],
  ['A-T22: … gleiche Streaks, Joker und Kalendertage wie vor A2',
    fingerprint(parseImport(V1_BACKUP_TEXT).data), fingerprint(BEFORE_A2)],
  ['A-T22: … Vorschau 8 Gewohnheiten, 9 Einträge',
    parseImport(V1_BACKUP_TEXT).summary, { habits: 8, archived: 0, entries: 9, notes: 0, from: '2026-12-07', to: '2026-12-13' }],
  ['Backup mit archivierter Gewohnheit und Wochentagen → Rundreise identisch',
    (() => {
      const data = dataOf([withArchive(DUO, [{ from: '2026-12-08', to: '2026-12-09' }, { from: '2026-12-12', to: null }]), MWF],
        done(MO_FR));
      return JSON.stringify(parseImport(buildExportText(data, BACKUP_NOW)).data) === JSON.stringify(data);
    })(), true],
  ['Vorschau zählt archivierte Gewohnheiten',
    parseImport(buildExportText(dataOf([withArchive(DUO, [{ from: '2026-12-12', to: null }]), MWF], {}), BACKUP_NOW))
      .summary.archived, 1],

  // --- Namen prüfen (A-T23) ---
  ['A-T23: leerer Name, nur Leerzeichen, 41 Zeichen → abgelehnt',
    ['', '   ', 'x'.repeat(41)].map((name) => checkName(name).ok), [false, false, false]],
  ['A-T23: 40 Zeichen erlaubt, Leerzeichen außen werden entfernt',
    [checkName('x'.repeat(40)).ok, checkName('  Yoga  ').name], [true, 'Yoga']],
  ['A-T23: Anlegen mit leerem Namen → Fehler, nichts angelegt',
    (() => {
      const data = defaultData();
      const answer = addHabit(data, { name: ' ', rhythm: 'daily' }, '2026-12-13', MED_NOW);
      return [answer.ok, Boolean(answer.error), data.habits.length];
    })(), [false, true, 8]],
  ['A-T23: Umbenennen in leeren Namen → Fehler, Name bleibt',
    (() => {
      const data = defaultData();
      return [renameHabit(data, 'duolingo', '').ok, data.habits[0].name];
    })(), [false, 'Duolingo']],
  ['Wochentage ohne Tag oder Wochenziel 8 → abgelehnt',
    (() => {
      const data = defaultData();
      return [addHabit(data, { name: 'A', rhythm: 'weekdays', days: [] }, '2026-12-13', MED_NOW).ok,
        addHabit(data, { name: 'B', rhythm: 'weekly', target: 8 }, '2026-12-13', MED_NOW).ok, data.habits.length];
    })(), [false, false, 8]],
  ['Rhythmus als Text: täglich · Mo, Mi, Fr · 3× pro Woche',
    [rhythmText(DUO), rhythmText(MWF), rhythmText(KRAFT)], ['täglich', 'Mo, Mi, Fr', '3× pro Woche']],

  // --- Notizen (Etappe B) ---
  ['B-T1: Notiz an verpasstem Fr 11.12. (T3) → Streak 2, Joker 0, Rettung bis 18.12. wie vorher',
    calculateStreak(DUO, withNote(dataOf([DUO], done(T3_DAYS)), '2026-12-11', 'duolingo', 'Knie').entries, '2026-12-13'),
    result(2, 0, '2026-12-18')],
  ['B-T1: … der 11. bleibt „verpasst“, alle Kalendertage unverändert',
    fingerprint(withNote(dataOf([DUO], done(T3_DAYS)), '2026-12-11', 'duolingo', 'Knie')),
    fingerprint(dataOf([DUO], done(T3_DAYS)))],
  ['B-T1: … Einträge unverändert, Notiz steht getrennt',
    (({ entries, notes }) => [entries, notes])(withNote(dataOf([DUO], done(T3_DAYS)), '2026-12-11', 'duolingo', 'Knie')),
    [done(T3_DAYS), { '2026-12-11': { duolingo: 'Knie' } }]],

  ['B-T2: Export mit 3 Notizen, Import in leere App → Notizen Zeichen für Zeichen gleich',
    importIntoEmptyApp(NOTES_TEXT).loaded.notes, NOTES],
  ['B-T2: … ganze Daten nach der Rundreise identisch',
    parseImport(NOTES_TEXT).data, NOTES_DATA],
  ['B-T2: … gleiche Streaks, Joker und Kalendertage',
    fingerprint(importIntoEmptyApp(NOTES_TEXT).loaded), fingerprint(BACKUP_DATA)],
  ['B-T2: Vorschau zeigt 3 Notizen',
    parseImport(NOTES_TEXT).summary.notes, 3],

  ['B-T3: Backup im Format 2 (Etappe A) → angenommen, als Version 6 übernommen (seit Etappe I)',
    (({ ok, migrated, data }) => [ok, migrated, data.version])(parseImport(V2_BACKUP_TEXT)), [true, true, 6]],
  ['B-T3: … Gewohnheiten und Einträge ohne Verlust, keine Notizen',
    parseImport(V2_BACKUP_TEXT).data, BACKUP_DATA],
  ['B-T3: … gleiche Streaks, Joker und Kalendertage',
    fingerprint(parseImport(V2_BACKUP_TEXT).data), fingerprint(BACKUP_DATA)],

  ['B-T6: App-Start mit Speicher v2 → Version 6 (seit Etappe I), gleiche Daten, leere Notizen',
    loadData(fakeStore({ [V2_KEY]: V2_STORE_TEXT })),
    { version: 6, userId: 'owner', habits: [copyHabit(DUO)], entries: done(MO_FR), notes: {}, avatar: DEFAULT_AVATAR }],
  ['B-T6: … alter Schlüssel v2 Zeichen für Zeichen unverändert, zweiter Start ändert nichts',
    (() => {
      const store = fakeStore({ [V2_KEY]: V2_STORE_TEXT, [LEGACY_KEY]: V1_STORE_TEXT });
      const first = loadData(store);
      const textAfterFirst = store.items[STORAGE_KEY];
      const second = loadData(store);
      return [store.items[V2_KEY] === V2_STORE_TEXT, store.items[STORAGE_KEY] === textAfterFirst,
        JSON.stringify(first) === JSON.stringify(second), first.entries];
    })(), [true, true, true, done(MO_FR)]],
  ['B-T6: v2 hat Vorrang vor v1 (v1 wird nicht noch einmal übernommen)',
    loadData(fakeStore({ [V2_KEY]: V2_STORE_TEXT, [LEGACY_KEY]: V1_STORE_TEXT })).habits.map((h) => h.id), ['duolingo']],
  ['B-T6: nur v1 vorhanden → direkt Version 6 mit leeren Notizen',
    (({ version, notes }) => [version, notes])(startWithV1().loaded), [6, {}]],

  ['B-T7: Notiz an erledigtem Tag, dann Haken entfernen → Notiz bleibt',
    (() => {
      const data = withNote(dataOf([DUO], done(MO_FR)), '2026-12-08', 'duolingo', 'gut gelaufen');
      toggleDone(data, '2026-12-08', 'duolingo');
      return [isDone(data, '2026-12-08', 'duolingo'), noteFor(data, '2026-12-08', 'duolingo')];
    })(), [false, 'gut gelaufen']],
  ['B-T7: Notiz an offenem Tag, dann abhaken → Notiz bleibt, Tag erledigt',
    (() => {
      const data = withNote(dataOf([DUO], {}), '2026-12-08', 'duolingo', 'später');
      toggleDone(data, '2026-12-08', 'duolingo');
      return [isDone(data, '2026-12-08', 'duolingo'), noteFor(data, '2026-12-08', 'duolingo')];
    })(), [true, 'später']],

  ['B-T8: Notiz anlegen, ändern, mit leerem Text löschen',
    (() => {
      const data = dataOf([DUO], {});
      const steps = [];
      setNote(data, '2026-12-08', 'duolingo', 'eins');
      steps.push(noteFor(data, '2026-12-08', 'duolingo'));
      setNote(data, '2026-12-08', 'duolingo', '  zwei  ');
      steps.push(noteFor(data, '2026-12-08', 'duolingo'));
      steps.push(setNote(data, '2026-12-08', 'duolingo', '   ').note);
      steps.push(noteFor(data, '2026-12-08', 'duolingo'), data.notes);
      return steps;
    })(), ['eins', 'zwei', null, null, {}]],
  ['B-T8: 200 Zeichen erlaubt, 201 abgelehnt (alte Notiz bleibt)',
    (() => {
      const data = dataOf([DUO], {});
      const ok200 = setNote(data, '2026-12-08', 'duolingo', 'x'.repeat(200)).ok;
      const ok201 = setNote(data, '2026-12-08', 'duolingo', 'y'.repeat(201)).ok;
      return [ok200, ok201, noteFor(data, '2026-12-08', 'duolingo').length];
    })(), [true, false, 200]],
  ['B-T8: Notiz einer anderen Gewohnheit am selben Tag bleibt beim Löschen',
    (() => {
      const data = withNote(withNote(dataOf([DUO, KRAFT], {}), '2026-12-08', 'duolingo', 'a'), '2026-12-08', 'kraft', 'b');
      setNote(data, '2026-12-08', 'duolingo', '');
      return data.notes;
    })(), { '2026-12-08': { kraft: 'b' } }],

  ['B-T9: jede Datei mit kaputter Notiz wird abgelehnt, mit Fehlermeldung',
    BAD_NOTE_FILES.filter(([, text]) => parseImport(text).ok !== false || !parseImport(text).error)
      .map(([label]) => label), []],
  ['B-T9: Notiz mit genau 200 Zeichen wird angenommen',
    parseImport(notesWith({ '2026-12-09': { duolingo: 'x'.repeat(200) } })).ok, true],

  ['B-T10: Gewohnheit löschen → auch ihre Notizen weg, andere bleiben',
    (() => {
      const med = { id: 'med', name: 'Meditation', rhythm: 'daily', startDate: '2026-12-07',
        archived: [{ from: '2026-12-10', to: null }] };
      const data = dataOf([DUO, med], done(['2026-12-08'], 'med'),
        { '2026-12-08': { med: 'ruhig', duolingo: 'bleibt' }, '2026-12-09': { med: 'unruhig' } });
      const before = countNotes(data, 'med');
      deleteHabit(data, 'med');
      return [before, data.notes];
    })(), [2, { '2026-12-08': { duolingo: 'bleibt' } }]],
  ['Neue Kennung kollidiert nie mit einer Kennung, die nur noch in Notizen steht',
    (() => {
      const data = dataOf([], {}, { '2026-12-08': { [`h-${MED_NOW.getTime().toString(36)}`]: 'alt' } });
      return newHabitId(data, MED_NOW) !== `h-${MED_NOW.getTime().toString(36)}`;
    })(), true],

  ['B-T14: Backup im Format 1 → keine Notizen, Version 6',
    (({ version, notes }) => [version, notes])(parseImport(V1_BACKUP_TEXT).data), [6, {}]],
  ['B-T15/C-T24: Backup mit Formatversion 6 → „neuer als diese App“ (seit Etappe E3: 6 statt 5)',
    parseImport(backupWith({ formatVersion: 7 })).error.includes('neuer als diese App'), true],

  // --- 12-Monats-Übersicht (Etappe B) ---
  ['B-T4: T2-Daten (Mi 09.12. verpasst) → in der Übersicht Joker-Tag',
    overviewStatus(DUO, done(T2_DAYS), '2026-12-13', '2026-12-09'), 'joker'],
  ['B-T4: … und Do 10.12. erledigt',
    overviewStatus(DUO, done(T2_DAYS), '2026-12-13', '2026-12-10'), 'done'],
  ['B-T11: alle Kästchen aus 11 Datensätzen (T2–T19, Wochentage, Archiv, Wochenziel) = calculateDayStatus',
    OVERVIEW_SETS.flatMap(([habit, entries, today]) => overviewMismatches(habit, entries, today)), []],
  ['B-T11: Kontrolle, dass der Vergleich etwas prüft (T16: 12.11. gerettet, T17: verpasst)',
    [overviewStatus(...OVERVIEW_SETS[4], '2026-11-12'), overviewStatus(...OVERVIEW_SETS[5], '2026-11-12')],
    ['rescued', 'missed']],
  ['B-T12: 12 Monate, Januar bis Dezember 2026, jeder Tag genau einmal',
    (() => {
      const months = calculateYearOverview(DUO, {}, '2026-12-13');
      return [months.length, months[0].month, months[11].month,
        months.reduce((sum, m) => sum + m.days.length, 0)];
    })(), [12, '2026-01', '2026-12', 365]],
  ['B-T12: über den Jahreswechsel (heute 10.01.2027) → Februar 2026 bis Januar 2027',
    (() => {
      const months = calculateYearOverview(DUO, {}, '2027-01-10');
      return [months[0].month, months[11].month];
    })(), ['2026-02', '2027-01']],
  ['B-T12: vor dem Start „before“, nach heute „future“, heute offen „open“',
    ['2026-12-06', '2026-12-13', '2026-12-14', '2026-12-31']
      .map((day) => overviewStatus(DUO, done(MO_FR), '2026-12-13', day)),
    ['before', 'open', 'future', 'future']],
  ['B-T12: archivierte Tage „paused“, getrennt von Ruhetagen „off“',
    [overviewStatus(withArchive(MWF, [{ from: '2026-12-14', to: '2026-12-15' }]), {}, '2026-12-16', '2026-12-14'),
      overviewStatus(withArchive(MWF, [{ from: '2026-12-14', to: '2026-12-15' }]), {}, '2026-12-16', '2026-12-10')],
    ['paused', 'off']],
  ['B-T12: Wochenziel: abgehakt „done“, sonst „empty“ (kein „verpasst“)',
    ['2026-12-07', '2026-12-08'].map((day) => overviewStatus(KRAFT, done(T6_KRAFT, 'kraft'), '2026-12-13', day)),
    ['done', 'empty']],
  ['B-T12: Notizen ändern die Übersicht nicht',
    JSON.stringify(calculateYearOverview(DUO, withNote(dataOf([DUO], done(T3_DAYS)), '2026-12-11', 'duolingo', 'x').entries, '2026-12-13'))
      === JSON.stringify(calculateYearOverview(DUO, done(T3_DAYS), '2026-12-13')), true],

  // --- Datumshilfen ---
  ['addDays über den Jahreswechsel: 31.12. + 1 → 01.01.',
    addDays('2026-12-31', 1), '2027-01-01'],

  ['addDays über die Zeitumstellung (28.03.2027) hinweg',
    addDays('2027-03-27', 2), '2027-03-29'],

  ['addDays rückwärts: 01.03.2028 − 1 → 29.02. (Schaltjahr)',
    addDays('2028-03-01', -1), '2028-02-29'],

  ['weekdayOf: Mo 07.12.2026 → 1',
    weekdayOf('2026-12-07'), 1],

  ['weekdayOf: So 13.12.2026 → 7',
    weekdayOf('2026-12-13'), 7],
];

// ---------- Anzeige ----------
const list = document.getElementById('results');
const summary = document.getElementById('summary');
let passed = 0;
let total = 0;

function showCase(name, actual, expected) {
  // Vergleich als Text, damit auch ganze Ergebnisse { streak, jokers, rescueUntil } klappen
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  total += 1;
  if (ok) passed += 1;

  const item = document.createElement('li');
  item.className = ok ? 'pass' : 'fail';
  item.textContent = (ok ? '✓ ' : '✗ ') + name +
    (ok ? '' : `  (erhalten: ${JSON.stringify(actual)}, erwartet: ${JSON.stringify(expected)})`);
  list.appendChild(item);
  summary.textContent = `${passed} von ${total} Tests bestanden`;
  summary.className = passed === total ? 'pass' : 'fail';
}

function showNote(text) {
  const item = document.createElement('li');
  item.textContent = text;
  list.appendChild(item);
}

for (const [name, actual, expected] of cases) showCase(name, actual, expected);

// ---------- Etappe C1: Kampftage, Rang, Abzeichen ----------
// Drei tägliche Gewohnheiten, Start Mo 07.12.2026
const HA = { id: 'a', name: 'A', rhythm: 'daily', startDate: '2026-12-07' };
const HB = { id: 'b', name: 'B', rhythm: 'daily', startDate: '2026-12-07' };
const HC = { id: 'c', name: 'C', rhythm: 'daily', startDate: '2026-12-07' };
const ABC = [HA, HB, HC];

// Erledigte Tage je Gewohnheit, z. B. doneMap({ a: [...], b: [...] })
function doneMap(map) {
  return mergeEntries(...Object.entries(map).map(([id, days]) => done(days, id)));
}
const without = (days, gone) => days.filter((day) => !gone.includes(day));
const battle = (habits, entries, today) => {
  const r = calculateBattleDays(habits, entries, today);
  return { current: r.current, best: r.best };
};
const rankAt = (best) => RANKS[rankIndexFor(best)].id;

// C-T2: A seit 02.11. täglich erledigt. B beginnt am 07.12. und wird am Starttag
// verpasst (Streak 0, kein Joker-Schutz) → Bruch. 08. und 09. alles erledigt, heute 10. offen.
const CT2_A = { ...HA, startDate: '2026-11-02' };
const CT2_ENTRIES = doneMap({ a: range('2026-11-02', '2026-12-09'), b: ['2026-12-08', '2026-12-09'] });

// C-T3: A seit 02.11., B seit 22.11., beide bis 02.12. erledigt, heute 03.12. → Bestwert 31.
// Korrektur: B am Starttag 22.11. auf "nicht erledigt" → Bruch, Bestwert 20.
const CT3_A = { ...HA, startDate: '2026-11-02' };
const CT3_B = { ...HB, startDate: '2026-11-22' };
const CT3_BEFORE = doneMap({ a: range('2026-11-02', '2026-12-02'), b: range('2026-11-22', '2026-12-02') });
const CT3_AFTER = doneMap({ a: range('2026-11-02', '2026-12-02'), b: range('2026-11-23', '2026-12-02') });

// C-T8: A verpasst Mi 09.12. und Mi 16.12. (beide Joker-Tage) und Do 17.12. (kein Joker mehr)
const ALL_07_17 = range('2026-12-07', '2026-12-17');
const CT8 = doneMap({ a: without(ALL_07_17, ['2026-12-09', '2026-12-16', '2026-12-17']), b: ALL_07_17, c: ALL_07_17 });
// C-T9: A verpasst nur Do 17.12. → Joker
const CT9 = doneMap({ a: without(ALL_07_17, ['2026-12-17']), b: ALL_07_17, c: ALL_07_17 });

// C-T10: A vom 10. bis 14.12. archiviert (Pause), sonst alles erledigt bis 16.12.
const ALL_07_16 = range('2026-12-07', '2026-12-16');
const CT10_A = { ...HA, archived: [{ from: '2026-12-10', to: '2026-12-14' }] };
const CT10 = doneMap({ a: without(ALL_07_16, range('2026-12-10', '2026-12-14')), b: ALL_07_16, c: ALL_07_16 });

// C-T14/C-T15: A wie T3 (Mi 09. Joker, Fr 11. Bruch, Rettung ab 12.), B und C alles erledigt
const CT14 = (aDays, until) => doneMap({ duolingo: aDays, b: range('2026-12-07', until), c: range('2026-12-07', until) });
const T4A_DAYS = [...T3_DAYS, ...range('2026-12-14', '2026-12-18')];
const T4B_DAYS = [...T3_DAYS, '2026-12-14', '2026-12-15', ...range('2026-12-17', '2026-12-20')];

// C-T20: Kraft Mo/Di/Mi, Ausdauer Mo/Di, vier Wochen ab 07.12.
const WEEKS4 = ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'];
const gymEntries = (weeks, ausdauerLast = 2) => mergeEntries(
  done(weeks.flatMap((w) => [w, addDays(w, 1), addDays(w, 2)]), 'kraft'),
  done(weeks.flatMap((w, i) => (i === weeks.length - 1 ? [w, addDays(w, 1)].slice(0, ausdauerLast) : [w, addDays(w, 1)])), 'ausdauer'));

const rankCases = [
  ['C-T1: Bestwert 6 → Paidiskos, Bestwert 7 → Doryphoros', [rankAt(6), rankAt(7)], ['paidiskos', 'doryphoros']],
  ['C-T1: Ränder aller Schwellen (Wert und Wert − 1)',
    RANKS.slice(1).map((r) => [rankAt(r.min - 1) !== r.id, rankAt(r.min) === r.id]).flat().every(Boolean), true],
  ['C-T2: Serie bricht nach 35, aktuell 2 → Hoplit',
    [battle([CT2_A, HB], CT2_ENTRIES, '2026-12-10'), rankAt(35)], [{ current: 2, best: 35 }, 'hoplit']],
  ['C-T2: Fortschritt bei Bestwert 35, aktuell 2 → noch 58 bis Enomotarch',
    (({ rank, next, remaining }) => [rank.id, next.id, remaining])(rankProgress(35, 2)), ['hoplit', 'enomotarch', 58]],
  ['C-T3: vor der Korrektur Bestwert 31 → Hoplit',
    [battle([CT3_A, CT3_B], CT3_BEFORE, '2026-12-03').best, rankAt(31)], [31, 'hoplit']],
  ['C-T3: nach der Korrektur Bestwert 20 → Aspidophoros',
    battle([CT3_A, CT3_B], CT3_AFTER, '2026-12-03'), { current: 10, best: 20 }],
  ['C-T3: gewählter Hoplit-Skin fällt auf Aspidophoros zurück, Wahl bleibt gespeichert',
    (() => { const choice = { ...DEFAULT_AVATAR, outfit: 'hoplit' };
      return [resolveAvatar(choice, 20).outfit, choice.outfit, resolveAvatar(choice, 31).outfit]; })(),
    ['aspidophoros', 'hoplit', 'hoplit']],
  ['C-T4: gelungene Rettung (T4a) → „Mit dem Schild“',
    calculateBadges([DUO], done(T4A_DAYS), '2026-12-18', 0).schild, true],
  ['C-T4: gescheiterte Rettung (T4b) → kein Abzeichen',
    calculateBadges([DUO], done(T4B_DAYS), '2026-12-20', 0).schild, false],
  ['C-T4: Rettung läuft noch (T3, So 13.12.) → noch kein Abzeichen',
    calculateBadges([DUO], done(T3_DAYS), '2026-12-13', 0).schild, false],
  ['C-T5: leerer Speicher → Pais, Grundfigur 1, Umhang Rot',
    (() => { const p = calculateProgress(DEFAULT_HABITS, {}, '2026-12-06');
      const a = resolveAvatar(cleanAvatar(undefined), p.battle.best, p.badges);
      return [p.battle.best, p.progress.rank.id, a.figure, a.cloak, a.outfit]; })(),
    [0, 'pais', 1, 'rot', 'pais']],
  ['C-T5: ohne Gewohnheiten → Serie 0, Bestwert 0, nichts offen',
    calculateBattleDays([], {}, '2026-12-06'), { days: {}, current: 0, best: 0, openToday: 0, dueToday: 0 }],
  ['C-T7: Bestwert 20 → Pais bis Aspidophoros frei, ab Hoplit gesperrt',
    ranksWithStatus(20).map((r) => r.unlocked), [true, true, true, true, false, false, false, false, false]],
  ['C-T7: Hinweis bei Hoplit → „ab 30 Kampftagen“', unlockHint(RANKS[4]), 'ab 30 Kampftagen'],
  ['C-T8: A ohne Joker verpasst → Serie 0, Bestwert 10 (07.–16.12.)',
    battle(ABC, CT8, '2026-12-18'), { current: 0, best: 10 }],
  ['C-T8: B und C laufen weiter (Streak 11), A hat Streak 0',
    ABC.map((h) => calculateStreak(h, CT8, '2026-12-18').streak), [0, 11, 11]],
  ['C-T8: Tageszustände 16.12. Kampftag (Joker), 17.12. Bruch, 18.12. offen',
    pick(calculateBattleDays(ABC, CT8, '2026-12-18').days, ['2026-12-16', '2026-12-17', '2026-12-18']),
    { '2026-12-16': 'battle', '2026-12-17': 'broken', '2026-12-18': 'open' }],
  ['C-T9: Tag 11 durch Joker gedeckt → Serie 11',
    battle(ABC, CT9, '2026-12-18'), { current: 11, best: 11 }],
  ['C-T10: A 5 Tage pausiert, Rest erledigt → Serie 10',
    battle([CT10_A, HB, HC], CT10, '2026-12-16'), { current: 10, best: 10 }],
  ['C-T10: nur Mo/Mi/Fr-Gewohnheit: Sa/So und Di neutral, Serie 4',
    (() => { const r = calculateBattleDays([MWF], done(['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14'], 'sport'), '2026-12-15');
      return [r.current, r.days['2026-12-12'], r.days['2026-12-13'], r.days['2026-12-15']]; })(),
    [4, 'neutral', 'neutral', 'neutral']],
  ['C-T10: alle Gewohnheiten archiviert → Tag neutral, Serie läuft weiter',
    (() => { const arch = [{ from: '2026-12-09', to: '2026-12-09' }];
      const habits = ABC.map((h) => ({ ...h, archived: arch }));
      const all = range('2026-12-07', '2026-12-10');
      const r = calculateBattleDays(habits, doneMap({ a: all, b: all, c: all }), '2026-12-10');
      return [r.current, r.days['2026-12-09']]; })(),
    [3, 'neutral']],
  ['C-T11: heute B noch offen → Serie unverändert 6, 1 offen',
    (() => { const r = calculateBattleDays(ABC,
      doneMap({ a: range('2026-12-07', '2026-12-13'), b: range('2026-12-07', '2026-12-12'), c: range('2026-12-07', '2026-12-13') }), '2026-12-13');
      return [r.current, r.best, r.days['2026-12-13'], r.openToday, r.dueToday]; })(),
    [6, 6, 'open', 1, 3]],
  ['C-T11: heute alles erledigt → Serie 7, nichts offen',
    (() => { const all = range('2026-12-07', '2026-12-13');
      const r = calculateBattleDays(ABC, doneMap({ a: all, b: all, c: all }), '2026-12-13');
      return [r.current, r.days['2026-12-13'], r.openToday]; })(),
    [7, 'battle', 0]],
  ['C-T14: Rettung läuft (Do 17.12.) → 11.12. Bruch, Serie 6',
    (() => { const r = calculateBattleDays([DUO, HB, HC], CT14([...T3_DAYS, ...range('2026-12-14', '2026-12-17')], '2026-12-17'), '2026-12-17');
      return [r.days['2026-12-11'], r.current, r.best]; })(),
    ['broken', 6, 6]],
  ['C-T14: Rettung gelungen (Fr 18.12.) → 11.12. Kampftag, Serie 12',
    (() => { const r = calculateBattleDays([DUO, HB, HC], CT14(T4A_DAYS, '2026-12-18'), '2026-12-18');
      return [r.days['2026-12-11'], r.current, r.best]; })(),
    ['battle', 12, 12]],
  ['C-T15: Rettung gescheitert (T4b) → 11.12. bleibt Bruch, Serie 9',
    (() => { const r = calculateBattleDays([DUO, HB, HC], CT14(T4B_DAYS, '2026-12-20'), '2026-12-20');
      return [r.days['2026-12-11'], r.current, r.best]; })(),
    ['broken', 9, 9]],
  ['C-T16: Wochenziel verfehlt, tägliche erledigt → Serie unberührt 9',
    battle([DUO, KRAFT], mergeEntries(done(range('2026-12-07', '2026-12-15')), done(['2026-12-07'], 'kraft')), '2026-12-15'),
    { current: 9, best: 9 }],
  ['C-T17: neue Gewohnheit heute angelegt, offen → kein Bruch, Serie 3',
    (() => { const n = { ...HB, startDate: '2026-12-10' };
      const r = calculateBattleDays([DUO, n], done(range('2026-12-07', '2026-12-10')), '2026-12-10');
      return [r.current, r.days['2026-12-10']]; })(),
    [3, 'open']],
  ['C-T17: am nächsten Tag ist der Starttag verpasst → Bruch (Joker schützt Streak 0 nicht)',
    (() => { const n = { ...HB, startDate: '2026-12-10' };
      const r = calculateBattleDays([DUO, n], done(range('2026-12-07', '2026-12-10')), '2026-12-11');
      return [r.current, r.best, r.days['2026-12-10']]; })(),
    [0, 3, 'broken']],
  ['C-T18: Woche 07.–13.12. alles erledigt, Stand Mo 14. → Olivenkranz',
    calculateBadges([DUO, MWF], mergeEntries(done(range('2026-12-07', '2026-12-13')), done(['2026-12-07', '2026-12-09', '2026-12-11'], 'sport')), '2026-12-14', 0).kranz, true],
  ['C-T18: Woche mit Joker-Tag (T2) → kein Olivenkranz',
    calculateBadges([DUO], done(T2_DAYS), '2026-12-14', 0).kranz, false],
  ['C-T18: Woche noch nicht vorbei (So 13.) → noch kein Olivenkranz',
    calculateBadges([DUO], done(range('2026-12-07', '2026-12-13')), '2026-12-13', 0).kranz, false],
  ['C-T19: 30 Tage in Folge erledigt → Eisenbarren',
    calculateBadges([T5_HABIT], done(range('2026-11-02', '2026-12-01')), '2026-12-02', 0).eisen, true],
  ['C-T19: 29 Tage, dann Joker-Tag → kein Eisenbarren',
    calculateBadges([T5_HABIT], done(range('2026-11-02', '2026-11-30')), '2026-12-02', 0).eisen, false],
  ['C-T20: 4 Wochen Kraft 3/3 und Ausdauer 2/2 → Gymnasion',
    calculateBadges([KRAFT, AUSDAUER], gymEntries(WEEKS4), '2027-01-03', 0).gymnasion, true],
  ['C-T20: 3 Wochen, dann Ausdauer 1/2 → kein Gymnasion',
    calculateBadges([KRAFT, AUSDAUER], gymEntries(WEEKS4, 1), '2027-01-04', 0).gymnasion, false],
  ['C-T20: Woche mit Archivtagen dazwischen ist neutral → Gymnasion',
    (() => { const arch = [{ from: '2026-12-21', to: '2026-12-27' }];
      const weeks = ['2026-12-07', '2026-12-14', '2026-12-28', '2027-01-04'];
      return calculateBadges([{ ...KRAFT, archived: arch }, AUSDAUER], gymEntries(weeks), '2027-01-10', 0).gymnasion; })(),
    true],
  ['C-T21: Bestwert 299 → kein „Die 300“, Bestwert 300 → Abzeichen und Sonderhelm',
    [calculateBadges([], {}, '2026-12-06', 299).dreihundert, calculateBadges([], {}, '2026-12-06', 300).dreihundert,
      resolveAvatar({ helmet: 'dreihundert' }, 299, { dreihundert: false }).helmet,
      resolveAvatar({ helmet: 'dreihundert' }, 300, { dreihundert: true }).helmet],
    [false, true, 'standard', 'dreihundert']],
  ['C-T24 (Vorbereitung): unbekannte Avatar-Werte → Standard',
    cleanAvatar({ figure: 7, cloak: 'grün', outfit: 'koenig', shieldSign: 3, helmet: null }), DEFAULT_AVATAR],
  ['C1: Notizen ändern die Kampfserie nicht',
    battle([DUO], withNote(dataOf([DUO], done(T3_DAYS)), '2026-12-11', 'duolingo', 'x').entries, '2026-12-13'),
    battle([DUO], done(T3_DAYS), '2026-12-13')],
];

for (const [name, actual, expected] of rankCases) showCase(name, actual, expected);

// ---------- Etappe C2: Speicher v4, Backup-Format 4, Anzeige-Zustand ----------
// So stand die Wahl bis Etappe E im Speicher (ohne Aussehen)
const OLD_AVATAR = { figure: 2, cloak: 'purpur', outfit: 'doryphoros', shieldSign: 'keule', helmet: 'standard' };
const MY_AVATAR = { ...OLD_AVATAR, helmetOn: false, body: 'frau', skin: 'oliv', hair: 'zopf', hairColor: 'rot', beard: 'voll', garment: 'blau' };
const AVATAR_DATA = { ...BACKUP_DATA, avatar: MY_AVATAR };
const AVATAR_TEXT = buildExportText(AVATAR_DATA, BACKUP_NOW);
const V3_BACKUP_TEXT = JSON.stringify({
  app: 'agoge', formatVersion: 3, exportedAt: '2026-12-06T16:00:00',
  data: { version: 3, userId: 'owner', habits: BACKUP_DATA.habits, entries: BACKUP_DATA.entries, notes: NOTES },
});
const avatarBackup = (avatar) => backupWith({ data: { ...BACKUP_DATA, avatar } });
const V3_STORE = JSON.parse(V3_STORE_TEXT);

const storageCases = [
  ['C-T6: gewählter Skin ist nach Export und Import wieder da',
    importIntoEmptyApp(AVATAR_TEXT).loaded.avatar, MY_AVATAR],
  ['C-T6: … Streaks, Joker und Kalendertage unverändert',
    fingerprint(importIntoEmptyApp(AVATAR_TEXT).loaded), fingerprint(BACKUP_DATA)],
  ['C-T6: Backup Format 3 (mit Notizen) → Standard-Skin, Notizen ohne Verlust',
    (({ ok, migrated, data }) => [ok, migrated, data.version, data.avatar, data.notes])(parseImport(V3_BACKUP_TEXT)),
    [true, true, 6, DEFAULT_AVATAR, NOTES]],
  ['C-T6: Backup Format 3 → gleiche Streaks, Joker und Kalendertage',
    fingerprint(parseImport(V3_BACKUP_TEXT).data), fingerprint(BACKUP_DATA)],
  ['C-T6: Backup Format 2 und 1 → Standard-Skin',
    [parseImport(V2_BACKUP_TEXT).data.avatar, parseImport(V1_BACKUP_TEXT).data.avatar], [DEFAULT_AVATAR, DEFAULT_AVATAR]],

  ['C-T22: App-Start mit Speicher v3 → Version 6, gleiche Daten und Notizen, Standard-Skin',
    loadData(fakeStore({ [V3_KEY]: V3_STORE_TEXT })),
    { ...V3_STORE, version: 6, avatar: DEFAULT_AVATAR }],
  ['C-T22: … gleiche Streaks, Joker und Kalendertage',
    fingerprint(loadData(fakeStore({ [V3_KEY]: V3_STORE_TEXT }))), fingerprint(V3_STORE)],
  ['C-T22: … v3 Zeichen für Zeichen unverändert, v6 geschrieben, zweiter Start ändert nichts',
    (() => {
      const store = fakeStore({ [V3_KEY]: V3_STORE_TEXT, [V2_KEY]: V2_STORE_TEXT, [LEGACY_KEY]: V1_STORE_TEXT });
      const first = loadData(store);
      const textAfterFirst = store.items[STORAGE_KEY];
      const second = loadData(store);
      return [store.items[V3_KEY] === V3_STORE_TEXT, store.items[V2_KEY] === V2_STORE_TEXT,
        store.items[LEGACY_KEY] === V1_STORE_TEXT, JSON.parse(textAfterFirst).version,
        store.items[STORAGE_KEY] === textAfterFirst, JSON.stringify(first) === JSON.stringify(second)];
    })(), [true, true, true, 6, true, true]],
  ['C-T22: v3 hat Vorrang vor v2 und v1 (Notiz aus v3 ist da)',
    loadData(fakeStore({ [V3_KEY]: V3_STORE_TEXT, [V2_KEY]: V2_STORE_TEXT, [LEGACY_KEY]: V1_STORE_TEXT })).notes,
    V3_STORE.notes],
  ['C-T22: v6 vorhanden → v3 wird nicht erneut übernommen, Skin bleibt',
    loadData(fakeStore({ [STORAGE_KEY]: JSON.stringify(AVATAR_DATA), [V3_KEY]: V3_STORE_TEXT })).avatar, MY_AVATAR],
  ['C-T22: kein Speicher v3 und v2, nur v1 → Version 6 mit Standard-Skin',
    (({ version, avatar }) => [version, avatar])(startWithV1().loaded), [6, DEFAULT_AVATAR]],

  ['C-T24: Backup Format 4 mit unbekannten Skin-Werten → angenommen, Standard-Skin, Daten unverändert',
    (({ ok, data }) => [ok, data.avatar, fingerprint(data)])(parseImport(avatarBackup({ figure: 7, cloak: 'grün', outfit: 'koenig' }))),
    [true, DEFAULT_AVATAR, fingerprint(BACKUP_DATA)]],
  ['C-T24: Backup Format 4 ohne Skin bzw. Skin als Liste → Standard-Skin',
    [parseImport(avatarBackup(undefined)).data.avatar, parseImport(avatarBackup([1, 2])).data.avatar],
    [DEFAULT_AVATAR, DEFAULT_AVATAR]],
  ['C-T24: nur ein Teil gültig (Figur 3) → Figur 3 (seit Etappe F mit ihrem Aussehen), Rest Standard',
    parseImport(avatarBackup({ figure: 3, cloak: 'blau' })).data.avatar, { ...DEFAULT_AVATAR, figure: 3, ...FIGURE_LOOKS[3] }],
  ['C2: Speicher v6 mit kaputtem oder fehlendem Skin → Daten bleiben, Standard-Skin, nichts als defekt abgelegt',
    (() => {
      const broken = fakeStore({ [STORAGE_KEY]: JSON.stringify({ ...AVATAR_DATA, avatar: { figure: 9 } }) });
      const missing = fakeStore({ [STORAGE_KEY]: JSON.stringify({ ...AVATAR_DATA, avatar: undefined }) });
      const a = loadData(broken);
      const b = loadData(missing);
      return [a.avatar, b.avatar, a.entries === undefined ? null : Object.keys(a.entries).length,
        broken.getItem(BROKEN_KEY), missing.getItem(BROKEN_KEY)];
    })(), [DEFAULT_AVATAR, DEFAULT_AVATAR, Object.keys(BACKUP_DATA.entries).length, null, null]],
  ['C2: Skin ändern behält die übrigen Werte, Unbekanntes wird Standard',
    (() => {
      const data = dataOf([DUO], {});
      setAvatar(data, { figure: 3 });
      setAvatar(data, { cloak: 'ocker' });
      const afterGood = { ...data.avatar };
      setAvatar(data, { shieldSign: 'drache' });
      return [afterGood, data.avatar.shieldSign];
    })(), [{ ...DEFAULT_AVATAR, figure: 3, cloak: 'ocker' }, 'lambda']],
  ['C2: neue und leere Daten haben den Standard-Skin',
    [emptyData().avatar, defaultData().avatar, emptyData().version], [DEFAULT_AVATAR, DEFAULT_AVATAR, 6]],

  ['C2: Anzeige-Zustand leer → nichts gezeigt; speichern und wieder laden',
    (() => {
      const store = fakeStore();
      const empty = loadUiState(store);
      saveUiState({ celebratedDay: '2026-12-13', seenRank: 'hoplit' }, store);
      return [empty, loadUiState(store)];
    })(), [{ celebratedDay: null, seenRank: null, lastBackupDay: null, backupSnoozedUntil: null, ...NO_TODAY_UI },
      { celebratedDay: '2026-12-13', seenRank: 'hoplit', lastBackupDay: null, backupSnoozedUntil: null, ...NO_TODAY_UI }]],
  ['C2: Anzeige-Zustand unlesbar → nichts gezeigt',
    loadUiState(fakeStore({ [UI_KEY]: 'kaputt{' })),
    { celebratedDay: null, seenRank: null, lastBackupDay: null, backupSnoozedUntil: null, ...NO_TODAY_UI }],
  ['C2: Anzeige-Zustand steht nicht im Backup, Import lässt ihn unverändert',
    (() => {
      const store = fakeStore({ [UI_KEY]: '{"celebratedDay":"2026-12-13","seenRank":"pais"}' });
      replaceAllData(parseImport(AVATAR_TEXT).data, store);
      return [AVATAR_TEXT.includes('celebratedDay'), store.items[UI_KEY]];
    })(), [false, '{"celebratedDay":"2026-12-13","seenRank":"pais"}']],
];

for (const [name, actual, expected] of storageCases) showCase(name, actual, expected);

// ---------- Etappe J: Stand in den Einstellungen ----------
(() => {
  const active = Array.from({ length: 8 }, (_, i) => ({ ...DUO, id: `a${i}`, startDate: '2026-12-01' }));
  const old = { ...DUO, id: 'alt', startDate: '2026-12-01', archived: [{ from: '2026-12-10', to: null }] };
  const today = '2026-12-19';
  showCase('J-T5: 8 aktive, 1 archivierte; Backup vor 3 Tagen',
    [habitCountText([...active, old]), backupAgeText('2026-12-16', today)], ['8 aktiv, 1 archiviert', 'vor 3 Tagen']);
  showCase('J-T5: heute, gestern, Uhr zurückgestellt; nur aktive',
    [backupAgeText(today, today), backupAgeText('2026-12-18', today), backupAgeText('2026-12-20', today), habitCountText(active)],
    ['heute', 'gestern', 'am 20.12.2026', '8 aktiv']);
  showCase('J-T6: keine Gewohnheit, kein Backup bekannt',
    [habitCountText([]), backupAgeText(null, today), backupIsDue([], null, today)],
    ['noch keine', 'noch kein Backup bekannt', false]);
  showCase('J-T7: Backup vor 29 Tagen normal, vor 30 Tagen fällig',
    [backupIsDue(active, '2026-11-20', today), backupIsDue(active, '2026-11-19', today)], [false, true]);
})();

// ---------- Etappe G1: Backup-Hinweis ----------
const G_TODAY = '2026-12-19';
const G_HABITS = [{ ...DUO, startDate: '2026-12-12' }, { ...DUO, id: 'b', startDate: '2026-12-05' }];
// [Text in "Daten", erscheint der Hinweis?]
function backupState(last, today = G_TODAY, snoozed = null, habits = G_HABITS) {
  return [lastBackupText(last, today), backupReminderText(habits, last, snoozed, today) !== ''];
}

const backupHintCases = [
  ['G-T1: letztes Backup vor 29 Tagen → kein Hinweis',
    backupState('2026-11-20'), ['Letztes Backup: 20.11.2026 (vor 29 Tagen).', false]],
  ['G-T2: letztes Backup vor 30 Tagen → Hinweis',
    [...backupState('2026-11-19'), backupReminderText(G_HABITS, '2026-11-19', null, G_TODAY)],
    ['Letztes Backup: 19.11.2026 (vor 30 Tagen).', true, 'Dein letztes Backup ist 30 Tage her.']],
  ['G-T3: Export heute → „heute“, Hinweis erst wieder ab 18.01.2027',
    [backupState(G_TODAY), backupState(G_TODAY, '2027-01-17')[1], backupState(G_TODAY, '2027-01-18')[1]],
    [['Letztes Backup: 19.12.2026 (heute).', false], false, true]],
  ['G-T5: „Später“ → bis 25.12. ausgeblendet, ab 26.12. wieder da',
    (() => {
      const until = addDays(G_TODAY, BACKUP_SNOOZE_DAYS);
      return [G_TODAY, '2026-12-25', '2026-12-26'].map((day) => backupState('2026-11-19', day, until)[1]);
    })(), [false, false, true]],
  ['G-T6: kein Backup bekannt → zählt ab dem frühesten Start (05.12.), Hinweis ab 04.01.2027',
    [backupState(null), backupState(null, '2027-01-03')[1], backupState(null, '2027-01-04')[1]],
    [['Noch kein Backup bekannt.', false], false, true]],
  ['G-T7: keine Gewohnheiten, kein Backup → kein Hinweis',
    backupState(null, '2027-12-19', null, []), ['Noch kein Backup bekannt.', false]],
  ['G-T8: Import einer Datei vom 10.11. → gilt als letztes Backup, Hinweis',
    (() => {
      const text = buildExportText(emptyData(), new Date(2026, 10, 10, 20, 15));
      const day = backupDayOfImport(parseImport(text).exportedAt, G_TODAY);
      return [day, ...backupState(day)];
    })(), ['2026-11-10', 'Letztes Backup: 10.11.2026 (vor 39 Tagen).', true]],
  ['G-T9: Import ohne gültiges Exportdatum (fehlt, Unsinn, 31.02., Zukunft) → kein neues Datum',
    [null, 'gestern', '2026-02-31T10:00:00', '2026-12-20T10:00:00'].map((at) => backupDayOfImport(at, G_TODAY)),
    [null, null, null, null]],
  ['G-T10: alter Anzeige-Zustand ohne Backup-Angaben → alte Werte bleiben',
    loadUiState(fakeStore({ [UI_KEY]: '{"celebratedDay":"2026-12-13","seenRank":"pais"}' })),
    { celebratedDay: '2026-12-13', seenRank: 'pais', lastBackupDay: null, backupSnoozedUntil: null, ...NO_TODAY_UI }],
  ['G-T10: kaputte Backup-Angaben → nur diese werden verworfen',
    loadUiState(fakeStore({ [UI_KEY]: '{"seenRank":"pais","lastBackupDay":"2026-02-31","backupSnoozedUntil":7}' })),
    { celebratedDay: null, seenRank: 'pais', lastBackupDay: null, backupSnoozedUntil: null, ...NO_TODAY_UI }],
  ['G1: Backup-Angaben speichern und wieder laden',
    (() => {
      const store = fakeStore();
      const state = { celebratedDay: null, seenRank: null, lastBackupDay: G_TODAY, backupSnoozedUntil: '2026-12-26' };
      saveUiState(state, store);
      return loadUiState(store);
    })(), { celebratedDay: null, seenRank: null, lastBackupDay: G_TODAY, backupSnoozedUntil: '2026-12-26', ...NO_TODAY_UI }],
  ['G-T11: gestern exportiert → „gestern“ (Kalendertage, nicht Stunden)',
    backupState(dateKey(new Date(2026, 11, 18, 23, 50)), dateKey(new Date(2026, 11, 19, 0, 10))),
    ['Letztes Backup: 18.12.2026 (gestern).', false]],
  ['G1: Geräteuhr zurückgestellt (Backup in der Zukunft) → nur das Datum, kein Hinweis',
    backupState('2026-12-25'), ['Letztes Backup: 25.12.2026.', false]],
];

for (const [name, actual, expected] of backupHintCases) showCase(name, actual, expected);

// ---------- Etappe C3: Avatar-Zeichnung ----------
// Ebenen, die im SVG-Text tatsächlich vorkommen (in dieser Reihenfolge)
const svgLayers = (svg) => [...svg.matchAll(/data-layer="([a-z]+)"/g)].map((m) => m[1]);
const avatarAt = (best, choice = {}, badges = {}) => resolveAvatar(choice, best, badges);
const BASE_LAYERS = ['hintergrund', 'koerper', 'kopf'];
const RANK_LAYERS = {
  pais: BASE_LAYERS,
  paidiskos: [...BASE_LAYERS, 'stab'],
  doryphoros: [...BASE_LAYERS, 'speer'],
  aspidophoros: [...BASE_LAYERS, 'speer', 'schild'],
  hoplit: ['hintergrund', 'umhang', 'koerper', 'kopf', 'helm', 'speer', 'schild'],
  enomotarch: ['hintergrund', 'umhang', 'koerper', 'kopf', 'busch', 'helm', 'speer', 'schild'],
  pentekonter: ['hintergrund', 'umhang', 'koerper', 'beinschienen', 'kopf', 'busch', 'helm', 'speer', 'schild'],
  lochagos: ['hintergrund', 'umhang', 'koerper', 'beinschienen', 'panzer', 'kopf', 'busch', 'helm', 'speer', 'schild'],
  polemarch: ['hintergrund', 'feldherrnumhang', 'koerper', 'beinschienen', 'panzer', 'gold', 'kopf', 'busch', 'helm', 'speer', 'schild'],
};

const avatarCases = [
  ...RANKS.map((rank) => [`C-T29: ${rank.name} (Bestwert ${rank.min}) → Ebenen ${RANK_LAYERS[rank.id].join(', ')}`,
    [avatarLayers(avatarAt(rank.min)), svgLayers(buildAvatarSvg(avatarAt(rank.min)))],
    [RANK_LAYERS[rank.id], RANK_LAYERS[rank.id]]]),
  ['C-T29: Schwelle − 1 zeigt noch die Ausstattung des Rangs davor',
    RANKS.slice(1).every((rank, i) => JSON.stringify(avatarLayers(avatarAt(rank.min - 1)))
      === JSON.stringify(RANK_LAYERS[RANKS[i].id])), true],
  ['C-T29/C-T3: gewählter Hoplit bei Bestwert 20 → ohne Helm und Umhang (Aspidophoros)',
    svgLayers(buildAvatarSvg(avatarAt(20, { outfit: 'hoplit' }))), RANK_LAYERS.aspidophoros],
  ['C-T29: niedrigere Ausstattung wählbar (Bestwert 200, Wahl Doryphoros)',
    avatarLayers(avatarAt(200, { outfit: 'doryphoros' })), RANK_LAYERS.doryphoros],
  ['C-T29: Umhangfarbe färbt schon bei Pais den Saum (Purpur)',
    buildAvatarSvg(avatarAt(0, { cloak: 'purpur' })).includes(CLOAK_COLORS.purpur), true],
  ['C-T29: drei Schildzeichen, Λ als Standard',
    (() => {
      const svgs = SHIELD_SIGNS.map((shieldSign) => buildAvatarSvg(avatarAt(14, { shieldSign })));
      return [new Set(svgs).size, buildAvatarSvg(avatarAt(14)).includes('M31 104 L40 80 L49 104')];
    })(), [3, true]],
  ['C-T29: Schildzeichen ohne Schild (Pais) unsichtbar',
    buildAvatarSvg(avatarAt(0, { shieldSign: 'rosette' })) === buildAvatarSvg(avatarAt(0)), true],
  ['C-T29: Sonderhelm nur mit „Die 300“',
    [buildAvatarSvg(avatarAt(299, { helmet: 'dreihundert' }, { dreihundert: false })).includes(AVATAR_COLORS.darkBronze),
      buildAvatarSvg(avatarAt(300, { helmet: 'dreihundert' }, { dreihundert: true })).includes(AVATAR_COLORS.darkBronze)],
    [false, true]],
  ['C-T29: Gold erst beim Polemarch',
    [buildAvatarSvg(avatarAt(364)).includes(AVATAR_COLORS.gold), buildAvatarSvg(avatarAt(365)).includes(AVATAR_COLORS.gold)],
    [false, true]],
  ['C-T29: Abzeichen-Reihe nur mit showBadges und mindestens einem Abzeichen',
    [svgLayers(buildAvatarSvg(avatarAt(0), { badges: { schild: true } })).includes('abzeichen'),
      svgLayers(buildAvatarSvg(avatarAt(0), { showBadges: true })).includes('abzeichen'),
      svgLayers(buildAvatarSvg(avatarAt(0), { showBadges: true, badges: { schild: true } })).includes('abzeichen')],
    [false, false, true]],
  ['C-T29: Größe 48 → 48 × 64 Punkte, Beschriftung für VoiceOver',
    (() => { const svg = buildAvatarSvg(avatarAt(30), { size: 48 });
      return [svg.includes('width="48" height="64"'), svg.includes('aria-label="Avatar: Hoplit"')]; })(),
    [true, true]],
  ['C-T29: gleiche Eingabe → gleiches Bild; kaputte Wahl → Standardbild',
    [buildAvatarSvg(avatarAt(60)) === buildAvatarSvg(avatarAt(60)),
      buildAvatarSvg(avatarAt(0, { figure: 9, cloak: 'grün' })) === buildAvatarSvg(avatarAt(0))],
    [true, true]],
];

for (const [name, actual, expected] of avatarCases) showCase(name, actual, expected);

// ---------- Etappe F: neue Zeichnung, Aussehen ----------
const lookAt = (best, look = {}, choice = {}, badges = {}) =>
  resolveAvatar({ ...choice, ...look }, best, badges);
const withoutLayers = (layers, ...names) => layers.filter((layer) => !names.includes(layer));
// Alle Kombinationen des Aussehens
const ALL_LOOKS = Object.entries(LOOK_VALUES).reduce((looks, [key, values]) =>
  looks.flatMap((look) => values.map((value) => ({ ...look, [key]: value }))), [{}]);
const bothPictures = (look) => buildAvatarSvg(look) + buildPortraitSvg(look);

const lookCases = [
  ...RANKS.map((rank) => [`F-T3: ${rank.name} → Ausrüstung in Figur und Porträt`,
    [svgLayers(buildAvatarSvg(lookAt(rank.min))), svgLayers(buildPortraitSvg(lookAt(rank.min)))],
    [RANK_LAYERS[rank.id], withoutLayers(RANK_LAYERS[rank.id], 'beinschienen')]]),
  ['F-T4: Frau → Bart-Auswahl ohne Wirkung; beim Mann vier verschiedene Bärte',
    ['frau', 'mann'].map((body) => new Set(LOOK_VALUES.beard.map((beard) => bothPictures(lookAt(0, { body, beard })))).size), [1, 4]],
  ['F-T5: Helm „ab“ → Helm und Busch weg, übrige Ausrüstung bleibt, Frisur sichtbar',
    (() => { const off = (hair) => buildAvatarSvg(lookAt(365, { helmetOn: false, hair }));
      return [svgLayers(off('kurz')), off('kurz') !== off('glatze')]; })(),
    [withoutLayers(RANK_LAYERS.polemarch, 'helm', 'busch'), true]],
  ['F-T5: vor dem Hoplit macht „Helm auf/ab“ keinen Unterschied',
    bothPictures(lookAt(14, { helmetOn: false })) === bothPictures(lookAt(14)), true],
  ['F-T6: unter dem Helm keine Stirnhaare und kein Dutt (kurz, Locken, hochgesteckt, Glatze gleich)',
    new Set(['kurz', 'locken', 'hochgesteckt', 'glatze'].map((hair) => bothPictures(lookAt(60, { hair })))).size, 1],
  ['F: jede Auswahl ändert Figur und Porträt',
    Object.entries(LOOK_VALUES).map(([key, values]) => [buildAvatarSvg, buildPortraitSvg]
      .every((build) => new Set(values.map((value) => build(lookAt(0, { [key]: value })))).size === values.length)),
    [true, true, true, true, true, true]],
  ['F: alle 5760 Kombinationen lassen sich zeichnen, ohne fehlende Werte',
    [ALL_LOOKS.length, ALL_LOOKS.every((look) => !/undefined|NaN|null/.test(bothPictures(lookAt(365, { ...look, helmetOn: false }))))],
    [5760, true]],
  ['F: Sonderhelm, Umhangfarben und Schildzeichen wirken in Figur und Porträt',
    [buildAvatarSvg, buildPortraitSvg].map((build) => [
      build(lookAt(300, {}, { helmet: 'dreihundert' }, { dreihundert: true })) !== build(lookAt(300)),
      new Set(CLOAKS.map((cloak) => build(lookAt(0, {}, { cloak })))).size,
      new Set(SHIELD_SIGNS.map((shieldSign) => build(lookAt(14, {}, { shieldSign })))).size]),
    [[true, 3, 3], [true, 3, 3]]],
  ['F: jeder Wert hat Farben bzw. eine Bezeichnung',
    [Object.keys(SKINS), Object.keys(HAIRS), Object.keys(GARMENTS), ...Object.values(LOOK_LABELS).map((labels) => Object.keys(labels))],
    [LOOK_VALUES.skin, LOOK_VALUES.hairColor, LOOK_VALUES.garment, ...Object.values(LOOK_VALUES)]],
  ['F-T1: alte Figuren 1, 2, 3 → Mann mit kurzem Bart, mit langem Haar und Vollbart, mit Locken ohne Bart',
    FIGURES.map((figure) => { const a = cleanAvatar({ figure }); return [a.body, a.hair, a.beard, a.helmetOn]; }),
    [['mann', 'kurz', 'kurz', true], ['mann', 'lang', 'voll', true], ['mann', 'locken', 'keiner', true]]],
  ['F-T1: App-Start mit alter Wahl → Wahl bleibt, Aussehen ergänzt; Haken, Streaks und Rang gleich',
    (() => { const before = { ...AVATAR_DATA, avatar: OLD_AVATAR };
      const d = loadData(fakeStore({ [STORAGE_KEY]: JSON.stringify(before) }));
      return [d.avatar, fingerprint(d), JSON.stringify(d.entries) === JSON.stringify(before.entries)]; })(),
    [{ ...OLD_AVATAR, helmetOn: true, ...FIGURE_LOOKS[2] }, fingerprint(AVATAR_DATA), true]],
  ['F-T2: Aussehen wählen, speichern, neu laden → Wahl bleibt',
    (() => { const store = fakeStore(); const d = dataOf([DUO], {});
      for (const key of Object.keys(LOOK_VALUES)) setAvatar(d, { [key]: MY_AVATAR[key] });
      setAvatar(d, { helmetOn: false });
      saveData(d, store);
      return loadData(store).avatar; })(), { ...DEFAULT_AVATAR, helmetOn: false, ...Object.fromEntries(Object.keys(LOOK_VALUES).map((key) => [key, MY_AVATAR[key]])) }],
  ['F-T4: Frau → keine Bart-Auswahl; zurück zum Mann → alter Bart wieder da',
    (() => { const d = dataOf([DUO], {});
      setAvatar(d, { beard: 'voll' }); setAvatar(d, { body: 'frau' });
      const asWoman = skinOptions(d.avatar, 0).beard.length;
      setAvatar(d, { body: 'mann' });
      return [asWoman, skinOptions(d.avatar, 0).beard.filter((o) => o.active).map((o) => o.value)]; })(), [0, ['voll']]],
  ['F-T5: „Helm auf/ab“ erst ab Hoplit wählbar',
    [29, 30].map((best) => { const [on] = skinOptions(DEFAULT_AVATAR, best).helmetOn; return [on.enabled, on.lockedHint]; }),
    [[false, 'ab Hoplit'], [true, null]]],
  ['F-T7: Backup mit neuem Aussehen hin und zurück; altes Backup → Aussehen der alten Figur',
    [importIntoEmptyApp(AVATAR_TEXT).loaded.avatar, parseImport(avatarBackup(OLD_AVATAR)).data.avatar],
    [MY_AVATAR, { ...OLD_AVATAR, helmetOn: true, ...FIGURE_LOOKS[2] }]],
  ['F-T8: unbekannte Werte im Backup → Standard, Daten bleiben',
    (({ ok, data }) => [ok, data.avatar, fingerprint(data)])(parseImport(avatarBackup({ body: 'drache', skin: 5, hair: null, beard: [], helmetOn: 'ja' }))),
    [true, DEFAULT_AVATAR, fingerprint(BACKUP_DATA)]],
  ['F: Porträt 48 × 64 Punkte mit Beschriftung; gleiche Eingabe → gleiches Bild',
    (() => { const svg = buildPortraitSvg(lookAt(30), { size: 48 });
      return [svg.includes('width="48" height="64"'), svg.includes('aria-label="Avatar: Hoplit"'), svg === buildPortraitSvg(lookAt(30), { size: 48 })]; })(),
    [true, true, true]],
];

for (const [name, actual, expected] of lookCases) showCase(name, actual, expected);

// ---------- Etappe C4: Startseite ----------
// Einen Antipper in der Heute-Liste nachspielen: Stand vorher, Haken umschalten, Stand nachher
function tapToday(data, habitId, today, celebratedDay) {
  const before = calculateBattleDays(data.habits, data.entries, today);
  toggleDone(data, today, habitId);
  const after = calculateBattleDays(data.habits, data.entries, today);
  return shouldCelebrate(before, after, today, celebratedDay);
}
const twoHabits = () => dataOf([HA, HB], doneMap({ a: range('2026-12-07', '2026-12-09'), b: range('2026-12-07', '2026-12-08') }));

const startCases = [
  ['C-T25: letzte Gewohnheit abhaken → Vollbild',
    tapToday(twoHabits(), 'b', '2026-12-09', null), true],
  ['C-T25: vorletzte Gewohnheit abhaken (noch eine offen) → kein Vollbild',
    (() => { const data = twoHabits(); toggleDone(data, '2026-12-09', 'a');
      return tapToday(data, 'a', '2026-12-09', null); })(), false],
  ['C-T25: zurücknehmen und neu setzen am selben Tag → kein zweites Mal',
    (() => {
      const data = twoHabits();
      const first = tapToday(data, 'b', '2026-12-09', null);
      const shown = first ? '2026-12-09' : null;
      const untick = tapToday(data, 'b', '2026-12-09', shown);
      const retick = tapToday(data, 'b', '2026-12-09', shown);
      return [first, untick, retick];
    })(), [true, false, false]],
  ['C-T25: nach Neuladen (gemerkter Tag aus agoge-ui) → kein zweites Mal',
    (() => {
      const store = fakeStore();
      saveUiState({ celebratedDay: '2026-12-09', seenRank: null }, store);
      const data = twoHabits();
      toggleDone(data, '2026-12-09', 'a'); // a zurücknehmen …
      return tapToday(data, 'a', '2026-12-09', loadUiState(store).celebratedDay); // … und neu setzen
    })(), false],
  ['C-T25: am nächsten Tag wieder möglich',
    (() => {
      const data = dataOf([HA, HB], doneMap({ a: range('2026-12-07', '2026-12-10'), b: range('2026-12-07', '2026-12-09') }));
      return tapToday(data, 'b', '2026-12-10', '2026-12-09');
    })(), true],
  ['C-T25: Wochenziel abhaken macht keinen Kampftag → kein Vollbild',
    (() => { const data = dataOf([DUO, KRAFT], done(range('2026-12-07', '2026-12-09')));
      return tapToday(data, 'kraft', '2026-12-09', null); })(), false],
  ['C-T26: Tag ohne fällige Gewohnheit → kein Hinweis, kein Vollbild',
    (() => {
      const data = dataOf([MWF], done(['2026-12-07'], 'sport'));
      const battle = calculateBattleDays(data.habits, data.entries, '2026-12-08');
      return [openHintText(battle), tapToday(data, 'sport', '2026-12-08', null)];
    })(), ['', false]],
  ['C-T27: erster Start mit Etappe C → Rang still merken, keine Meldung',
    rankAnnouncement(null, 'hoplit'), { announce: null, seenRank: 'hoplit' }],
  ['C-T27: neuer Rang → einmal melden',
    (() => { const first = rankAnnouncement('aspidophoros', 'hoplit');
      const again = rankAnnouncement(first.seenRank, 'hoplit');
      return [first.announce && first.announce.id, again.announce]; })(), ['hoplit', null]],
  ['C-T27: niedrigerer Rang (Korrektur oder Import) → keine Meldung, still merken',
    rankAnnouncement('hoplit', 'aspidophoros'), { announce: null, seenRank: 'aspidophoros' }],
  ['C-T27: Rang-Meldung nennt das neue Element',
    RANKS.every((rank) => typeof RANK_REWARDS[rank.id] === 'string' && RANK_REWARDS[rank.id] !== ''), true],
  ['C-T30: zwei offen → „Noch 2 offen für den Kampftag“',
    openHintText(calculateBattleDays(ABC, doneMap({ a: range('2026-12-07', '2026-12-09'), b: range('2026-12-07', '2026-12-08'),
      c: range('2026-12-07', '2026-12-08') }), '2026-12-09')), 'Noch 2 offen für den Kampftag'],
  ['C-T30: alles erledigt → kein Hinweis',
    openHintText(calculateBattleDays([DUO], done(range('2026-12-07', '2026-12-09')), '2026-12-09')), ''],
  ['C-T30: nur Wochenziele offen → kein Hinweis',
    openHintText(calculateBattleDays([DUO, KRAFT], done(range('2026-12-07', '2026-12-09')), '2026-12-09')), ''],
  ['C4: Spruch im Vollbild bleibt am selben Tag gleich, Folgetag anders, 12 Sprüche',
    [battleSayingForDay('2026-12-09') === battleSayingForDay('2026-12-09'),
      battleSayingForDay('2026-12-09') !== battleSayingForDay('2026-12-10'),
      new Set(range('2026-12-01', '2026-12-12').map(battleSayingForDay)).size],
    [true, true, 12]],
  ['C4: Helm-Icon mit Busch in der Umhangfarbe; Sonderhelm nur mit „Die 300“',
    [buildHelmetIcon(avatarAt(0, { cloak: 'ocker' })).includes(CLOAK_COLORS.ocker),
      buildHelmetIcon(avatarAt(300, { helmet: 'dreihundert' }, { dreihundert: true })).includes(AVATAR_COLORS.darkBronze),
      buildHelmetIcon(avatarAt(0, { helmet: 'dreihundert' })).includes(AVATAR_COLORS.darkBronze)],
    [true, true, false]],
];

for (const [name, actual, expected] of startCases) showCase(name, actual, expected);

// ---------- Etappe C5: Profil und Ränge ----------
const flags = (list, field) => list.map((option) => option[field]);

const profileCases = [
  ['C-T7: Ausstattung bei Bestwert 20 → Automatisch und Pais bis Aspidophoros wählbar, ab Hoplit gesperrt',
    flags(skinOptions(DEFAULT_AVATAR, 20).outfit, 'enabled'), [true, true, true, true, true, false, false, false, false, false]],
  ['C-T7: gesperrte Ausstattung Hoplit zeigt „ab 30 Kampftagen“',
    skinOptions(DEFAULT_AVATAR, 20).outfit.find((o) => o.value === 'hoplit').lockedHint, 'ab 30 Kampftagen'],
  ['C-T3: gewählter Hoplit bei Bestwert 20 → im Profil ist Aspidophoros aktiv',
    skinOptions({ outfit: 'hoplit' }, 20).outfit.filter((o) => o.active).map((o) => o.value), ['aspidophoros']],
  ['C5: Standard „Automatisch“ ist aktiv, kein Rang einzeln markiert',
    skinOptions(DEFAULT_AVATAR, 200).outfit.filter((o) => o.active).map((o) => o.value), [null]],
  ['C5: Schildzeichen erst ab Aspidophoros wählbar (13 / 14)',
    [flags(skinOptions(DEFAULT_AVATAR, 13).shieldSign, 'enabled'), flags(skinOptions(DEFAULT_AVATAR, 14).shieldSign, 'enabled'),
      skinOptions(DEFAULT_AVATAR, 13).shieldSign[0].lockedHint],
    [[false, false, false], [true, true, true], 'ab Aspidophoros']],
  ['C5: Sonderhelm nur mit „Die 300“; ohne bleibt „Standard“ aktiv',
    [flags(skinOptions({ helmet: 'dreihundert' }, 299, { dreihundert: false }).helmet, 'enabled'),
      flags(skinOptions({ helmet: 'dreihundert' }, 299, { dreihundert: false }).helmet, 'active'),
      flags(skinOptions({ helmet: 'dreihundert' }, 300, { dreihundert: true }).helmet, 'active')],
    [[true, false], [true, false], [false, true]]],
  ['C5: Frisur (seit Etappe F statt Grundfigur) und Umhangfarbe immer wählbar, aktive Wahl markiert',
    (() => { const o = skinOptions({ figure: 3, cloak: 'ocker' }, 0);
      return [flags(o.hair, 'enabled'), flags(o.hair, 'active'), flags(o.cloak, 'active')]; })(),
    [[true, true, true, true, true, true], [false, true, false, false, false, false], [false, false, true]]],
  ['C5: zurück auf „Automatisch“ speichert null',
    (() => { const data = dataOf([DUO], {}); setAvatar(data, { outfit: 'hoplit' }); setAvatar(data, { outfit: null });
      return data.avatar.outfit; })(), null],
  ['C5: Fortschrittsbalken: Serie 2 von 60 → 1/30; höchster Rang → voll',
    [progressShare(rankProgress(35, 2), 2), progressShare(rankProgress(400, 10), 10)], [2 / 60, 1]],
  ['C5: zu jedem Rang griechischer Name, Übersetzung, Erklärung, Hinweis und neues Element',
    RANKS.every((rank) => ['greek', 'translation', 'text', 'note'].every((field) => RANK_INFO[rank.id][field])
      && RANK_REWARDS[rank.id]), true],
  ['C5: zu jedem Abzeichen Bedingung und Herkunft des Namens; Kampftag erklärt',
    [BADGES.every((badge) => BADGE_INFO[badge.id].requirement && BADGE_INFO[badge.id].origin),
      BATTLE_DAY_EXPLANATION.includes('Kampftag')], [true, true]],
  ['C5: Abzeichen-Icons: fünf verschiedene',
    new Set(BADGES.map((badge) => buildBadgeIcon(badge.id))).size, 5],
];

for (const [name, actual, expected] of profileCases) showCase(name, actual, expected);

// ---------- Etappe D1: Neuinstallation startet leer ----------
const freshCases = [
  ['D-T1: leerer Speicher → Version 6, leere Liste, Standard-Skin, als v6 gespeichert',
    (() => {
      const store = fakeStore();
      const loaded = loadData(store);
      return [loaded, JSON.parse(store.items[STORAGE_KEY]), store.getItem(V3_KEY), store.getItem(V2_KEY)];
    })(),
    [emptyData(), emptyData(), null, null]],
  ['D-T1: leere Liste → Pais, Bestwert 0, kein Hinweis „Noch … offen“',
    (() => { const p = calculateProgress([], {}, '2027-01-15');
      return [p.progress.rank.id, p.battle.best, openHintText(p.battle)]; })(),
    ['pais', 0, '']],
  ['D-T1: Startseite bei leerer Liste → Knopf „Gewohnheit anlegen“ (Art „none“)',
    todayEmptyKind([], '2027-01-15'), 'none'],
  ['D-T2: zweiter Start → bleibt leer, Speicher unverändert',
    (() => {
      const store = fakeStore();
      loadData(store);
      const text = store.items[STORAGE_KEY];
      const second = loadData(store);
      return [second.habits, store.items[STORAGE_KEY] === text];
    })(), [[], true]],
  ['D-T3: Altdaten Version 1 → weiterhin Startliste mit Start 05.12.2026',
    [...new Set(startWithV1().loaded.habits.map((h) => h.startDate))], ['2026-12-05']],
  ['D-T4: Backup im Format 1 → weiterhin Startliste mit Start 05.12.2026',
    [...new Set(parseImport(V1_BACKUP_TEXT).data.habits.map((h) => h.startDate))], ['2026-12-05']],
  ['D-T5: vorhandener Speicher v6 bleibt, auch mit leerer Liste nichts ergänzt',
    loadData(fakeStore({ [STORAGE_KEY]: JSON.stringify(emptyData()) })).habits, []],
  ['D1: alles archiviert → ebenfalls Knopf „Gewohnheit anlegen“',
    todayEmptyKind([withArchive(DUO, [{ from: '2026-12-08', to: null }])], '2026-12-10'), 'none'],
  ['D1: Gewohnheiten vorhanden, heute nichts fällig → „Heute ist nichts fällig.“ (Art „nothing-due“)',
    todayEmptyKind([MWF], '2026-12-08'), 'nothing-due'],
  ['D1: heute etwas fällig → normale Liste',
    todayEmptyKind([DUO], '2026-12-08'), null],
  ['D1: neue Gewohnheit nach leerem Start beginnt heute, Streak 0, Joker 1, kein verpasster Tag',
    (() => {
      const data = emptyData();
      const result = addHabit(data, { name: 'Lesen', rhythm: 'daily' }, '2027-01-15', new Date(2027, 0, 15, 9, 0, 0));
      const habit = data.habits[0];
      return [result.ok, habit.startDate, calculateStreak(habit, data.entries, '2027-01-15'),
        Object.values(calculateDayStatus(habit, data.entries, '2027-01-15').days)];
    })(),
    [true, '2027-01-15', result(0, 1), ['open']]],
];

for (const [name, actual, expected] of freshCases) showCase(name, actual, expected);

// ---------- Etappe E1: Gesamtkalender ----------
const OA = { id: 'oa', name: 'A', rhythm: 'daily', startDate: '2026-12-07' };
const OB = { ...OA, id: 'ob', name: 'B' };
const OC = { ...OA, id: 'oc', name: 'C' };
const OD = { ...OA, id: 'od', name: 'D' };
const FOUR = [OA, OB, OC, OD];
const MO7 = '2026-12-07';
const DI8 = '2026-12-08';
const MI9 = '2026-12-09';
const threeDone = mergeEntries(done([MO7], 'oa'), done([MO7], 'ob'), done([MO7], 'oc'));
// Mo alle vier erledigt, Di nur A, B, C: D hat Streak 1 und 1 Joker → Joker-Tag
const jokerDay = mergeEntries(...FOUR.map((h) => done([MO7], h.id)), ...[OA, OB, OC].map((h) => done([DI8], h.id)));
// C und D nur montags: Mo 4 fällig, Di 2 fällig
const MIXED = [OA, OB, { ...OC, rhythm: 'weekdays', days: [1] }, { ...OD, rhythm: 'weekdays', days: [1] }];
const mixedEntries = mergeEntries(...MIXED.map((h) => done([MO7], h.id)), done([DI8], 'oa'));

const overallCases = [
  ['E-T1: 4 fällig, 3 erledigt, 1 verpasst → 75 %, kein Kampftag',
    calculateOverall(FOUR, threeDone, DI8).days[MO7], { done: 3, due: 4, percent: 75, battle: false }],
  ['E-T2: 4 fällig, 3 erledigt, 1 Joker-Tag → 75 %, trotzdem Kampftag (goldener Rand)',
    calculateOverall(FOUR, jokerDay, MI9).days[DI8], { done: 3, due: 4, percent: 75, battle: true }],
  ['E-T3: nichts fällig (Ruhetag) → keine Prozentzahl, kein Kampftag',
    calculateOverall([MIXED[2]], done([MO7], 'oc'), MI9).days[DI8], { done: 0, due: 0, percent: null, battle: false }],
  ['E-T3: Ruhetage zählen nicht im Schnitt (1 von 1 = 100 %)',
    overallAverage(calculateOverall([MIXED[2]], done([MO7], 'oc'), MI9).days, '2026-12-01', '2026-12-31', MI9),
    { done: 1, due: 1, percent: 100 }],
  ['E-T4: Mo 4 von 4, Di 1 von 2 → Monatsschnitt 83 % (5 von 6), heute zählt nicht',
    overallAverage(calculateOverall(MIXED, mixedEntries, MI9).days, '2026-12-01', '2026-12-31', MI9),
    { done: 5, due: 6, percent: 83 }],
  ['E1: Schnitt nur über den gewählten Zeitraum; ohne abgeschlossenen Tag → null',
    overallAverage(calculateOverall(MIXED, mixedEntries, MI9).days, '2027-01-01', '2027-01-31', MI9),
    { done: 0, due: 0, percent: null }],
  ['E1: heute noch offen → Zwischenstand, kein Kampftag; alles erledigt → Kampftag',
    [calculateOverall(FOUR, threeDone, MO7).days[MO7], calculateOverall(FOUR, jokerDay, MO7).days[MO7]],
    [{ done: 3, due: 4, percent: 75, battle: false }, { done: 4, due: 4, percent: 100, battle: true }]],
  ['E1: geretteter Tag zählt nicht als erledigt, ist aber Kampftag (T4a, Fr 11.12.)',
    calculateOverall([DUO], done([...T3_DAYS, ...range('2026-12-14', '2026-12-20')]), '2026-12-20').days['2026-12-11'],
    { done: 0, due: 1, percent: 0, battle: true }],
  ['E1: archivierte Gewohnheit ist nicht fällig, ihre Tage vorher zählen weiter',
    (() => { const { days } = calculateOverall([OA, withArchive(OB, [{ from: DI8, to: null }])],
      mergeEntries(done([MO7, DI8], 'oa')), MI9); return [days[MO7].due, days[DI8].due, days[DI8].percent]; })(),
    [2, 1, 100]],
  ['E1: später gestartete Gewohnheit ist vorher nicht fällig',
    (() => { const { days } = calculateOverall([OA, { ...OB, startDate: MI9 }], {}, MI9);
      return [days[MO7].due, days[MI9].due]; })(), [1, 2]],
  ['E1: Wochenziele zählen nicht in die Tagesprozente, stehen je Woche (T6: Kraft 3/3, Ausdauer 1/2 → 1 von 2)',
    (() => { const o = calculateOverall(BACKUP_HABITS, BACKUP_DATA.entries, BACKUP_TODAY);
      return [o.days[MI9].due, o.weeks[MO7]]; })(), [1, { reached: 1, total: 2 }]],
  ['E1: Wochenziel mit Archivtagen: verfehlt zählt nicht mit, erreicht schon',
    (() => { const paused = withArchive(KRAFT, [{ from: '2026-12-13', to: '2026-12-13' }]);
      return [calculateOverall([paused], done([MO7], 'kraft'), '2026-12-14').weeks[MO7] || null,
        calculateOverall([paused], done(T6_KRAFT, 'kraft'), '2026-12-14').weeks[MO7]]; })(),
    [null, { reached: 1, total: 1 }]],
  ['E1: 0 % und 100 % nur bei gar nichts bzw. wirklich allem',
    [percentOf(299, 300), percentOf(1, 300), percentOf(0, 5), percentOf(5, 5), percentOf(0, 0)], [99, 1, 0, 100, null]],
  ['E1: Farbstufen an den Grenzen (0, 1, 49, 50, 79, 80, 99, 100 %)',
    [0, 1, 49, 50, 79, 80, 99, 100].map(percentLevel), [0, 1, 1, 2, 2, 3, 3, 4]],
  ['E1: leere Liste bzw. Start in der Zukunft → kein Fehler, keine Tage',
    [calculateOverall([], {}, MI9), calculateOverall([{ ...OA, startDate: '2026-12-20' }], {}, MI9)],
    [{ first: null, days: {}, weeks: {} }, { first: null, days: {}, weeks: {} }]],
  ['E1: Tagesliste: fällige mit Zustand, Wochenziel nur wenn abgehakt, Ruhetag fehlt',
    [overallDayDetails([...MIXED, KRAFT], mergeEntries(mixedEntries, done([DI8], 'kraft')), DI8, MI9),
      overallDayDetails([OA, KRAFT], done([MO7], 'oa'), MO7, MI9)],
    [[{ name: 'A', status: 'done', weekly: false }, { name: 'B', status: 'joker', weekly: false },
      { name: 'Krafttraining', status: 'done', weekly: true }],
    [{ name: 'A', status: 'done', weekly: false }]]],
  ['E1: Kampftage im Gesamtkalender = calculateBattleDays (BACKUP-Daten)',
    Object.entries(calculateOverall(BACKUP_HABITS, BACKUP_DATA.entries, BACKUP_TODAY).days)
      .filter(([, s]) => s.battle).map(([day]) => day),
    Object.entries(calculateBattleDays(BACKUP_HABITS, BACKUP_DATA.entries, BACKUP_TODAY).days)
      .filter(([, kind]) => kind === 'battle').map(([day]) => day)],
];

for (const [name, actual, expected] of overallCases) showCase(name, actual, expected);

// ---------- Etappe E2: Joker und Rettung für Wochenziele ----------
// Einträge aus Haken pro Woche ab Mo 07.12.2026, z. B. [3, 3, 2]
const weekHits = (counts, habitId = 'kraft') => done(counts.flatMap((count, i) =>
  range7(addDays('2026-12-07', 7 * i)).slice(0, count)), habitId);
const kraftAt = (counts, today, habit = KRAFT) => calculateStreak(habit, weekHits(counts), today);
const kraftWeek = (counts, today, week, habit = KRAFT) =>
  calculateDayStatus(habit, weekHits(counts), today).weeks[week];

const weeklyJokerCases = [
  ['E-T5: Joker-Woche ist im Kalender markiert', kraftWeek([3, 3, 2], '2026-12-28', '2026-12-21'),
    { count: 2, target: 3, state: 'joker' }],
  ['E-T5: So 27. abends läuft die Woche noch → Joker noch nicht verbraucht',
    kraftAt([3, 3, 2], '2026-12-27'), weekly(2, 2, 3, 1)],
  ['E-T6: 3, 3, 1 → Mo 28.12.: Streak 0, Joker 1 bleibt, Rettung bis So 10.01.',
    kraftAt([3, 3, 1], '2026-12-28'), weekly(0, 0, 3, 1, '2027-01-10')],
  ['E-T7: 3, 3, 1, 3 → nach der ersten Woche läuft die Rettung noch, Streak 1',
    kraftAt([3, 3, 1, 3], '2027-01-03'), weekly(1, 3, 3, 1, '2027-01-10')],
  ['E-T7: 3, 3, 1, 3, 3 → Rettung gelingt sofort mit dem 3. Haken: Streak 5, Joker 2',
    kraftAt([3, 3, 1, 3, 3], '2027-01-06'), weekly(5, 3, 3, 2)],
  ['E-T7: Bruchwoche ist als gerettet markiert', kraftWeek([3, 3, 1, 3, 3], '2027-01-06', '2026-12-21'),
    { count: 1, target: 3, state: 'rescued' }],
  ['E-T8: 3, 3, 1, 3, 2 → Mo 11.01.: Joker im Fenster, Rettung gescheitert, Streak 2, Joker 1',
    kraftAt([3, 3, 1, 3, 2], '2027-01-11'), weekly(2, 0, 3, 1)],
  ['E-T9: 3, 2, 2 → Mo 28.12.: kein Joker mehr, Streak 0, Rettung (alter Streak 2) bis So 10.01.',
    kraftAt([3, 2, 2], '2026-12-28'), weekly(0, 0, 3, 0, '2027-01-10')],
  ['E-T9: danach 3, 3 → Rettung gelingt: 2 + 1 + 2 = 5',
    kraftAt([3, 2, 2, 3, 3], '2027-01-10'), weekly(5, 3, 3, 1)],
  ['E-T15: jede Woche geschafft → 04.01.: 2 Joker, 01.02.: 3, 01.03.: weiter 3 (Obergrenze)',
    ['2027-01-03', '2027-01-04', '2027-02-01', '2027-03-01'].map((day) => kraftAt(Array(12).fill(3), day).jokers),
    [1, 2, 3, 3]],
  ['E2: Streak 0 → kein Joker verbraucht, keine Rettung (2, 2)',
    kraftAt([2, 2], '2026-12-21'), weekly(0, 0, 3, 1)],
  ['E2: erste Rettungswoche verfehlt (1 Haken fehlt, Streak 0) → Rettung gescheitert, Joker bleibt',
    kraftAt([3, 3, 1, 2], '2027-01-04'), weekly(0, 0, 3, 2)],
  ['E2: zweiter Bruch im Fenster → neue Rettung, alter Streak ist jetzt 1',
    [kraftAt([3, 3, 1, 3, 0], '2027-01-11'), kraftAt([3, 3, 1, 3, 0, 3, 3], '2027-01-24').streak],
    [weekly(0, 0, 3, 2, '2027-01-24'), 4]],
  ['E2: Woche mit Archivtagen verbraucht keinen Joker (2/3 bleibt neutral)',
    kraftAt([3, 2], '2026-12-21', withArchive(KRAFT, [{ from: '2026-12-18', to: '2026-12-20' }])), weekly(1, 0, 3, 1)],
  ['E2: Archivwoche im Fenster verlängert die Rettung um eine Woche, danach gelingt sie',
    (() => { const habit = withArchive(KRAFT, [{ from: '2026-12-28', to: '2027-01-03' }]);
      return [kraftAt([3, 3, 1, 0, 3], '2027-01-10', habit), kraftAt([3, 3, 1, 0, 3, 3], '2027-01-17', habit)]; })(),
    [weekly(1, 3, 3, 2, '2027-01-17'), weekly(5, 3, 3, 2)]],
  ['E2: nachträglich abgehakt (1 → 2 Haken in Woche 3) → Joker-Woche statt Bruch',
    calculateStreak(KRAFT, toggleDone({ entries: weekHits([3, 3, 1]) }, '2026-12-27', 'kraft').entries, '2026-12-28'),
    weekly(3, 0, 3, 0)],
  ['E2: vor dem Start → kein Joker', kraftAt([], '2026-12-06'), weekly(0, 0, 3, 0)],
  ['E2: „Mit dem Schild“ auch für eine gerettete Woche, nicht für eine Joker-Woche',
    [[3, 3, 1, 3, 3], [3, 3, 2, 3, 3]].map((c) => calculateBadges([KRAFT], weekHits(c), '2027-01-10', 0).schild),
    [true, false]],
  ['E2: „Gymnasion“ braucht echte Haken: 3, 3, 2 (Joker), 3 reicht nicht, 3, 3, 3, 3 schon',
    [[3, 3, 2, 3], [3, 3, 3, 3]].map((c) => calculateBadges([KRAFT], weekHits(c), '2027-01-03', 0).gymnasion),
    [false, true]],
  ['E2: Joker-Woche zählt im Gesamtkalender nicht als erreichtes Ziel',
    calculateOverall([KRAFT], weekHits([3, 2]), '2026-12-21').weeks['2026-12-14'], { reached: 0, total: 1 }],
];

for (const [name, actual, expected] of weeklyJokerCases) showCase(name, actual, expected);

// ---------- Etappe E3a: Zähler, Speicher v5, Backup-Format 5 ----------
const PUSH = { id: 'push', name: 'Liegestütz', rhythm: 'daily', startDate: '2026-12-07', archived: [], counter: { reps: 20 } };
// n Sätze am selben Tag mit der jeweils eingestellten Stückzahl
const tapSets = (data, day, n) => {
  for (let i = 0; i < n; i += 1) addSet(data, day, 'push', data.habits[0].counter.reps);
  return data;
};
const pushResult = (data, today) => calculateStreak(data.habits[0], data.entries, today);
const V4_STORE = { version: 4, userId: 'owner', habits: BACKUP_DATA.habits, entries: BACKUP_DATA.entries,
  notes: NOTES, avatar: MY_AVATAR };
const V4_STORE_TEXT = JSON.stringify(V4_STORE);
const COUNTER_DATA = tapSets(dataOf([PUSH, DUO], done(MO_FR)), '2026-12-09', 3);
COUNTER_DATA.entries['2026-12-10'].push = { done: true, sets: [null, 40] };
const counterBackup = (change) => {
  const copy = JSON.parse(JSON.stringify(COUNTER_DATA));
  change(copy);
  return parseImport(buildExportText(copy, BACKUP_NOW));
};

const counterCases = [
  ['E-T16: 3 Tipps mit 20 pro Satz → „3 Sätze · 60 Stück“, erledigt, Streak 1',
    (() => { const d = tapSets(dataOf([PUSH], {}), '2026-12-07', 3);
      return [setsText(setsOn(d, '2026-12-07', 'push')), isDone(d, '2026-12-07', 'push'), pushResult(d, '2026-12-07')]; })(),
    ['3 Sätze · 60 Stück', true, result(1, 1)]],
  ['E-T16: schon der erste Satz macht den Tag zum Kampftag',
    (() => { const d = dataOf([PUSH], {});
      const before = calculateBattleDays(d.habits, d.entries, '2026-12-07');
      tapSets(d, '2026-12-07', 1);
      return [before.current, calculateBattleDays(d.habits, d.entries, '2026-12-07').current]; })(), [0, 1]],
  ['E-T17: 1 Satz mit 40, dann 5 mit 20 → „6 Sätze · 140 Stück“',
    (() => { const d = dataOf([PUSH], {});
      d.habits[0].counter.reps = 40; tapSets(d, '2026-12-07', 1);
      d.habits[0].counter.reps = 20; tapSets(d, '2026-12-07', 5);
      return setsText(setsOn(d, '2026-12-07', 'push')); })(), '6 Sätze · 140 Stück'],
  ['E-T18: nächster Tag → 0 Sätze, offen, Vorschlag 20 bleibt (auch nach Neuladen)',
    (() => { const store = fakeStore();
      saveData(tapSets(dataOf([PUSH], {}), '2026-12-07', 3), store);
      const d = loadData(store);
      return [setsOn(d, '2026-12-08', 'push'), isDone(d, '2026-12-08', 'push'), d.habits[0].counter.reps,
        setsOn(d, '2026-12-07', 'push')]; })(), [[], false, 20, [20, 20, 20]]],
  ['E-T19: 1 Satz, dann „−“ → wieder offen, Einträge und Streak wie vorher',
    (() => { const d = tapSets(dataOf([PUSH], {}), '2026-12-07', 2);
      const before = JSON.stringify(d.entries);
      tapSets(d, '2026-12-08', 1); removeSet(d, '2026-12-08', 'push');
      return [JSON.stringify(d.entries) === before, isDone(d, '2026-12-08', 'push'), pushResult(d, '2026-12-08')]; })(),
    [true, false, result(1, 1)]],
  ['E-T19: „−“ nimmt nur den letzten Satz zurück; ohne Satz passiert nichts',
    (() => { const d = dataOf([PUSH], { '2026-12-07': { push: { done: true, sets: [40, 20] } } });
      removeSet(d, '2026-12-07', 'push'); removeSet(d, '2026-12-08', 'push');
      return d.entries; })(), { '2026-12-07': { push: { done: true, sets: [40] } } }],
  ['G-T30: 2 Sätze ohne Zahl, dann 10 eintragen, 3 weitere → 5 Sätze · 50',
    (() => { const d = dataOf([PUSH], { '2026-12-07': { push: { done: true, sets: [null, null] } } });
      fillOpenSets(d, '2026-12-07', 'push', 10);
      for (let i = 0; i < 3; i += 1) addSet(d, '2026-12-07', 'push', 10);
      return setsText(setsOn(d, '2026-12-07', 'push')); })(), '5 Sätze · 50 Stück'],
  ['G-T31: Nachtragen ändert Sätze mit Zahl nicht',
    (() => { const d = dataOf([PUSH], { '2026-12-07': { push: { done: true, sets: [40, null] } } });
      fillOpenSets(d, '2026-12-07', 'push', 20);
      return setsOn(d, '2026-12-07', 'push'); })(), [40, 20]],
  ['G-T32: Feld geleert, Tag ohne Sätze, alter Haken → nichts ändert sich',
    (() => { const d = dataOf([PUSH], { '2026-12-07': { push: { done: true, sets: [null] } }, '2026-12-08': { push: { done: true } } });
      const before = JSON.stringify(d.entries);
      fillOpenSets(d, '2026-12-07', 'push', null);
      fillOpenSets(d, '2026-12-08', 'push', 10);
      fillOpenSets(d, '2026-12-09', 'push', 10);
      return JSON.stringify(d.entries) === before; })(), true],
  ['G-T33: Nachtragen gilt nur für diesen Tag; Streak und Joker gleich',
    (() => { const d = dataOf([PUSH], { '2026-12-07': { push: { done: true, sets: [null] } }, '2026-12-08': { push: { done: true, sets: [null] } } });
      const before = JSON.stringify(pushResult(d, '2026-12-08'));
      fillOpenSets(d, '2026-12-08', 'push', 10);
      return [setsOn(d, '2026-12-07', 'push'), setsOn(d, '2026-12-08', 'push'),
        JSON.stringify(pushResult(d, '2026-12-08')) === before]; })(), [[null], [10], true]],
  ['G-T34: gemischte Sätze nennen, wie viele ohne Zahl sind', setsText([null, null, 10, 10, 10], 'Liegestütz'),
    '5 Sätze · 30 Liegestütz (2 ohne Zahl)'],
  ['E-T20: Zähler bei alter Gewohnheit ein- und ausschalten → Haken, Streak und Kalender gleich',
    (() => { const d = dataOf([DUO], done(T3_DAYS));
      const before = JSON.stringify(fingerprint(d));
      setCounter(d.habits[0], true); const on = JSON.stringify(fingerprint(d));
      setCounter(d.habits[0], false); const off = JSON.stringify(fingerprint(d));
      return [on === before, off === before, 'counter' in d.habits[0], JSON.stringify(d.entries) === JSON.stringify(done(T3_DAYS))]; })(),
    [true, true, false, true]],
  ['E3a: alter Haken ohne Sätze → kein Text; „−“ nimmt ihn zurück',
    (() => { const d = dataOf([PUSH], done(['2026-12-07'], 'push'));
      const text = setsText(setsOn(d, '2026-12-07', 'push'));
      removeSet(d, '2026-12-07', 'push');
      return [text, d.entries]; })(), ['', {}]],
  ['E3a: ohne Stückzahl nur Sätze; Einzahl „1 Satz“; gemischt zählt nur Bekanntes',
    [setsText([null, null]), setsText([null]), setsText([20]), setsText([null, 40])],
    ['2 Sätze', '1 Satz', '1 Satz · 20 Stück', '2 Sätze · 40 Stück (1 ohne Zahl)']],
  ['E3a: Stückzahl prüfen: leer, 1, 999 erlaubt; 0, 1000, 2,5, −5, Text abgelehnt',
    ['', ' 20 ', '1', '999', '0', '1000', '2.5', '-5', 'viel'].map((raw) => { const c = checkReps(raw); return c.ok ? c.reps : 'Fehler'; }),
    [null, 20, 1, 999, 'Fehler', 'Fehler', 'Fehler', 'Fehler', 'Fehler']],
  ['E3a: höchstens 99 Sätze am Tag', setsOn(tapSets(dataOf([PUSH], {}), '2026-12-07', 120), '2026-12-07', 'push').length, 99],
  ['E3a: Wochenziel mit Zähler: 3 Sätze an einem Tag sind ein Trainingstag',
    (() => { const d = tapSets(dataOf([{ ...PUSH, rhythm: 'weekly', target: 3 }], {}), '2026-12-07', 3);
      return pushResult(d, '2026-12-07').weekCount; })(), 1],
  ['E3a: neue Gewohnheit mit Zähler anlegen; ohne Haken bleibt sie normal',
    (() => { const d = emptyData();
      addHabit(d, { name: 'Liegestütz', rhythm: 'daily', counter: true }, '2026-12-19', MED_NOW);
      addHabit(d, { name: 'Lesen', rhythm: 'daily', counter: false }, '2026-12-19', MED_NOW);
      return d.habits.map((h) => h.counter || null); })(), [{ reps: null }, null]],

  ['E-T13: App-Start mit Speicher v4 → Version 6, sonst alles gleich',
    loadData(fakeStore({ [V4_KEY]: V4_STORE_TEXT })), { ...V4_STORE, version: 6 }],
  ['E-T13: … gleiche Streaks, Joker und Kalendertage',
    fingerprint(loadData(fakeStore({ [V4_KEY]: V4_STORE_TEXT }))), fingerprint(V4_STORE)],
  ['E-T13: … v4 Zeichen für Zeichen unverändert, zweiter Start ändert nichts, v4 hat Vorrang vor v3',
    (() => { const store = fakeStore({ [V4_KEY]: V4_STORE_TEXT, [V3_KEY]: V3_STORE_TEXT });
      const first = loadData(store); const text = store.items[STORAGE_KEY]; loadData(store);
      return [store.items[V4_KEY] === V4_STORE_TEXT, store.items[STORAGE_KEY] === text, first.habits.length]; })(),
    [true, true, 3]],
  ['E-T13: v6 vorhanden → v4 wird nicht erneut übernommen',
    loadData(fakeStore({ [STORAGE_KEY]: JSON.stringify(COUNTER_DATA), [V4_KEY]: V4_STORE_TEXT })), COUNTER_DATA],

  ['E-T14: Backup mit Zähler exportieren und importieren → alles gleich',
    importIntoEmptyApp(buildExportText(COUNTER_DATA, BACKUP_NOW)).loaded, COUNTER_DATA],
  ['E-T14: Backup im Format 4 → angenommen, Skin und Notizen ohne Verlust',
    (({ ok, migrated, data }) => [ok, migrated, data])(parseImport(JSON.stringify({ app: 'agoge', formatVersion: 4, data: V4_STORE }))),
    [true, true, { ...V4_STORE, version: 6 }]],
  ['E-T14: kaputte Sätze oder kaputter Zähler → Fehlermeldung',
    [(d) => { d.entries['2026-12-09'].push.sets = []; }, (d) => { d.entries['2026-12-09'].push.sets = ['20']; },
      (d) => { d.entries['2026-12-09'].push.sets = [0]; }, (d) => { d.entries['2026-12-09'].push.sets = 3; },
      (d) => { d.habits[0].counter = true; }, (d) => { d.habits[0].counter = { reps: '20' }; },
      (d) => { d.habits[0].counter = {}; }].map((change) => counterBackup(change).ok),
    [false, false, false, false, false, false, false]],
];

for (const [name, actual, expected] of counterCases) showCase(name, actual, expected);

// ---------- Etappe G2: Auswertung für den Zähler ----------
const PUSHUPS = { ...PUSH, name: 'Liegestütze', startDate: '2026-11-30' };
const G2_SETS = {
  '2026-11-30': [20, 20],
  '2026-12-01': [20, 20, 20],
  '2026-12-07': [40, 20, 20, 20, 20, 20],
  '2026-12-09': [20, 20, 20, 20, 20],
  '2026-12-13': [30, 30, 30, 30, 30, 30],
  '2026-12-14': [20, 20, 20],
};
const g2Data = (sets = G2_SETS, habit = PUSHUPS) => dataOf([JSON.parse(JSON.stringify(habit))],
  Object.fromEntries(Object.entries(sets).map(([day, list]) => [day, { push: { done: true, sets: [...list] } }])));
// Auswertung als Text: { month, weeks: { Montag: Text }, best: [Tag, Text] }
const g2Stats = (d, month = '2026-12', today = '2026-12-19') => {
  const stats = counterStats(d, 'push', month, today);
  const text = (sets) => setsText(sets, unitOf(d.habits[0]));
  return { month: text(stats.month), weeks: Object.fromEntries(stats.weeks.map((w) => [w.from, text(w.sets)])),
    best: stats.best && [stats.best.day, text(stats.best.sets)] };
};

const statsCases = [
  ['G-T13: Woche 07.–13.12. → 17 Sätze · 420 Liegestütze',
    g2Stats(g2Data()).weeks['2026-12-07'], '17 Sätze · 420 Liegestütze'],
  ['G-T14: laufende Woche → 3 Sätze · 60 Liegestütze, als einzige „Diese Woche“, neueste zuerst',
    [g2Stats(g2Data()).weeks['2026-12-14'],
      counterStats(g2Data(), 'push', '2026-12', '2026-12-19').weeks.map((w) => [w.from, w.to, w.current])],
    ['3 Sätze · 60 Liegestütze', [['2026-12-14', '2026-12-20', true], ['2026-12-07', '2026-12-13', false],
      ['2026-11-30', '2026-12-06', false]]]],
  ['G-T15: Woche 30.11.–06.12. zählt in beiden Monaten voll',
    ['2026-11', '2026-12'].map((m) => g2Stats(g2Data(), m).weeks['2026-11-30']),
    ['5 Sätze · 100 Liegestütze', '5 Sätze · 100 Liegestütze']],
  ['G-T16: Monatssummen November und Dezember',
    ['2026-11', '2026-12'].map((m) => g2Stats(g2Data(), m).month),
    ['2 Sätze · 40 Liegestütze', '23 Sätze · 540 Liegestütze']],
  ['G-T17: bester Tag So 13.12. mit 180', g2Stats(g2Data()).best, ['2026-12-13', '6 Sätze · 180 Liegestütze']],
  ['G-T18: am 13.12. zwei Sätze zurücknehmen → Woche 360, Monat 480, bester Tag 07.12.',
    (() => { const d = g2Data();
      removeSet(d, '2026-12-13', 'push'); removeSet(d, '2026-12-13', 'push');
      const s = g2Stats(d);
      return [s.weeks['2026-12-07'], s.month, s.best]; })(),
    ['15 Sätze · 360 Liegestütze', '21 Sätze · 480 Liegestütze', ['2026-12-07', '6 Sätze · 140 Liegestütze']]],
  ['G-T19: Gleichstand am 15.12. → der frühere Tag bleibt',
    g2Stats(g2Data({ ...G2_SETS, '2026-12-15': [30, 30, 30, 30, 30, 30] })).best[0], '2026-12-13'],
  ['G-T20: nur Sätze ohne Stückzahl → bester Tag nach Sätzen',
    g2Stats(g2Data({ '2026-12-07': [null, null, null], '2026-12-08': [null, null, null, null, null] })),
    { month: '8 Sätze', weeks: { '2026-12-07': '8 Sätze' }, best: ['2026-12-08', '5 Sätze'] }],
  ['G-T20: ein Tag mit Stückzahl schlägt Tage ohne, egal in welcher Reihenfolge',
    [{ '2026-12-07': [10], '2026-12-08': [null, null] }, { '2026-12-07': [null, null], '2026-12-08': [10] }]
      .map((sets) => g2Stats(g2Data(sets)).best[0]), ['2026-12-07', '2026-12-08']],
  ['G-T21: ein Satz ohne Stückzahl, einer mit 40 → 2 Sätze · 40 (1 ohne Zahl)',
    g2Stats(g2Data({ '2026-12-07': [null, 40] })).month, '2 Sätze · 40 Liegestütze (1 ohne Zahl)'],
  ['G-T22: nur alte Haken oder noch kein Satz → leer',
    [dataOf([PUSHUPS], done(MO_FR, 'push')), dataOf([PUSHUPS], {})].map((d) => g2Stats(d)),
    [{ month: '', weeks: {}, best: null }, { month: '', weeks: {}, best: null }]],
  ['G-T23: Zähler aus und wieder an → gleiche Werte',
    (() => { const d = g2Data(); setCounter(d.habits[0], false); setCounter(d.habits[0], true); return g2Stats(d); })(),
    g2Stats(g2Data())],
  ['G-T24: Backup hin und zurück, auch mit eigener Bezeichnung → gleiche Auswertung',
    [{ reps: 20 }, { reps: 20, unit: 'Klimmzüge' }].map((counter) => {
      const d = g2Data(G2_SETS, { ...PUSHUPS, counter });
      const loaded = importIntoEmptyApp(buildExportText(d, BACKUP_NOW)).loaded;
      return [JSON.stringify(g2Stats(loaded)) === JSON.stringify(g2Stats(d)), loaded.habits[0].counter];
    }), [[true, { reps: 20 }], [true, { reps: 20, unit: 'Klimmzüge' }]]],
  ['G-T25: Auswerten und Bezeichnen ändert weder Einträge noch Streak und Kampftage',
    (() => { const d = g2Data();
      const state = () => JSON.stringify([d.entries, pushResult(d, '2026-12-19'),
        calculateBattleDays(d.habits, d.entries, '2026-12-19')]);
      const before = state();
      g2Stats(d); setUnit(d.habits[0], 'Klimmzüge');
      return state() === before; })(), true],
  ['G-T27: Bezeichnung: Name der Gewohnheit, eigene, geleert → wieder der Name; 41 Zeichen abgelehnt',
    (() => { const habit = { ...PUSH, name: 'Morgensport', counter: { reps: 20 } };
      const seen = [unitOf(habit)];
      setUnit(habit, ' Klimmzüge '); seen.push(unitOf(habit));
      seen.push(setUnit(habit, 'x'.repeat(41)).ok, unitOf(habit));
      setUnit(habit, '  '); seen.push(unitOf(habit), habit.counter);
      return seen; })(), ['Morgensport', 'Klimmzüge', false, 'Klimmzüge', 'Morgensport', { reps: 20 }]],
  ['G-T28: kaputte Bezeichnung im Backup → Fehlermeldung',
    [7, '', ' ', 'x'.repeat(41)].map((unit) => counterBackup((d) => { d.habits[0].counter.unit = unit; }).ok),
    [false, false, false, false]],
  ['G2: Sätze nach „heute“ zählen nicht mit', g2Stats(g2Data(), '2026-12', '2026-12-08').month, '9 Sätze · 200 Liegestütze'],
  ['G2: große Zahlen mit Punkt', setsText([999, 999], 'Liegestütze'), '2 Sätze · 1.998 Liegestütze'],
];

for (const [name, actual, expected] of statsCases) showCase(name, actual, expected);

// ---------- Etappe E3b: eigene Unterpunkte ----------
const STEP_DAY = '2026-12-13';
// Duolingo (T3) mit fünf Unterpunkten s-1 … s-5
function withSteps(names = ['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf']) {
  const data = dataOf([DUO, KRAFT], done(T3_DAYS));
  names.forEach((name) => addStep(data.habits[0], name));
  return data;
}
const tickSteps = (data, day, ...stepIds) => {
  stepIds.forEach((id) => toggleStep(data, day, 'duolingo', id));
  return data;
};
const stepNames = (data) => activeSteps(data.habits[0]).map((step) => step.name);
const STEPS_DATA = tickSteps(withSteps(), STEP_DAY, 's-1', 's-3');
const stepsBackup = (change) => {
  const copy = JSON.parse(JSON.stringify(STEPS_DATA));
  change(copy);
  return parseImport(buildExportText(copy, BACKUP_NOW)).ok;
};

const stepCases = [
  ['E-T10: 2 von 5 Unterpunkten abhaken → „2/5“, Gewohnheit bleibt offen, Streak gleich',
    (() => { const d = withSteps(); const before = JSON.stringify(fingerprint(d, '2026-12-14'));
      tickSteps(d, '2026-12-14', 's-1', 's-3');
      return [stepsCount(stepsForDay(d, d.habits[0], '2026-12-14', '2026-12-14')), isDone(d, '2026-12-14', 'duolingo'),
        JSON.stringify(fingerprint(d, '2026-12-14')) === before]; })(), ['2/5', false, true]],
  ['E-T10: alle abhaken → Gewohnheit bleibt trotzdem offen, kein Kampftag',
    (() => { const d = tickSteps(withSteps(), '2026-12-14', 's-1', 's-2', 's-3', 's-4', 's-5');
      return [stepsCount(stepsForDay(d, d.habits[0], '2026-12-14', '2026-12-14')), isDone(d, '2026-12-14', 'duolingo'),
        calculateBattleDays(d.habits, d.entries, '2026-12-14').days['2026-12-14']]; })(), ['5/5', false, 'open']],
  ['E-T11: Haken der Gewohnheit entfernen → Unterpunkte bleiben abgehakt',
    (() => { const d = JSON.parse(JSON.stringify(STEPS_DATA)); toggleDone(d, STEP_DAY, 'duolingo');
      return [isDone(d, STEP_DAY, 'duolingo'), checkedSteps(d, STEP_DAY, 'duolingo')]; })(), [false, ['s-1', 's-3']]],
  ['E3b: jeden Tag beginnen sie leer',
    stepsCount(stepsForDay(STEPS_DATA, STEPS_DATA.habits[0], '2026-12-14', '2026-12-14')), '0/5'],
  ['E3b: nochmal tippen entfernt das Häkchen; danach bleibt nichts Leeres im Speicher',
    'checks' in tickSteps(withSteps(), STEP_DAY, 's-1', 's-1'), false],
  ['E-T12: abgehakten Punkt entfernen → heute weg, am alten Tag weiter sichtbar',
    (() => { const d = JSON.parse(JSON.stringify(STEPS_DATA)); removeStep(d, 'duolingo', 's-3');
      return [stepNames(d), stepsForDay(d, d.habits[0], STEP_DAY, '2026-12-14').filter((s) => s.checked).map((s) => s.name),
        stepsForDay(d, d.habits[0], '2026-12-14', '2026-12-14').length, checkedSteps(d, STEP_DAY, 'duolingo')]; })(),
    [['Eins', 'Zwei', 'Vier', 'Fünf'], ['Eins', 'Drei'], 4, ['s-1', 's-3']]],
  ['E-T12: entfernten Punkt mit gleichem Namen neu anlegen → alte Häkchen gehören wieder dazu',
    (() => { const d = JSON.parse(JSON.stringify(STEPS_DATA)); removeStep(d, 'duolingo', 's-3'); addStep(d.habits[0], 'Drei');
      return [stepNames(d), d.habits[0].steps.length, d.habits[0].steps[4]]; })(),
    [['Eins', 'Zwei', 'Vier', 'Fünf', 'Drei'], 5, { id: 's-3', name: 'Drei' }]],
  ['E3b: nie abgehakter Punkt wird ganz entfernt; ohne Punkte kein leeres Feld',
    (() => { const d = withSteps(['Nur einer']); removeStep(d, 'duolingo', 's-1'); return 'steps' in d.habits[0]; })(), false],
  ['E3b: neue Kennung kollidiert nie mit einer alten',
    (() => { const d = tickSteps(withSteps(['A', 'B']), STEP_DAY, 's-2'); removeStep(d, 'duolingo', 's-1'); removeStep(d, 'duolingo', 's-2');
      addStep(d.habits[0], 'C'); return new Set(d.habits[0].steps.map((s) => s.id)).size === d.habits[0].steps.length
        && !checkedSteps(d, STEP_DAY, 'duolingo').includes(activeSteps(d.habits[0])[0].id); })(), true],
  ['E3b: Namen prüfen: Leerzeichen weg; leer, doppelt, 41 Zeichen und der 21. Punkt abgelehnt',
    (() => { const h = withSteps(['Eins']).habits[0];
      const full = withSteps(Array.from({ length: 20 }, (_, i) => `P${i}`)).habits[0];
      return [addStep(h, '  Zwei ').step.name, addStep(h, ' ').ok, addStep(h, 'Eins').ok, addStep(h, 'x'.repeat(41)).ok,
        activeSteps(full).length, addStep(full, 'zu viel').ok]; })(), ['Zwei', false, false, false, 20, false]],
  ['E3b: umbenennen behält die Häkchen; doppelter Name wird abgelehnt',
    (() => { const d = JSON.parse(JSON.stringify(STEPS_DATA));
      const ok = renameStep(d.habits[0], 's-1', 'Neu').ok; const twice = renameStep(d.habits[0], 's-1', 'Zwei').ok;
      return [ok, twice, stepsForDay(d, d.habits[0], STEP_DAY, STEP_DAY)[0]]; })(), [true, false, { id: 's-1', name: 'Neu', checked: true }]],
  ['E3b: verschieben überspringt entfernte Punkte; am Rand passiert nichts',
    (() => { const d = JSON.parse(JSON.stringify(STEPS_DATA)); removeStep(d, 'duolingo', 's-3');
      moveStep(d.habits[0], 's-4', -1); const first = stepNames(d); moveStep(d.habits[0], 's-1', -1);
      return [first, stepNames(d)]; })(), [['Eins', 'Vier', 'Zwei', 'Fünf'], ['Eins', 'Vier', 'Zwei', 'Fünf']]],
  ['E3b: Gewohnheit endgültig löschen → ihre Häkchen weg, andere bleiben',
    (() => { const d = JSON.parse(JSON.stringify(STEPS_DATA)); toggleStep(d, STEP_DAY, 'kraft', 's-1');
      archiveHabit(d, 'duolingo', '2026-12-14'); deleteHabit(d, 'duolingo'); return d.checks; })(), { [STEP_DAY]: { kraft: ['s-1'] } }],
  ['E-T14: Backup mit Unterpunkten (auch entfernten) exportieren und importieren → alles gleich',
    (() => { const d = JSON.parse(JSON.stringify(STEPS_DATA)); removeStep(d, 'duolingo', 's-3');
      return JSON.stringify(importIntoEmptyApp(buildExportText(d, BACKUP_NOW)).loaded) === JSON.stringify(d); })(), true],
  ['E-T14: speichern und neu laden → Unterpunkte und Häkchen gleich',
    (() => { const store = fakeStore(); saveData(STEPS_DATA, store); return loadData(store); })(), STEPS_DATA],
  ['E-T14: kaputte Unterpunkte im Backup → abgelehnt',
    [(d) => { d.habits[0].steps = 'x'; }, (d) => { d.habits[0].steps = [{ id: 's-1' }]; },
      (d) => { d.habits[0].steps[1].id = 's-1'; }, (d) => { d.checks = []; }, (d) => { d.checks['2026-02-30'] = {}; },
      (d) => { d.checks[STEP_DAY].duolingo = 's-1'; }, (d) => { d.checks[STEP_DAY].duolingo = ['s-1', 's-1']; }].map(stepsBackup),
    [false, false, false, false, false, false, false]],
];

for (const [name, actual, expected] of stepCases) showCase(name, actual, expected);

// ---------- Etappe H: Heute-Liste ----------
const H_DAY = '2026-12-19'; // Samstag
const H_YESTERDAY = '2026-12-18';
const habitOf = (id, more = {}) => ({ id, name: id, rhythm: 'daily', startDate: '2026-12-07', ...more });
const H_ABC = [habitOf('a'), habitOf('b'), habitOf('c')];
const H_WEEK = habitOf('w', { rhythm: 'weekly', target: 3 });
const H_COUNT = habitOf('z', { counter: { reps: 10 } });
// { Tag: ['a', 'b'] } → Einträge
const ticks = (days) => Object.fromEntries(Object.entries(days)
  .map(([day, ids]) => [day, Object.fromEntries(ids.map((id) => [id, { done: true }]))]));
const orderText = (d, day = H_DAY, held = {}) =>
  todayOrder(d, day, held).map(({ habit, group }) => `${habit.id}:${group}`).join(' ');
const missedYesterday = (habits, days = {}, today = H_DAY) =>
  openYesterday(dataOf(habits, ticks(days)), today).map((habit) => habit.id);

const todayCases = [
  ['H-T1: B abgehakt → A, C, dann B unter „Erledigt“',
    orderText(dataOf(H_ABC, ticks({ [H_DAY]: ['b'] }))), 'a:open c:open b:done'],
  ['H-T2: Haken bei B zurückgenommen → wieder A, B, C',
    (() => { const d = dataOf(H_ABC, ticks({ [H_DAY]: ['b'] })); toggleDone(d, H_DAY, 'b'); return orderText(d); })(),
    'a:open b:open c:open'],
  ['H-T3: Zähler steht ganz oben, auch nach 3 Sätzen',
    (() => { const d = dataOf([...H_ABC, H_COUNT], {}); const before = orderText(d);
      for (let i = 0; i < 3; i += 1) addSet(d, H_DAY, 'z', 10);
      return [before, orderText(d)]; })(),
    ['z:counter a:open b:open c:open', 'z:counter a:open b:open c:open']],
  ['H-T4: Wochenziel 3/3, heute kein Haken → unter den offenen, über „Erledigt“',
    orderText(dataOf([H_WEEK, ...H_ABC], ticks({ '2026-12-14': ['w'], '2026-12-15': ['w'], '2026-12-16': ['w'], [H_DAY]: ['a'] }))),
    'b:open c:open w:reached a:done'],
  ['H-T4: Wochenziel 2/3 → offen; neue Woche nach 3/3 → wieder offen',
    [orderText(dataOf([H_WEEK], ticks({ '2026-12-14': ['w'], '2026-12-15': ['w'] }))),
      orderText(dataOf([H_WEEK], ticks({ '2026-12-14': ['w'], '2026-12-15': ['w'], '2026-12-16': ['w'] })), '2026-12-21')],
    ['w:open', 'w:open']],
  ['H-T5: Wochenziel 1/3, heute abgehakt → „Erledigt“',
    orderText(dataOf([H_WEEK, ...H_ABC], ticks({ [H_DAY]: ['w'] }))), 'a:open b:open c:open w:done'],
  ['H-T7: alle Unterpunkte abgehakt, Gewohnheit nicht → bleibt offen',
    (() => { const habit = habitOf('s'); const d = dataOf([habit, ...H_ABC], ticks({ [H_DAY]: ['a'] }));
      addStep(habit, 'Dehnen');
      toggleStep(d, H_DAY, 's', habit.steps[0].id);
      return [stepsForDay(d, habit, H_DAY, H_DAY)[0].checked, orderText(d)]; })(),
    [true, 's:open b:open c:open a:done']],
  ['H-T8: direkt nach dem Antippen bleiben die Zeilen noch an ihrem Platz',
    orderText(dataOf(H_ABC, ticks({ [H_DAY]: ['a', 'b'] })), H_DAY, { a: 'open', b: 'open', c: 'open' }),
    'a:open b:open c:open'],
  ['H-T9: nächster Tag → wieder die eigene Reihenfolge, Zähler oben',
    orderText(dataOf([...H_ABC, H_COUNT], ticks({ [H_DAY]: ['a', 'b', 'z'] })), '2026-12-20'),
    'z:counter a:open b:open c:open'],
  ['H-T10: Einsortieren ändert weder Reihenfolge in „Daten“ noch Einträge',
    (() => { const d = dataOf([...H_ABC, H_COUNT], ticks({ [H_DAY]: ['a'] })); const before = JSON.stringify(d);
      todayOrder(d, H_DAY); openYesterday(d, H_DAY); return JSON.stringify(d) === before; })(), true],
  ['H-T11: gestern A erledigt, B und C offen → B, C',
    missedYesterday(H_ABC, { [H_YESTERDAY]: ['a'] }), ['b', 'c']],
  ['H-T12: gestern alles erledigt → nichts', missedYesterday(H_ABC, { [H_YESTERDAY]: ['a', 'b', 'c'] }), []],
  ['H-T13: Wochenziel, Ruhetag, Start heute, archiviert → nicht dabei; Zähler schon',
    missedYesterday([H_WEEK, habitOf('mo', { rhythm: 'weekdays', days: [1] }), habitOf('neu', { startDate: H_DAY }),
      habitOf('alt', { archived: [{ from: H_DAY, to: null }] }), H_COUNT]), ['z']],
  ['H-T14: gestern nachgetragen → Serie hält, Joker bleibt',
    (() => { const d = dataOf([DUO], done(range('2026-12-07', '2026-12-17')));
      const read = () => { const { streak, jokers } = calculateStreak(DUO, d.entries, H_DAY); return [streak, jokers]; };
      const before = read(); toggleDone(d, H_YESTERDAY, 'duolingo'); return [before, read()]; })(),
    [[12, 1], [12, 2]]],
  ['H-T15: Zähler und Auswahl öffnen den Kalender, normale Gewohnheit reicht ein Tipp',
    [H_COUNT, habitOf('o', { options: ['Laufen'] }), H_ABC[0]].map(needsCalendar), [true, true, false]],
  ['H-T18: ausgeblendet und eingeklappt werden gemerkt; Kaputtes wird verworfen',
    ['{"yesterdayHiddenOn":"2026-12-19","doneCollapsed":true}', '{"yesterdayHiddenOn":"2026-02-31","doneCollapsed":"ja"}']
      .map((text) => { const s = loadUiState(fakeStore({ [UI_KEY]: text })); return [s.yesterdayHiddenOn, s.doneCollapsed]; }),
    [['2026-12-19', true], [null, false]]],
];

for (const [name, actual, expected] of todayCases) showCase(name, actual, expected);

// ---------- Etappe I1: Mengen und Dauer, Speicher v6, Backup-Format 6 ----------
const READ = { id: 'lesen', name: 'Lesen', rhythm: 'daily', startDate: '2026-11-30', archived: [],
  measures: [{ id: 'm-1', unit: 'Seiten' }] };
const RUN = { id: 'ausdauer', name: 'Ausdauer', rhythm: 'weekly', target: 2, startDate: '2026-12-07',
  options: ['Laufen', 'Radfahren', 'Schwimmen'], archived: [], measures: [{ id: 'm-1', unit: 'km' }, { id: 'm-2', unit: 'Minuten' }] };
const I_DAY = '2026-12-22';
const pages = (value) => ({ 'm-1': value });
// Mehrere Eingaben an einem Tag: [[Werte, Sportart], …]
const enter = (d, day, inputs) => {
  for (const [values, option] of inputs) addAmount(d, day, d.habits[0].id, values, option || null);
  return d;
};
const dayText = (d, day = I_DAY) => amountDayText(d, day, d.habits[0]);
const THREE_SPORTS = [[{ 'm-1': 5 }, 'Laufen'], [{ 'm-1': 1 }, 'Schwimmen'], [{ 'm-2': 45 }, 'Radfahren']];
const AMOUNT_DATA = enter(dataOf([RUN, READ], {}), I_DAY, THREE_SPORTS);
addAmount(toggleDone(AMOUNT_DATA, I_DAY, 'lesen'), I_DAY, 'lesen', pages(10));
const amountBackup = (change) => {
  const copy = JSON.parse(JSON.stringify(AMOUNT_DATA));
  change(copy, copy.entries[I_DAY].ausdauer.amounts);
  return parseImport(buildExportText(copy, BACKUP_NOW)).ok;
};
// Speicher, wie er nach Etappe H auf dem iPhone steht: Zähler, Unterpunkte, Notizen, Avatar
const V5_STORE = { version: 5, userId: 'owner', habits: [...COUNTER_DATA.habits,
  { ...copyHabit(MWF), steps: [{ id: 's-1', name: 'Kniebeugen' }] }], entries: COUNTER_DATA.entries,
  notes: NOTES, avatar: cleanAvatar(MY_AVATAR), checks: { '2026-12-09': { sport: ['s-1'] } } };
const V5_STORE_TEXT = JSON.stringify(V5_STORE);

const amountCases = [
  ['I-T1/I-T2: App-Start mit Speicher v5 → Version 6, sonst alles gleich (Zähler, Unterpunkte, Notizen, Avatar)',
    loadData(fakeStore({ [V5_KEY]: V5_STORE_TEXT })), { ...V5_STORE, version: 6 }],
  ['I-T1: … gleiche Werte; v5 unverändert; zweiter Start ändert nichts; v5 hat Vorrang vor v4',
    (() => { const store = fakeStore({ [V5_KEY]: V5_STORE_TEXT, [V4_KEY]: V4_STORE_TEXT });
      const first = loadData(store); const text = store.items[STORAGE_KEY]; loadData(store);
      return [JSON.stringify(fingerprint(first)) === JSON.stringify(fingerprint(V5_STORE)),
        store.items[V5_KEY] === V5_STORE_TEXT, store.items[STORAGE_KEY] === text]; })(), [true, true, true]],
  ['I-T3: Speichern schlägt beim Update fehl → Daten trotzdem da, v5 unverändert',
    (() => { const store = fakeStore({ [V5_KEY]: V5_STORE_TEXT }, STORAGE_KEY);
      return [JSON.stringify(loadData(store).entries) === JSON.stringify(V5_STORE.entries),
        store.items[V5_KEY] === V5_STORE_TEXT, STORAGE_KEY in store.items]; })(), [true, true, false]],
  ['I-T4: Backup mit Mengen exportieren und importieren → alles gleich',
    importIntoEmptyApp(buildExportText(AMOUNT_DATA, BACKUP_NOW)).loaded, AMOUNT_DATA],
  ['I-T5: Backup im Format 5 → angenommen, Zähler und Unterpunkte ohne Verlust',
    (({ ok, migrated, data }) => [ok, migrated, data])(parseImport(JSON.stringify({ app: 'agoge', formatVersion: 5, data: V5_STORE }))),
    [true, true, { ...V5_STORE, version: 6 }]],
  ['I-T6: kaputte Mengen oder Einheiten im Backup → abgelehnt; unverändert → angenommen',
    [() => {}, (d, a) => { a[0].values['m-1'] = '5'; }, (d, a) => { a[0].values['m-1'] = 0; }, (d, a) => { a[0].values['m-1'] = -5; },
      (d, a) => { a[0].values = { 'm-9': 5 }; }, (d, a) => { a[0].values = {}; }, (d, a) => { a[0].option = 5; },
      (d, a) => { a.length = 0; }, (d) => { d.habits[0].measures = 'km'; }, (d) => { d.habits[0].measures[0].unit = ''; },
      (d) => { d.habits[0].measures.push({ id: 'm-3', unit: 'x' }); }].map(amountBackup),
    [true, ...Array(10).fill(false)]],

  ['I-T7: 10, dann 20 Seiten → nach der ersten erledigt, zusammen „30 Seiten“',
    (() => { const d = enter(dataOf([READ], {}), I_DAY, [[pages(10)]]); const first = isDone(d, I_DAY, 'lesen');
      return [first, dayText(enter(d, I_DAY, [[pages(20)]]))]; })(), [true, '30 Seiten']],
  ['I-T8: zweimal „−“ → „10 Seiten“, dann offen; ein drittes Mal ändert nichts',
    (() => { const d = enter(dataOf([READ], {}), I_DAY, [[pages(10)], [pages(20)]]);
      removeLastAmount(d, I_DAY, d.habits[0]); const one = dayText(d);
      removeLastAmount(d, I_DAY, d.habits[0]); const two = JSON.stringify(d.entries);
      removeLastAmount(d, I_DAY, d.habits[0]); return [one, two, d.entries]; })(), ['10 Seiten', '{}', {}]],
  ['I-T9: Haken ohne Zahl, 10 Seiten, „−“ → Haken bleibt wie vorher',
    (() => { const d = dataOf([READ], done([I_DAY], 'lesen')); enter(d, I_DAY, [[pages(10)]]);
      removeLastAmount(d, I_DAY, d.habits[0]); return d.entries; })(), done([I_DAY], 'lesen')],
  ['I-T10: 5,2 + 3.1 = 8,3 km; 0,1 + 0,2 = genau 0,3 km',
    [['5,2', '3.1'], ['0,1', '0,2']].map((raws) =>
      sumAmounts(raws.map((raw) => ({ values: { a: checkAmount(raw, 'km').value } }))).a), [8.3, 0.3]],
  ['I-T11: ungültige km-Zahlen abgelehnt, Grenzen erlaubt',
    ['0', '-5', 'abc', '1.000', '5,123', '10000', '1e3', '9999', '0,01', ' 5,2 '].map((raw) => checkAmount(raw, 'km').ok),
    [false, false, false, false, false, false, false, true, true, true]],
  ['I-T11: Seiten und Minuten nur ganze Zahlen; alles leer → Fehler; ein Feld leer ist erlaubt',
    [checkAmount('2,5', 'Seiten').ok, checkAmount('2,5', 'Minuten').ok, checkAmounts(READ, {}).ok,
      checkAmounts(RUN, { 'm-1': '5,2', 'm-2': '' })], [false, false, false, { ok: true, values: { 'm-1': 5.2 } }]],
  ['I-T14: Laufen und Radfahren am selben Tag, Laufen auf Schwimmen ändern → Mengen bleiben',
    (() => { const d = enter(dataOf([RUN], {}), I_DAY, [[{ 'm-1': 5.2 }, 'Laufen'], [{ 'm-1': 20 }, 'Radfahren']]);
      return dayText(setAmountOption(d, I_DAY, 'ausdauer', 0, 'Schwimmen')); })(), 'Schwimmen 5,2 km · Radfahren 20 km'],
  ['I-T14: Auswahl nachträglich setzen löscht keine Mengen',
    (() => { const d = enter(dataOf([RUN], {}), I_DAY, THREE_SPORTS);
      return amountsOn(setDoneWithOption(d, I_DAY, 'ausdauer', 'Laufen'), I_DAY, 'ausdauer').length; })(), 3],
  ['I-T16: Zähler → Mengen → Zähler: Satz zurücknehmen löscht die Menge nicht',
    (() => { const d = dataOf([PUSH], {}); const habit = d.habits[0];
      addSet(d, I_DAY, 'push', 20); setCounter(habit, false); addMeasure(habit, 'Minuten');
      addAmount(d, I_DAY, 'push', pages(10)); removeMeasure(d, 'push', 'm-1'); setCounter(habit, true);
      removeSet(d, I_DAY, 'push'); removeSet(d, I_DAY, 'push');
      return [isDone(d, I_DAY, 'push'), setsOn(d, I_DAY, 'push'), amountsOn(d, I_DAY, 'push')]; })(),
    [true, [], [{ values: { 'm-1': 10 } }]]],
  ['I-T17: Einheit entfernen und wieder anlegen → Werte weg, dann wieder da; Haken bleibt',
    (() => { const d = enter(dataOf([READ], {}), I_DAY, [[pages(30)]]); const habit = d.habits[0];
      removeMeasure(d, 'lesen', 'm-1'); const gone = [dayText(d), isDone(d, I_DAY, 'lesen'), hasMeasures(habit)];
      addMeasure(habit, ' seiten '); return [gone, dayText(d), habit.measures]; })(),
    [['', true, false], '30 Seiten', [{ id: 'm-1', unit: 'Seiten' }]]],
  ['I-T17: ungenutzte Einheit verschwindet ganz; neue Einheit übernimmt keine alten Werte',
    (() => { const d = enter(dataOf([READ], {}), I_DAY, [[pages(30)]]);
      removeMeasure(d, 'lesen', 'm-1'); addMeasure(d.habits[0], 'Minuten'); const text = dayText(d);
      removeMeasure(d, 'lesen', 'm-2'); return [text, d.habits[0].measures]; })(),
    ['', [{ id: 'm-1', unit: 'Seiten', removed: true }]]],
  ['I-T18: von 10 und 20 die erste Eingabe löschen → „20 Seiten“',
    (() => { const d = enter(dataOf([READ], {}), I_DAY, [[pages(10)], [pages(20)]]);
      return dayText(removeAmountAt(d, I_DAY, d.habits[0], 0)); })(), '20 Seiten'],
  ['I-T19: Streak, Joker, Rettung, Kampftage und Prozente mit und ohne Mengen gleich',
    (() => { const habit = { ...DUO, measures: READ.measures };
      const read = (d) => JSON.stringify([T5_TODAY, '2026-12-14'].map((day) => [calculateStreak(DUO, d.entries, day),
        calculateDayStatus(DUO, d.entries, day), calculateBattleDays([DUO], d.entries, day)]));
      const plain = dataOf([DUO], done(T3_DAYS)); const filled = dataOf([habit], {});
      for (const day of T3_DAYS) enter(filled, day, [[pages(10)], [pages(20)]]);
      return read(plain) === read(filled); })(), true],
  ['I-T33: drei Sportarten an einem Tag → alle sichtbar, erledigt, Wochenziel 1/2',
    (() => { const d = enter(dataOf([RUN], {}), I_DAY, THREE_SPORTS);
      return [dayText(d), isDone(d, I_DAY, 'ausdauer'), calculateStreak(RUN, d.entries, I_DAY).weekCount]; })(),
    ['Laufen 5 km · Schwimmen 1 km · Radfahren 45 Min.', true, 1]],
  ['I-T35: danach „−“ → nur Radfahren weg, Tag bleibt erledigt',
    (() => { const d = enter(dataOf([RUN], {}), I_DAY, THREE_SPORTS); removeLastAmount(d, I_DAY, d.habits[0]);
      return [dayText(d), isDone(d, I_DAY, 'ausdauer')]; })(), ['Laufen 5 km · Schwimmen 1 km', true]],
  ['I-T36: alter Eintrag „Laufen“ ohne Menge → bleibt; weitere Sportart kommt dazu',
    (() => { const d = dataOf([RUN], { [I_DAY]: { ausdauer: { done: true, option: 'Laufen' } } });
      return [dayText(d), dayText(enter(d, I_DAY, [[{ 'm-1': 1, 'm-2': 30 }, 'Schwimmen']]))]; })(),
    ['Laufen', 'Laufen · Schwimmen 1 km, 30 Min.']],
  ['I2: Mengen öffnen bei „Gestern vergessen?“ den Kalender; Zeile wird normal einsortiert',
    (() => { const d = dataOf([READ, DUO], {}); const before = todayGroup(READ, d, I_DAY); enter(d, I_DAY, [[pages(10)]]);
      return [needsCalendar(READ), before, todayGroup(READ, d, I_DAY)]; })(), [true, 'open', 'done']],
  ['I1: höchstens 2 Einheiten, nicht doppelt, nicht zugleich mit Zähler, höchstens 20 Zeichen',
    (() => { const habit = copyHabit(DUO); const answers = ['km', 'KM', '', 'x'.repeat(21), 'Liter', 'Seiten'].map((u) => addMeasure(habit, u).ok);
      return [answers, addMeasure(copyHabit(PUSH), 'km').ok]; })(), [[true, false, false, false, true, false], false]],
];

// Auswertung (Etappe I4). A = Lesen in Seiten, B = Ausdauer in km und Minuten (Spec, Abschnitt 18)
const statsA = (change = () => {}) => {
  const d = dataOf([READ], done(['2026-12-05'], 'lesen'));
  for (const [day, list] of Object.entries({ '2026-11-30': [20], '2026-12-01': [10, 20], '2026-12-07': [40],
    '2026-12-09': [15, 25], '2026-12-13': [60], '2026-12-21': [10], '2026-12-22': [10, 20] })) {
    enter(d, day, list.map((value) => [pages(value)]));
  }
  change(d);
  return d;
};
const STATS_B = dataOf([RUN], {});
enter(STATS_B, '2026-12-14', [[{ 'm-1': 5.2, 'm-2': 31 }, 'Laufen']]);
enter(STATS_B, '2026-12-17', [[{ 'm-1': 20, 'm-2': 60 }, 'Radfahren']]);
enter(STATS_B, '2026-12-19', [[{ 'm-1': 3.1 }, 'Laufen']]);
enter(STATS_B, '2026-12-21', [[{ 'm-2': 40 }, 'Schwimmen']]);
// Auswertung als Text
const amountStatsText = (d, { month = '2026-12', today = I_DAY, option = null } = {}) => {
  const habit = d.habits[0];
  const stats = amountStats(d, habit, month, today, option);
  return { month: sumText(habit, stats.month), weeks: stats.weeks.map((w) => [w.from, w.current, sumText(habit, w.sums)]),
    year: sumText(habit, stats.year), average: sumText(habit, stats.average), best: stats.best, options: stats.options, any: stats.any };
};

amountCases.push(
  ['I-T20: Monatssummen November 20, Dezember 210 Seiten',
    ['2026-11', '2026-12'].map((month) => amountStatsText(statsA(), { month }).month), ['20 Seiten', '210 Seiten']],
  ['I-T21: Wochen im Dezember, neueste zuerst; leere Woche fehlt', amountStatsText(statsA()).weeks,
    [['2026-12-21', true, '40 Seiten'], ['2026-12-07', false, '140 Seiten'], ['2026-11-30', false, '50 Seiten']]],
  ['I-T22/I-T23: Jahr 230, bester Tag 13.12. mit 60, Durchschnitt 32,9 (Haken ohne Zahl zählt nicht)',
    (({ year, best, average }) => [year, best, average])(amountStatsText(statsA())),
    ['230 Seiten', { 'm-1': { day: '2026-12-13', value: 60 } }, '32,9 Seiten']],
  ['I-T24: am 15.12. ebenfalls 60 → bester Tag bleibt der 13.12.',
    amountStatsText(statsA((d) => enter(d, '2026-12-15', [[pages(60)]]))).best['m-1'].day, '2026-12-13'],
  ['I-T25: Jahreswechsel: Woche zählt voll, Jahre getrennt',
    (() => { const d = enter(enter(dataOf([READ], {}), '2026-12-31', [[pages(10)]]), '2027-01-01', [[pages(20)]]);
      const [a, b] = ['2026-12', '2027-01'].map((month) => amountStatsText(d, { month, today: '2027-01-02' }));
      return [a.weeks[0][2], b.weeks[0][2], a.year, b.year]; })(), ['30 Seiten', '30 Seiten', '10 Seiten', '20 Seiten']],
  ['I-T26: Woche 14.–20.12. 28,3 km · 91 Min.; Wochenziel 3/2',
    [amountStatsText(STATS_B).weeks[1], calculateStreak(RUN, STATS_B.entries, '2026-12-20').weekCount],
    [['2026-12-14', false, '28,3 km · 91 Min.'], 3]],
  ['I-T27: Jahr, alle Sportarten',
    (({ year, average, options }) => [year, average, options])(amountStatsText(STATS_B)),
    ['28,3 km · 131 Min.', '9,4 km · 43,7 Min.', ['Laufen', 'Radfahren', 'Schwimmen']]],
  ['I-T28: Jahr, nur Laufen',
    (({ year, average, best }) => [year, average, best['m-1']])(amountStatsText(STATS_B, { option: 'Laufen' })),
    ['8,3 km · 31 Min.', '4,2 km · 31 Min.', { day: '2026-12-14', value: 5.2 }]],
  ['I-T29: nur Haken ohne Zahl → keine Mengen', amountStatsText(dataOf([READ], done([I_DAY], 'lesen'))).any, false],
  ['I-T34: Beispieltag: alle, nur Laufen, nur Radfahren',
    [null, 'Laufen', 'Radfahren'].map((option) => amountStatsText(enter(dataOf([RUN], {}), I_DAY, THREE_SPORTS), { option }).month),
    ['6 km · 45 Min.', '5 km', '45 Min.']],
  ['I-T4: gleiche Auswertung nach Export und Import',
    amountStatsText(importIntoEmptyApp(buildExportText(STATS_B, BACKUP_NOW)).loaded), amountStatsText(STATS_B)],
);

for (const [name, actual, expected] of amountCases) showCase(name, actual, expected);

// C-T28: Die Vorschau kann keine echten Daten lesen oder speichern
async function runPreviewSafetyTest() {
  const get = async (path) => (await fetch(path, { cache: 'no-store' })).text();
  const [html, script, index] = await Promise.all([get('vorschau.html'), get('vorschau.js'), get('index.html')]);
  showCase('C-T28: Vorschau lädt storage.js nicht und fasst den Speicher nicht an',
    [html.includes('src="storage.js"'), /localStorage|setItem|saveData|replaceAllData/.test(script)], [false, false]);
  showCase('C-T28: index.html?vorschau=avatar leitet zur Vorschau-Seite',
    index.includes("get('vorschau') === 'avatar') location.replace('vorschau.html')"), true);
}
runPreviewSafetyTest();

// ---------- Etappe K1: Zurück-Wischen (swipe.js), Bildschirmbreite 375 ----------
showCase('K-T1: langsam 130 nach rechts → zurück (Grenze 125)',
  [swipeCanStart(10, 1), swipeKind(130, 5), swipeGoesBack(130, 1000, 375), swipeGoesBack(125, 1000, 375)],
  [true, 'swipe', true, true]);
showCase('K-T2: langsam 100 → bleibt; auch 124', [swipeGoesBack(100, 1000, 375), swipeGoesBack(124, 1000, 375)], [false, false]);
showCase('K-T3: schnell 60 in 0,1 s → zurück; schnell, aber nur 49 → bleibt',
  [swipeGoesBack(60, 100, 375), swipeGoesBack(49, 50, 375)], [true, false]);
showCase('K-T4: Start bei 30 zählt, bei 31 nicht', [swipeCanStart(30, 1), swipeCanStart(31, 1)], [true, false]);
showCase('K-T5: vor allem senkrecht → scrollen; kaum bewegt → noch offen',
  [swipeKind(20, 60), swipeKind(20, -20), swipeKind(7, 3)], ['other', 'other', 'open']);
showCase('K-T6: nach links oder zwei Finger → kein Zurück', [swipeKind(-80, 0), swipeCanStart(10, 2)], ['other', false]);

// ---------- A-T24: echtes Backup aus private/ (nur lokal auf dem Mac) ----------
// Die Sollwerte in private/a-t24-erwartet.json wurden VOR dem Umbau (Code-Stand 5ea4358)
// aus dem echten Backup berechnet. Beide Dateien liegen nur in private/ und kommen
// nie ins Repository. Fehlen sie (z. B. auf GitHub Pages), wird der Test übersprungen.
async function runRealBackupTest() {
  const response = await fetch('private/a-t24-erwartet.json', { cache: 'no-store' }).catch(() => null);
  if (!response || !response.ok) {
    showNote('– A-T24 übersprungen: kein echtes Backup in private/ (gibt es nur lokal auf dem Mac)');
    return;
  }
  const reference = await response.json();
  const backupText = await (await fetch(`private/${reference.source}`, { cache: 'no-store' })).text();

  // Weg 1: wie beim App-Update – Altdaten v1 im Speicher werden migriert
  const v1Text = JSON.stringify(JSON.parse(backupText).data);
  const store = fakeStore({ [LEGACY_KEY]: v1Text });
  const migrated = loadData(store);
  // Weg 2: die Backup-Datei wird importiert
  const imported = parseImport(backupText).data;
  // Weg 3 (Etappe B): so steht es heute auf dem iPhone – Speicher Version 2 – und
  // wird beim Update auf Version 3 übernommen
  const v2Text = JSON.stringify(migrateV1(JSON.parse(v1Text)));
  const storeV2 = fakeStore({ [V2_KEY]: v2Text });
  const fromV2 = loadData(storeV2);
  // Weg 4 (Etappe C): so steht es nach Etappe B auf dem iPhone – Speicher Version 3 –
  // und wird beim Update auf Version 4 übernommen
  const v3Text = JSON.stringify(migrateV2(JSON.parse(v2Text)));
  const storeV3 = fakeStore({ [V3_KEY]: v3Text });
  const fromV3 = loadData(storeV3);

  // Weg 5 (Etappe E3): so steht es nach Etappe E2 auf dem iPhone – Speicher Version 4
  const v4Text = JSON.stringify(migrateV3(JSON.parse(v3Text)));
  const storeV4 = fakeStore({ [V4_KEY]: v4Text });
  const fromV4 = loadData(storeV4);

  // Weg 6 (Etappe I): so steht es nach Etappe H auf dem iPhone – Speicher Version 5
  const v5Text = JSON.stringify(migrateV4(JSON.parse(v4Text)));
  const storeV5 = fakeStore({ [V5_KEY]: v5Text });
  const fromV5 = loadData(storeV5);

  // Seit Etappe E2 haben auch Wochenziele Joker. Die alten Sollwerte kennen dort nur
  // "null"; an allen drei Ständen ist es der eine Start-Joker (Start 05.12., nie ein
  // Wochen-Streak, nächste Gutschrift erst am 28.12.). Alles andere muss gleich bleiben.
  const withWeeklyJoker = (list) => list.map((item) => (item.status.weeks
    ? { ...item, result: { ...item.result, jokers: 1 } } : item));
  for (const [day, oldExpected] of Object.entries(reference.expected)) {
    const expected = withWeeklyJoker(oldExpected);
    showCase(`A-T24: echtes Backup, App-Update, Stand ${day} → gleiche Streaks, Joker, Kalendertage`,
      fingerprint(migrated, day), expected);
    showCase(`A-T24: echtes Backup, Import der Datei, Stand ${day} → gleiche Werte`,
      fingerprint(imported, day), expected);
    showCase(`B-T17: echtes Backup, Update Speicher v2 → v3, Stand ${day} → gleiche Werte`,
      fingerprint(fromV2, day), expected);
    showCase(`C-T23: echtes Backup, Update Speicher v3 → v4, Stand ${day} → gleiche Werte`,
      fingerprint(fromV3, day), expected);
  }
  for (const [day, oldExpected] of Object.entries(reference.expected)) {
    showCase(`E-T13: echtes Backup, Update Speicher v4 → v5, Stand ${day} → gleiche Werte`,
      fingerprint(fromV4, day), withWeeklyJoker(oldExpected));
    showCase(`I-T1: echtes Backup, Update Speicher v5 → v6, Stand ${day} → gleiche Werte`,
      fingerprint(fromV5, day), withWeeklyJoker(oldExpected));
  }
  showCase('I-T1: Speicher v5 nach dem Update unverändert, jetzt Version 6',
    [storeV5.items[V5_KEY] === v5Text, fromV5.version], [true, 6]);
  showCase('E-T13: Speicher v4 nach dem Update unverändert, jetzt Version 6',
    [storeV4.items[V4_KEY] === v4Text, fromV4.version], [true, 6]);
  showCase('B-T17: Speicher v2 nach dem Update unverändert, ohne Notizen (seit Etappe I: Version 6)',
    [storeV2.items[V2_KEY] === v2Text, fromV2.version, fromV2.notes], [true, 6, {}]);
  showCase('C-T23: Speicher v3 nach dem Update unverändert, v6 mit Standard-Skin',
    [storeV3.items[V3_KEY] === v3Text, fromV3.version, fromV3.avatar], [true, 6, DEFAULT_AVATAR]);
  showCase('A-T24: alter Schlüssel nach der Migration unverändert',
    store.items[LEGACY_KEY] === v1Text, true);
}

runRealBackupTest();

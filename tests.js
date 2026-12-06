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
function weekly(streak, weekCount, weekTarget) {
  return { streak, jokers: null, rescueUntil: null, weekCount, weekTarget };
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
const BACKUP_DATA = {
  version: 1,
  userId: 'owner',
  entries: mergeEntries(
    done(T3_DAYS),
    done(T6_KRAFT, 'kraft'),
    { '2026-12-09': { ausdauer: { done: true, option: 'Laufen' } } },
  ),
};
const BACKUP_HABITS = [DUO, KRAFT, AUSDAUER];
const BACKUP_TODAY = '2026-12-13';
const BACKUP_NOW = new Date(2026, 11, 13, 20, 15, 0); // So 13.12.2026, 20:15 Uhr
const BACKUP_TEXT = buildExportText(BACKUP_DATA, BACKUP_NOW);

// Alles, was die App aus den Daten anzeigt: Streak, Joker, Rettung, Kalendertage
function fingerprint(entries) {
  return BACKUP_HABITS.map((habit) => ({
    id: habit.id,
    result: calculateStreak(habit, entries, BACKUP_TODAY),
    status: calculateDayStatus(habit, entries, BACKUP_TODAY),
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

const OLD_STORE_TEXT = JSON.stringify({ version: 1, userId: 'owner', entries: done(MO_FR) });

// Kaputte oder fremde Dateien (A-T2): [Beschreibung, Dateiinhalt]
const backupWith = (changes) => JSON.stringify({ ...JSON.parse(BACKUP_TEXT), ...changes });
const dataWith = (entries) => backupWith({ data: { version: 1, userId: 'owner', entries } });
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
  ['Datenteil mit falscher Version', backupWith({ data: { ...BACKUP_DATA, version: 7 } })],
  ['Einträge als Liste', backupWith({ data: { ...BACKUP_DATA, entries: [] } })],
  ['ungültiges Datum 2026-13-45', dataWith({ '2026-13-45': { duolingo: { done: true } } })],
  ['Datum 30.02.', dataWith({ '2026-02-30': { duolingo: { done: true } } })],
  ['Datum in falschem Format', dataWith({ '07.12.2026': { duolingo: { done: true } } })],
  ['Tag ist kein Objekt', dataWith({ '2026-12-07': true })],
  ['done ist Text', dataWith({ '2026-12-07': { duolingo: { done: 'ja' } } })],
  ['Eintrag ohne done', dataWith({ '2026-12-07': { duolingo: {} } })],
  ['Option ist eine Zahl', dataWith({ '2026-12-09': { ausdauer: { done: true, option: 5 } } })],
  ['leere Gewohnheits-Kennung', dataWith({ '2026-12-07': { '': { done: true } } })],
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
  ['T11: Mo 28. morgens → „0/3“, Wochen-Streak 0',
    calculateStreak(KRAFT, done(T11_KRAFT, 'kraft'), '2026-12-28'), weekly(0, 0, 3)],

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
  ['A-T9: Dateiname am 06.12.2026 → agoge-backup-v1-2026-12-06.json',
    exportFileName('2026-12-06'), 'agoge-backup-v1-2026-12-06.json'],
  ['Export: Kennung, Formatversion und Zeitpunkt stehen in der Datei',
    (({ app, formatVersion, exportedAt }) => ({ app, formatVersion, exportedAt }))(JSON.parse(BACKUP_TEXT)),
    { app: 'agoge', formatVersion: 1, exportedAt: '2026-12-13T20:15:00' }],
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
    parseImport(BACKUP_TEXT).summary, { habits: 3, entries: 9, from: '2026-12-07', to: '2026-12-13' }],
  ['Import: Exportzeitpunkt wird für die Rückfrage gelesen',
    parseImport(BACKUP_TEXT).exportedAt, '2026-12-13T20:15:00'],
  ['Import: Einträge mit done: false werden weggelassen',
    parseImport(dataWith({ '2026-12-07': { duolingo: { done: true }, kraft: { done: false } },
      '2026-12-08': { kraft: { done: false } } })).data.entries,
    { '2026-12-07': { duolingo: { done: true } } }],
  ['Import: leeres Backup ist gültig, Vorschau 0 Einträge',
    parseImport(dataWith({})).summary, { habits: 0, entries: 0, from: null, to: null }],

  ['A-T1: Import in leere App → gleiche Streaks, Joker, Rettung und Kalendertage',
    fingerprint(importIntoEmptyApp(BACKUP_TEXT).loaded.entries), fingerprint(BACKUP_DATA.entries)],
  ['A-T1: Kontrolle, dass der Vergleich etwas prüft (Duolingo: Streak 2, Rettung bis 18.12.)',
    fingerprint(importIntoEmptyApp(BACKUP_TEXT).loaded.entries)[0].result, result(2, 0, '2026-12-18')],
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
let passed = 0;

for (const [name, actual, expected] of cases) {
  // Vergleich als Text, damit auch ganze Ergebnisse { streak, jokers, rescueUntil } klappen
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) passed += 1;

  const item = document.createElement('li');
  item.className = ok ? 'pass' : 'fail';
  item.textContent = (ok ? '✓ ' : '✗ ') + name +
    (ok ? '' : `  (erhalten: ${JSON.stringify(actual)}, erwartet: ${JSON.stringify(expected)})`);
  list.appendChild(item);
}

const summary = document.getElementById('summary');
summary.textContent = `${passed} von ${cases.length} Tests bestanden`;
summary.className = passed === cases.length ? 'pass' : 'fail';

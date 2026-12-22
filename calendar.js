// calendar.js
// Monatskalender einer Gewohnheit: zeigt jeden Tag mit Zustand und erlaubt,
// vergangene Tage nachträglich abzuhaken oder den Haken zu entfernen.
// Danach wird alles aus den Rohdaten neu berechnet (Streak, Joker, Rettung).
//
// Seit Etappe B gibt es zwei Modi (Umschalter über dem Kalender):
//   "Abhaken" – Antippen hakt ab bzw. entfernt den Haken (wie bisher)
//   "Notiz"   – Antippen öffnet unter dem Kalender die Notiz zu diesem Tag.
//   "Punkte"  – (Etappe E3b, nur bei Gewohnheiten mit Unterpunkten) Antippen öffnet
//               die Unterpunkte dieses Tages.
// Eine Notiz ändert den Erledigt-Status nie (sie steht getrennt in data.notes).
//
// Nutzt aus app.js: data, shownDay (heute), render(), hintText()
// Nutzt aus data-view.js: renderDataView() (wenn der Kalender aus der Verwaltung kommt)

const todayView = document.getElementById('today-view');
const calendarView = document.getElementById('calendar-view');
const calTitle = document.getElementById('cal-title');
const calMonthLabel = document.getElementById('cal-month');
const calGrid = document.getElementById('cal-grid');
const calPicker = document.getElementById('cal-picker');
const calSummary = document.getElementById('cal-summary');
const calStats = document.getElementById('cal-stats');
const calLegend = document.querySelector('.cal-legend');
const calPrev = document.getElementById('cal-prev');
const calNext = document.getElementById('cal-next');
const calNote = document.getElementById('cal-note');
const calNotes = document.getElementById('cal-notes');
const calModeButtons = document.querySelectorAll('.cal-mode-button[data-mode]');

const STATUS_LABELS = {
  done: 'erledigt',
  joker: 'Joker-Tag',
  rescued: 'gerettet',
  missed: 'verpasst',
  open: 'heute, noch offen',
  empty: 'nicht abgehakt',
  off: 'nicht fällig',
  paused: 'archiviert',
};

let calHabit = null;      // Gewohnheit, deren Kalender offen ist
let calMonth = null;      // angezeigter Monat als "JJJJ-MM"
let calPickerDay = null;  // Tag, für den gerade die Auswahl (z. B. Laufen) oder der Zähler offen ist
let calReps = null;       // Stückzahl für den nächsten Satz an diesem Tag (Zähler)
let calAmount = newCalAmount(); // Mengen des geöffneten Tages: Eingetipptes, Hinweis, offene Frage
let calRange = 'month';   // Auswertung der Mengen: "month" oder "year"
let calSport = null;      // Auswertung der Mengen: nur diese Sportart (null = alle)
let calReturnView = null; // Ansicht, zu der "Fertig" zurückführt
let calMode = 'check';    // "check" = Abhaken, "note" = Notiz, "steps" = Unterpunkte
let calNoteDay = null;    // Tag, dessen Notiz bzw. Unterpunkte gerade offen sind
let calFocusDay = null;   // Tag, der aus der 12-Monats-Übersicht angetippt wurde (markiert)
const calHelp = document.querySelector('.cal-help');

// raws = eingetippte Zahlen, error = Hinweis dazu, ask = offene Frage:
//   "amount" = Sportart für die Menge, "tick" = Sportart für den Haken, "clear" = Haken und Mengen entfernen?
function newCalAmount() {
  return { raws: {}, error: '', ask: null };
}

// Zeigt ein Tipp auf diesen Tag die Mengen, statt gleich abzuhaken? Auch dann, wenn die Einheiten
// inzwischen entfernt sind, aber noch Mengen gespeichert sind: Sie dürfen nie still verschwinden.
function usesAmountPanel(habit, day) {
  return !isCounter(habit) && (hasMeasures(habit) || amountsOn(data, day, habit.id).length > 0);
}

// ---------- Öffnen und Schließen ----------

// returnView: Ansicht, aus der der Kalender geöffnet wurde (Heute-Liste oder Daten)
function openCalendar(habitId, returnView = todayView) {
  calHabit = findHabit(data, habitId);
  calMonth = shownDay.slice(0, 7); // Monat von heute
  calPickerDay = null;
  calMode = 'check';
  calRange = 'month';
  calSport = null;
  calNoteDay = null;
  calFocusDay = null;
  calReturnView = returnView;
  returnView.hidden = true;
  calendarView.hidden = false;
  window.scrollTo(0, 0);
  renderCalendar();
}

// Kalender direkt an einem Tag öffnen, mit aufgeklappter Auswahl bzw. Zähler
// (aus der Karte "Gestern vergessen?", Etappe H2)
function openCalendarOn(habitId, day) {
  openCalendar(habitId);
  calMonth = day.slice(0, 7); // gestern kann im Vormonat liegen
  renderCalendar();
  calGrid.querySelector(`[data-day="${day}"]`).click();
}

// Zurück aus der 12-Monats-Übersicht: Kalender im Monat des Tages, Tag markiert.
// day = null: einfach zurück zum zuletzt gezeigten Monat.
function showCalendarAt(day) {
  if (day) {
    calMonth = day.slice(0, 7);
    calFocusDay = day;
    calPickerDay = null;
    calNoteDay = null;
  }
  calendarView.hidden = false;
  window.scrollTo(0, 0);
  renderCalendar();
}

function closeCalendar() {
  calendarView.hidden = true;
  calReturnView.hidden = false;
  calHabit = null;
  render(); // Heute-Liste mit den neu berechneten Werten zeichnen
  if (calReturnView === dataView) renderDataView();
}

// Archivierte Gewohnheiten zeigen ihren Kalender nur zum Ansehen
function calendarReadOnly(habit) {
  return isArchivedNow(habit);
}

// ---------- Monat umrechnen ----------

function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function daysInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
}

// ---------- Zeichnen ----------

function renderCalendar() {
  const habit = calHabit;
  const today = shownDay;
  const isWeekly = habit.rhythm === 'weekly';
  const { days, weeks } = calculateDayStatus(habit, data.entries, today);

  calTitle.textContent = habit.name;
  calMonthLabel.textContent = monthLabel(calMonth);
  // Blättern nur zwischen Startmonat und aktuellem Monat
  calPrev.disabled = calMonth <= habit.startDate.slice(0, 7);
  calNext.disabled = calMonth >= today.slice(0, 7);

  calGrid.innerHTML = '';
  calGrid.classList.toggle('weekly', isWeekly);
  calLegend.classList.toggle('weekly', isWeekly);
  calLegend.classList.toggle('no-rest-days', habit.rhythm !== 'weekdays'); // "nicht fällig" nur bei Wochentagen
  calHelp.textContent = helpText(habit);
  for (const button of calModeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === calMode));
    if (button.dataset.mode === 'steps') button.hidden = !(habit.steps && habit.steps.length);
  }
  document.getElementById('cal-legend-dot').textContent =
    calMode === 'steps' ? 'Unterpunkte abgehakt' : 'mit Notiz';

  // Kopfzeile Mo–So (bei Wochenzielen plus Spalte "Woche")
  const headers = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  if (isWeekly) headers.push('Woche');
  for (const label of headers) {
    const cell = document.createElement('div');
    cell.className = 'cal-head';
    cell.textContent = label;
    calGrid.appendChild(cell);
  }

  // Alle Zellen des Monats, aufgefüllt zu ganzen Wochen (Mo–So)
  const firstDay = `${calMonth}-01`;
  const lastDay = `${calMonth}-${String(daysInMonth(calMonth)).padStart(2, '0')}`;
  const gridStart = weekStartOf(firstDay);
  const gridEnd = addDays(weekStartOf(lastDay), 6);

  for (let day = gridStart; day <= gridEnd; day = addDays(day, 1)) {
    if (day < firstDay || day > lastDay) {
      const blank = document.createElement('div');
      blank.className = 'cal-blank';
      calGrid.appendChild(blank);
    } else {
      // Kleiner Punkt am Tag: Notiz vorhanden bzw. im Modus "Punkte" etwas abgehakt
      const marked = calMode === 'steps'
        ? checkedSteps(data, day, habit.id).length > 0
        : noteFor(data, day, habit.id) !== null;
      calGrid.appendChild(buildDayCell(habit, day, days[day], today, marked));
    }

    // Am Sonntag: bei Wochenzielen den Wochenstand anhängen
    if (isWeekly && weekdayOf(day) === 7) {
      calGrid.appendChild(buildWeekCell(weeks[weekStartOf(day)]));
    }
  }

  renderCalendarPicker(habit);
  if (calMode === 'steps') renderCalendarSteps(habit, today);
  else renderCalendarNote(habit);
  renderCalendarSummary(habit, today);
  renderCalendarStats(habit, today);
  renderMonthNotes(habit);
}

function helpText(habit) {
  if (calMode === 'steps') {
    return calendarReadOnly(habit)
      ? 'Archiviert – Unterpunkte nur zum Ansehen. Tippe einen Tag mit Punkt an.'
      : 'Tippe einen Tag an, um Unterpunkte nachzutragen. Der Haken bleibt, wie er ist.';
  }
  if (calMode === 'note') {
    return calendarReadOnly(habit)
      ? 'Archiviert – Notizen nur zum Lesen. Tippe einen Tag mit Punkt an.'
      : 'Tippe einen Tag an, um eine Notiz zu schreiben, zu ändern oder zu löschen. Der Haken bleibt, wie er ist.';
  }
  if (isCounter(habit) && !calendarReadOnly(habit)) {
    return 'Tippe einen Tag an, um Sätze nachzutragen oder zurückzunehmen.';
  }
  if (hasMeasures(habit) && !calendarReadOnly(habit)) {
    return 'Tippe einen Tag an, um Mengen nachzutragen, zu ändern oder zu löschen.';
  }
  return calendarReadOnly(habit)
    ? 'Archiviert – nur zum Ansehen. Zum Bearbeiten erst wiederherstellen.'
    : 'Tippe einen Tag an, um ihn nachträglich abzuhaken oder den Haken zu entfernen.';
}

// Darf dieser Tag im aktuellen Modus angetippt werden?
//   Abhaken: fällige Tage vom Starttag bis heute, Gewohnheit nicht archiviert
//   Notiz und Punkte: alle Tage vom Starttag bis heute (auch Ruhetage und archivierte Tage);
//            bei archivierten Gewohnheiten nur markierte Tage (zum Lesen)
function isTappable(habit, day, status, today, marked) {
  if (day < habit.startDate || day > today) return false;
  if (calMode !== 'check') return !calendarReadOnly(habit) || marked;
  return status !== 'off' && status !== 'paused' && !calendarReadOnly(habit);
}

function longDate(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}

// Eine Tageszelle. Markierte Tage bekommen einen kleinen Punkt (Klasse has-note).
function buildDayCell(habit, day, status, today, marked) {
  const tappable = isTappable(habit, day, status, today, marked);
  const cell = document.createElement(tappable ? 'button' : 'div');
  const dayNumber = Number(day.slice(8, 10));

  cell.className = 'cal-day' + (status ? ` ${status}` : ' outside');
  if (day === today) cell.classList.add('today');
  if (day === calPickerDay || day === calNoteDay || day === calFocusDay) cell.classList.add('selected');
  if (marked) cell.classList.add('has-note');
  cell.textContent = dayNumber;

  if (tappable) {
    cell.type = 'button';
    cell.dataset.day = day;
    const noteText = marked ? (calMode === 'steps' ? ', Unterpunkte abgehakt' : ', mit Notiz') : '';
    cell.setAttribute('aria-label', `${longDate(day)}: ${STATUS_LABELS[status] || ''}${noteText}`);
  }
  return cell;
}

// Wochenstand neben der Kalenderzeile, z. B. "3/3 ✓", "1/2" oder "2/3 J" (Joker-Woche).
// Eine gerettete Woche ist orange.
function buildWeekCell(week) {
  const cell = document.createElement('div');
  cell.className = 'cal-week';
  if (week) {
    const reached = week.count >= week.target;
    const isJoker = week.state === 'joker';
    cell.textContent = `${week.count}/${week.target}${reached ? ' ✓' : ''}${isJoker ? ' J' : ''}`;
    if (reached || isJoker) cell.classList.add('reached');
    if (week.state === 'rescued') cell.classList.add('rescued');
    if (week.state) cell.title = isJoker ? 'Joker-Woche' : 'gerettete Woche';
  }
  return cell;
}

// Auswahl (z. B. Laufen/Radfahren/Schwimmen) für einen nachgetragenen Tag
function renderCalendarPicker(habit) {
  calPicker.innerHTML = '';
  if (!calPickerDay) return;

  const label = document.createElement('p');
  label.className = 'cal-picker-label';
  label.textContent = `${longDate(calPickerDay)}:`;
  calPicker.appendChild(label);

  if (isCounter(habit)) {
    const sets = setsOn(data, calPickerDay, habit.id);
    const done = isDone(data, calPickerDay, habit.id);
    label.textContent += ` ${setsText(sets, unitOf(habit)) || (done ? 'erledigt' : 'kein Satz')}`;
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'set-add';
    add.textContent = '+ Satz';
    const bar = buildCounterBar(calReps, done, unitOf(habit)); // aus app.js
    bar.classList.add('cal-counter');
    bar.appendChild(add);
    calPicker.appendChild(bar);
    return;
  }

  if (usesAmountPanel(habit, calPickerDay)) {
    renderAmountPanel(habit, calPickerDay, label);
    return;
  }

  const picker = buildPicker(habit); // aus app.js, dieselben Knöpfe wie in der Liste
  picker.classList.add('cal-options');
  calPicker.appendChild(picker);
}

// Mengen eines Tages (Etappe I): jede Eingabe einzeln mit "✕", Felder zum Nachtragen, Haken
function renderAmountPanel(habit, day, label) {
  const hasOptions = Boolean(habit.options && habit.options.length);
  const done = isDone(data, day, habit.id);
  const inputs = visibleAmounts(data, day, habit);
  const ticked = chosenOption(data, day, habit.id);
  label.textContent += ` ${amountDayText(data, day, habit) || (done ? 'erledigt' : 'nichts eingetragen')}`;

  const list = document.createElement('ul');
  list.className = 'amount-list';
  // Eine Zeile: Sportart (änderbar), Menge, "✕". index = null: der Haken ohne Zahl
  const addLine = (option, text, index) => {
    const item = document.createElement('li');
    if (hasOptions) {
      const select = document.createElement('select');
      select.className = 'text-input amount-option';
      select.setAttribute('aria-label', 'Sportart');
      if (index !== null) select.dataset.index = index;
      for (const name of new Set([...habit.options, option].filter(Boolean))) select.add(new Option(name, name));
      select.value = option;
      item.appendChild(select);
    }
    const value = document.createElement('span');
    value.textContent = text;
    item.appendChild(value);
    if (index !== null) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'manage-button arrow danger-text amount-delete';
      remove.dataset.index = index;
      remove.textContent = '✕';
      remove.setAttribute('aria-label', `${option ? `${option} ` : ''}${text} löschen`);
      item.appendChild(remove);
    }
    list.appendChild(item);
  };
  if (hasOptions && ticked) addLine(ticked, 'ohne Zahl', null);
  for (const { option, values, index } of inputs) addLine(option, sumText(habit, values), index);
  if (list.children.length > 0) calPicker.appendChild(list);

  if (hasMeasures(habit)) {
    const bar = buildAmountBar(habit, calAmount.raws, inputs.length > 0, calAmount.error); // aus app.js
    bar.classList.add('cal-amount');
    calPicker.appendChild(bar);
  }
  if (calAmount.ask === 'clear') {
    calPicker.appendChild(buildClearQuestion(habit, day)); // aus app.js
  } else if (calAmount.ask) {
    const picker = buildPicker(habit);
    picker.classList.add('cal-options');
    calPicker.appendChild(picker);
  } else {
    const tick = document.createElement('button');
    tick.type = 'button';
    tick.className = 'data-button secondary amount-tick';
    tick.textContent = done ? 'Haken entfernen' : 'Ohne Zahl abhaken';
    calPicker.appendChild(tick);
  }
}

// Notiz zum gewählten Tag: Textfeld mit Speichern / Löschen / Abbrechen,
// bei archivierten Gewohnheiten nur der Text.
function renderCalendarNote(habit) {
  calNote.innerHTML = '';
  if (!calNoteDay) return;
  const note = noteFor(data, calNoteDay, habit.id);

  const box = document.createElement('div');
  box.className = 'cal-note-box';
  const label = document.createElement('label');
  label.className = 'cal-picker-label';
  label.htmlFor = 'cal-note-input';
  label.textContent = `Notiz für ${longDate(calNoteDay)}:`;
  box.appendChild(label);

  if (calendarReadOnly(habit)) {
    const text = document.createElement('p');
    text.className = 'cal-note-text';
    text.textContent = note || 'Keine Notiz.';
    box.appendChild(text);
    calNote.appendChild(box);
    return;
  }

  const input = document.createElement('textarea');
  input.id = 'cal-note-input';
  input.className = 'text-input cal-note-input';
  input.rows = 3;
  input.maxLength = MAX_NOTE_LENGTH;
  input.value = note || '';
  input.placeholder = 'z. B. nur 10 Minuten, Knie zwickt';

  const counter = document.createElement('p');
  counter.className = 'cal-note-counter';
  const updateCounter = () => { counter.textContent = `${input.value.length}/${MAX_NOTE_LENGTH}`; };
  input.addEventListener('input', updateCounter);
  updateCounter();

  const error = document.createElement('p');
  error.className = 'data-status error cal-note-error';

  const buttons = document.createElement('div');
  buttons.className = 'confirm-buttons';
  const button = (action, text, extraClass) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `data-button ${extraClass}`.trim();
    b.dataset.noteAction = action;
    b.textContent = text;
    return b;
  };
  buttons.appendChild(button('cancel', 'Abbrechen', 'secondary'));
  if (note !== null) buttons.appendChild(button('delete', 'Löschen', 'secondary danger-outline'));
  buttons.appendChild(button('save', 'Speichern', ''));

  box.append(input, counter, error, buttons);
  calNote.appendChild(box);
}

// Unterpunkte des gewählten Tages zum Nachtragen (steps.js, Liste aus app.js)
function renderCalendarSteps(habit, today) {
  calNote.innerHTML = '';
  if (!calNoteDay) return;
  const steps = stepsForDay(data, habit, calNoteDay, today);
  const label = document.createElement('p');
  label.className = 'cal-picker-label';
  label.textContent = `${longDate(calNoteDay)}: ${stepsCount(steps)} Unterpunkte`;
  const list = buildStepList(steps, calendarReadOnly(habit));
  list.classList.add('cal-steps');
  calNote.append(label, list);
}

// Liste der Notizen im angezeigten Monat (zum Lesen, auch im Modus "Abhaken")
function renderMonthNotes(habit) {
  calNotes.innerHTML = '';
  const days = Object.keys(data.notes || {})
    .filter((day) => day.startsWith(calMonth) && noteFor(data, day, habit.id) !== null)
    .sort();
  for (const day of days) {
    const item = document.createElement('li');
    const date = document.createElement('span');
    date.className = 'cal-notes-date';
    const [y, m, d] = day.split('-').map(Number);
    date.textContent = new Date(y, m - 1, d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric' })
      .replace(',', '');
    const text = document.createElement('span');
    text.textContent = noteFor(data, day, habit.id);
    item.append(date, text);
    calNotes.appendChild(item);
  }
}

// Zusammenfassung unter dem Kalender, neu berechnet nach jeder Änderung
function renderCalendarSummary(habit, today) {
  const result = calculateStreak(habit, data.entries, today);
  const parts = [];
  const unit = habit.rhythm === 'weekly' ? (result.streak === 1 ? ' Woche' : ' Wochen') : (result.streak === 1 ? ' Tag' : ' Tage');
  parts.push(`🔥 Streak ${result.streak}${unit}`);
  const hint = hintText(habit, result, null);
  if (hint) parts.push(hint);
  calSummary.textContent = parts.join(' · ');
  calSummary.classList.toggle('rescue', Boolean(result.rescueUntil));
}

// Auswertung unter dem Kalender: für den Zähler (Etappe G2) oder für Mengen (Etappe I)
function renderCalendarStats(habit, today) {
  const counter = isCounter(habit);
  calStats.hidden = !counter && !hasMeasures(habit);
  if (calStats.hidden) return;
  const list = document.getElementById('cal-stats-list');
  list.innerHTML = '';
  const addLine = (label, value) => {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'cal-stats-label';
    name.textContent = label;
    const text = document.createElement('span');
    text.textContent = value;
    item.append(name, text);
    list.appendChild(item);
  };
  const hasValues = counter ? renderCounterStats(habit, today, addLine) : renderAmountStats(habit, today, addLine);
  document.getElementById('cal-stats-controls').hidden = counter || !hasValues;
  const empty = document.getElementById('cal-stats-empty');
  empty.hidden = hasValues;
  empty.textContent = counter ? 'Noch keine Sätze gezählt.' : 'Noch keine Mengen eingetragen.';
}

const shortDay = (day) => `${day.slice(8, 10)}.${day.slice(5, 7)}.`;
const weekLabel = (week) => (week.current ? 'Diese Woche' : `${shortDay(week.from)}–${shortDay(week.to)}`);
const dayWithWeekday = (day) => `${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][weekdayOf(day) - 1]} ${germanDate(day)}`;

// Zähler: Monat, Wochen und bester Tag (counterStats in counter.js). Ergebnis: gibt es Sätze?
function renderCounterStats(habit, today, addLine) {
  const stats = counterStats(data, habit.id, calMonth, today);
  const unit = unitOf(habit);
  if (!stats.best) return false;
  addLine(monthLabel(calMonth), setsText(stats.month, unit) || 'keine Sätze');
  for (const week of stats.weeks) addLine(weekLabel(week), setsText(week.sets, unit));
  addLine('Bester Tag', `${dayWithWeekday(stats.best.day)}: ${setsText(stats.best.sets, unit)}`);
  return true;
}

// Mengen: Monat mit Wochen oder das Jahr (amountStats in amounts.js). Ergebnis: gibt es Mengen?
function renderAmountStats(habit, today, addLine) {
  let stats = amountStats(data, habit, calMonth, today, calSport);
  if (calSport && !stats.options.includes(calSport)) { // letzte Menge dieser Sportart gelöscht
    calSport = null;
    stats = amountStats(data, habit, calMonth, today);
  }
  if (!stats.any) return false;
  for (const button of calRangeButtons) button.setAttribute('aria-pressed', String(button.dataset.range === calRange));
  calStatsOption.innerHTML = '';
  calStatsOption.add(new Option('Alle Sportarten', ''));
  for (const option of stats.options) calStatsOption.add(new Option(option, option));
  calStatsOption.value = calSport || '';
  calStatsOption.hidden = stats.options.length < 2;

  if (calRange === 'month') {
    addLine(monthLabel(calMonth), sumText(habit, stats.month) || 'nichts eingetragen');
    for (const week of stats.weeks) addLine(weekLabel(week), sumText(habit, week.sums));
    return true;
  }
  const yearText = sumText(habit, stats.year);
  addLine(calMonth.slice(0, 4), yearText || 'nichts eingetragen');
  if (!yearText) return true;
  addLine('Ø je Tag mit Eintrag', sumText(habit, stats.average));
  const measures = activeMeasures(habit).filter(({ id }) => stats.best[id]);
  for (const { id, unit } of measures) {
    const { day, value } = stats.best[id];
    addLine(measures.length > 1 ? `Bester Tag (${unitLabel(unit)})` : 'Bester Tag', `${dayWithWeekday(day)}: ${amountText(value, unit)}`);
  }
  return true;
}

const calRangeButtons = document.querySelectorAll('.cal-mode-button[data-range]');
const calStatsOption = document.getElementById('cal-stats-option');
for (const button of calRangeButtons) {
  button.addEventListener('click', () => {
    calRange = button.dataset.range;
    renderCalendarStats(calHabit, shownDay);
  });
}
calStatsOption.addEventListener('change', () => {
  calSport = calStatsOption.value || null;
  renderCalendarStats(calHabit, shownDay);
});

// ---------- Antippen ----------

calGrid.addEventListener('click', (event) => {
  const cell = event.target.closest('button.cal-day');
  if (!cell) return;
  const day = cell.dataset.day;
  const hasOptions = Boolean(calHabit.options && calHabit.options.length);
  calFocusDay = null;

  if (calMode !== 'check') {
    // Notiz bzw. Unterpunkte öffnen (nochmal tippen klappt sie wieder zu). Der Haken bleibt unberührt.
    calNoteDay = calNoteDay === day ? null : day;
    renderCalendar();
    const input = document.getElementById('cal-note-input');
    if (input) input.focus();
    return;
  }

  if (isCounter(calHabit)) {
    // Zähler: Sätze unter dem Kalender nachtragen (nochmal tippen klappt ihn wieder zu)
    calPickerDay = calPickerDay === day ? null : day;
    const sets = setsOn(data, day, calHabit.id);
    calReps = sets.length > 0 ? sets[sets.length - 1] : calHabit.counter.reps;
  } else if (usesAmountPanel(calHabit, day)) {
    calPickerDay = calPickerDay === day ? null : day;
    calAmount = newCalAmount();
  } else if (hasOptions && !isDone(data, day, calHabit.id)) {
    // Ausdauer: erst die Auswahl zeigen (nochmal tippen klappt sie wieder zu)
    calPickerDay = calPickerDay === day ? null : day;
  } else {
    toggleDone(data, day, calHabit.id);
    saveData(data);
    calPickerDay = null;
  }
  renderCalendar();
});

calPicker.addEventListener('click', (event) => {
  const optionButton = event.target.closest('button.option');
  const cancelButton = event.target.closest('button.cancel');
  if (usesAmountPanel(calHabit, calPickerDay)) {
    if (!event.target.closest('button')) return;
    handleAmountClick(event);
    saveData(data);
    renderCalendar();
    return;
  }
  const repsInput = calPicker.querySelector('.reps-input');
  if (repsInput && !event.target.closest('.counter-bar label')) applyCalReps(repsInput); // wie in app.js
  if (event.target.closest('button.set-add')) {
    addSet(data, calPickerDay, calHabit.id, calReps);
    saveData(data);
  } else if (event.target.closest('button.set-remove')) {
    removeSet(data, calPickerDay, calHabit.id);
    saveData(data);
  } else if (optionButton) {
    setDoneWithOption(data, calPickerDay, calHabit.id, optionButton.dataset.option);
    saveData(data);
    calPickerDay = null;
  } else if (cancelButton) {
    calPickerDay = null;
  } else {
    return;
  }
  renderCalendar();
});

// Knöpfe im Mengen-Bereich eines Tages. Speichern und Zeichnen macht der Aufrufer.
function handleAmountClick(event) {
  const pressed = (selector) => event.target.closest(selector);
  const { id } = calHabit;
  const day = calPickerDay;
  const { ask } = calAmount;
  const optionButton = pressed('button.option');
  const deleteButton = pressed('button.amount-delete');
  calAmount.error = '';
  calAmount.ask = null;

  if (optionButton && ask === 'tick') {
    setDoneWithOption(data, day, id, optionButton.dataset.option);
  } else if (pressed('button.amount-add') || (optionButton && ask === 'amount')) {
    const checked = checkAmounts(calHabit, calAmount.raws);
    const option = optionButton ? optionButton.dataset.option : null;
    if (!checked.ok) {
      calAmount.error = checked.error;
    } else if (amountsOn(data, day, id).length >= MAX_AMOUNTS_PER_DAY) {
      calAmount.error = `Mehr als ${MAX_AMOUNTS_PER_DAY} Eingaben am Tag sind nicht möglich.`;
    } else if (calHabit.options && calHabit.options.length && !option) {
      calAmount.ask = 'amount';
    } else {
      addAmount(data, day, id, checked.values, option);
      calAmount.raws = {};
    }
  } else if (deleteButton) {
    removeAmountAt(data, day, calHabit, Number(deleteButton.dataset.index));
  } else if (pressed('button.amount-remove')) {
    removeLastAmount(data, day, calHabit);
  } else if (pressed('button.clear-confirm')) {
    toggleDone(data, day, id); // entfernt den ganzen Eintrag samt Mengen
  } else if (pressed('button.amount-tick')) {
    if (amountsOn(data, day, id).length > 0) calAmount.ask = 'clear';
    else if (!isDone(data, day, id) && calHabit.options && calHabit.options.length) calAmount.ask = 'tick';
    else toggleDone(data, day, id);
  }
  // Waren nur noch Mengen entfernter Einheiten da und sind sie jetzt weg, schließt sich der Bereich
  if (!usesAmountPanel(calHabit, day)) calPickerDay = null;
}

calPicker.addEventListener('input', (event) => {
  if (event.target.classList.contains('amount-input')) calAmount.raws[event.target.dataset.measureId] = event.target.value;
});

// Sportart geändert (ohne index: beim Haken ohne Zahl); die Menge bleibt
calPicker.addEventListener('change', (event) => {
  if (!event.target.classList.contains('amount-option')) return;
  const { index } = event.target.dataset;
  if (index === undefined) setDoneWithOption(data, calPickerDay, calHabit.id, event.target.value);
  else setAmountOption(data, calPickerDay, calHabit.id, Number(index), event.target.value);
  saveData(data);
  renderCalendar();
});

// Stückzahl nur für diesen Tag; der Vorschlag in der Heute-Liste bleibt, wie er ist
function applyCalReps(input) {
  const checked = checkReps(input.value);
  if (checked.ok) calReps = checked.reps;
  input.value = calReps === null ? '' : calReps;
}

calPicker.addEventListener('change', (event) => {
  if (event.target.classList.contains('reps-input')) applyCalReps(event.target);
});

calNote.addEventListener('click', (event) => {
  const stepButton = event.target.closest('button.step');
  if (stepButton) {
    toggleStep(data, calNoteDay, calHabit.id, stepButton.dataset.stepId);
    saveData(data);
    renderCalendar();
    return;
  }
  const button = event.target.closest('button[data-note-action]');
  if (!button) return;
  const action = button.dataset.noteAction;
  if (action === 'save' || action === 'delete') {
    const text = action === 'save' ? document.getElementById('cal-note-input').value : '';
    const answer = setNote(data, calNoteDay, calHabit.id, text);
    if (!answer.ok) {
      calNote.querySelector('.cal-note-error').textContent = answer.error;
      return;
    }
    saveData(data);
  }
  calNoteDay = null;
  renderCalendar();
});

for (const button of calModeButtons) {
  button.addEventListener('click', () => {
    calMode = button.dataset.mode;
    calFocusDay = null;
    calPickerDay = null;
    calNoteDay = null;
    renderCalendar();
  });
}

calPrev.addEventListener('click', () => {
  calMonth = shiftMonth(calMonth, -1);
  calFocusDay = null;
  calPickerDay = null;
  calNoteDay = null;
  renderCalendar();
});

calNext.addEventListener('click', () => {
  calMonth = shiftMonth(calMonth, 1);
  calFocusDay = null;
  calPickerDay = null;
  calNoteDay = null;
  renderCalendar();
});

document.getElementById('cal-close').addEventListener('click', closeCalendar);
document.getElementById('cal-year').addEventListener('click', () => {
  calendarView.hidden = true;
  openYearView(calHabit); // year.js
});

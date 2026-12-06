// calendar.js
// Monatskalender einer Gewohnheit: zeigt jeden Tag mit Zustand und erlaubt,
// vergangene Tage nachträglich abzuhaken oder den Haken zu entfernen.
// Danach wird alles aus den Rohdaten neu berechnet (Streak, Joker, Rettung).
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
const calLegend = document.querySelector('.cal-legend');
const calPrev = document.getElementById('cal-prev');
const calNext = document.getElementById('cal-next');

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
let calPickerDay = null;  // Tag, für den gerade die Auswahl (z. B. Laufen) offen ist
let calReturnView = null; // Ansicht, zu der "Fertig" zurückführt
const calHelp = document.querySelector('.cal-help');

// ---------- Öffnen und Schließen ----------

// returnView: Ansicht, aus der der Kalender geöffnet wurde (Heute-Liste oder Daten)
function openCalendar(habitId, returnView = todayView) {
  calHabit = findHabit(data, habitId);
  calMonth = shownDay.slice(0, 7); // Monat von heute
  calPickerDay = null;
  calReturnView = returnView;
  returnView.hidden = true;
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
  calHelp.textContent = calendarReadOnly(habit)
    ? 'Archiviert – nur zum Ansehen. Zum Bearbeiten erst wiederherstellen.'
    : 'Tippe einen Tag an, um ihn nachträglich abzuhaken oder den Haken zu entfernen.';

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
      calGrid.appendChild(buildDayCell(habit, day, days[day], today));
    }

    // Am Sonntag: bei Wochenzielen den Wochenstand anhängen
    if (isWeekly && weekdayOf(day) === 7) {
      calGrid.appendChild(buildWeekCell(weeks[weekStartOf(day)]));
    }
  }

  renderCalendarPicker(habit);
  renderCalendarSummary(habit, today);
}

// Eine Tageszelle. Antippbar sind nur fällige Tage vom Starttag bis heute,
// und nur, wenn die Gewohnheit nicht archiviert ist.
function buildDayCell(habit, day, status, today) {
  const editable = day >= habit.startDate && day <= today
    && status !== 'off' && status !== 'paused' && !calendarReadOnly(habit);
  const cell = document.createElement(editable ? 'button' : 'div');
  const dayNumber = Number(day.slice(8, 10));

  cell.className = 'cal-day' + (status ? ` ${status}` : ' outside');
  if (day === today) cell.classList.add('today');
  if (day === calPickerDay) cell.classList.add('selected');
  cell.textContent = dayNumber;

  if (editable) {
    cell.type = 'button';
    cell.dataset.day = day;
    const [y, m] = day.split('-').map(Number);
    const dateText = new Date(y, m - 1, dayNumber)
      .toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    cell.setAttribute('aria-label', `${dateText}: ${STATUS_LABELS[status] || ''}`);
  }
  return cell;
}

// Wochenstand neben der Kalenderzeile, z. B. "3/3 ✓" oder "1/2"
function buildWeekCell(week) {
  const cell = document.createElement('div');
  cell.className = 'cal-week';
  if (week) {
    const reached = week.count >= week.target;
    cell.textContent = `${week.count}/${week.target}${reached ? ' ✓' : ''}`;
    if (reached) cell.classList.add('reached');
  }
  return cell;
}

// Auswahl (z. B. Laufen/Radfahren/Schwimmen) für einen nachgetragenen Tag
function renderCalendarPicker(habit) {
  calPicker.innerHTML = '';
  if (!calPickerDay) return;

  const [y, m, d] = calPickerDay.split('-').map(Number);
  const label = document.createElement('p');
  label.className = 'cal-picker-label';
  label.textContent = new Date(y, m - 1, d)
    .toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) + ':';
  calPicker.appendChild(label);

  const picker = buildPicker(habit); // aus app.js, dieselben Knöpfe wie in der Liste
  picker.classList.add('cal-options');
  calPicker.appendChild(picker);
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

// ---------- Antippen ----------

calGrid.addEventListener('click', (event) => {
  const cell = event.target.closest('button.cal-day');
  if (!cell) return;
  const day = cell.dataset.day;
  const hasOptions = Boolean(calHabit.options && calHabit.options.length);

  if (hasOptions && !isDone(data, day, calHabit.id)) {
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
  if (optionButton) {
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

calPrev.addEventListener('click', () => {
  calMonth = shiftMonth(calMonth, -1);
  calPickerDay = null;
  renderCalendar();
});

calNext.addEventListener('click', () => {
  calMonth = shiftMonth(calMonth, 1);
  calPickerDay = null;
  renderCalendar();
});

document.getElementById('cal-close').addEventListener('click', closeCalendar);

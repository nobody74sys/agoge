// year.js
// 12-Monats-Übersicht einer Gewohnheit: 12 kleine Monatsraster, ein Kästchen pro Tag.
// Die Farben kommen aus calculateYearOverview (streak.js), das direkt auf
// calculateDayStatus aufbaut – dieselbe Rechnung wie Streak und Monatskalender.
// Tippen auf ein Kästchen öffnet den Monatskalender an diesem Tag.
//
// Nutzt aus app.js: data, shownDay (heute)
// Nutzt aus calendar.js: calendarView, showCalendarAt(), STATUS_LABELS, longDate()

const yearView = document.getElementById('year-view');
const yearTitle = document.getElementById('year-title');
const yearGrid = document.getElementById('year-grid');
const yearLegend = document.getElementById('year-legend');

let yearHabit = null;

// Beschriftung der Kästchen (für Legende und Vorlesefunktion)
const YEAR_LABELS = {
  ...STATUS_LABELS,
  before: 'vor dem Start',
  future: 'noch nicht erreicht',
};

// Welche Zustände in der Legende stehen (je nach Rhythmus)
function yearLegendStates(habit) {
  if (habit.rhythm === 'weekly') return ['done', 'empty', 'open', 'paused', 'before'];
  const states = ['done', 'joker', 'rescued', 'missed', 'open'];
  if (habit.rhythm === 'weekdays') states.push('off');
  states.push('paused', 'before');
  return states;
}

function openYearView(habit) {
  yearHabit = habit;
  yearView.hidden = false;
  window.scrollTo(0, 0);
  renderYearView();
}

function closeYearView(day = null) {
  yearView.hidden = true;
  yearHabit = null;
  showCalendarAt(day);
}

function shortMonthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('de-DE', { month: 'short', year: 'numeric' });
}

function renderYearView() {
  const habit = yearHabit;
  const today = shownDay;
  yearTitle.textContent = habit.name;
  yearGrid.innerHTML = '';

  // Neueste Monate zuerst, damit der aktuelle Monat oben steht
  const months = calculateYearOverview(habit, data.entries, today).reverse();
  for (const { month, days } of months) {
    const block = document.createElement('section');
    block.className = 'year-month';
    const title = document.createElement('h2');
    title.className = 'year-month-title';
    title.textContent = shortMonthLabel(month);
    block.appendChild(title);

    const grid = document.createElement('div');
    grid.className = 'year-days';
    // Leere Felder bis zum Wochentag des 1. (Woche beginnt Montag)
    for (let i = 1; i < weekdayOf(days[0].day); i += 1) {
      grid.appendChild(document.createElement('span'));
    }
    for (const { day, status } of days) {
      grid.appendChild(buildYearCell(habit, day, status, today));
    }
    block.appendChild(grid);
    yearGrid.appendChild(block);
  }

  yearLegend.innerHTML = '';
  for (const state of yearLegendStates(habit)) {
    const item = document.createElement('li');
    const box = document.createElement('span');
    box.className = `year-day ${state}`;
    item.append(box, YEAR_LABELS[state]);
    yearLegend.appendChild(item);
  }
}

// Ein Kästchen. Antippbar sind die Tage vom Start bis heute.
function buildYearCell(habit, day, status, today) {
  const tappable = status !== 'before' && status !== 'future';
  const cell = document.createElement(tappable ? 'button' : 'span');
  cell.className = `year-day ${status}`;
  if (day === today) cell.classList.add('today');
  if (tappable) {
    cell.type = 'button';
    cell.dataset.day = day;
    cell.setAttribute('aria-label', `${longDate(day)}: ${YEAR_LABELS[status] || ''}`);
  }
  return cell;
}

yearGrid.addEventListener('click', (event) => {
  const cell = event.target.closest('button.year-day');
  if (!cell) return;
  closeYearView(cell.dataset.day);
});

document.getElementById('year-close').addEventListener('click', () => closeYearView());

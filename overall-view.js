// overall-view.js
// Ansicht "Gesamtkalender" (Etappe E1): Monat oder 12 Monate, nur zum Ansehen.
// Gerechnet wird in overall.js; hier wird nur gezeichnet und nichts gespeichert.
//
// Nutzt aus app.js: data, shownDay (heute), render()
// Nutzt aus calendar.js: todayView, STATUS_LABELS, shiftMonth(), daysInMonth(), monthLabel(), longDate()
// Nutzt aus year.js: shortMonthLabel()

const overallView = document.getElementById('overall-view');
const overallNav = document.getElementById('overall-nav');
const overallPrev = document.getElementById('overall-prev');
const overallNext = document.getElementById('overall-next');
const overallGrid = document.getElementById('overall-grid');
const overallYear = document.getElementById('overall-year');
const overallDetail = document.getElementById('overall-detail');
const overallModeButtons = document.querySelectorAll('.overall-mode-button');

let overallMode = 'month';  // "month" oder "year"
let overallMonth = null;    // angezeigter Monat "JJJJ-MM"
let overallDay = null;      // angetippter Tag, dessen Liste gezeigt wird

function openOverall() {
  overallMode = 'month';
  overallMonth = shownDay.slice(0, 7);
  overallDay = null;
  todayView.hidden = true;
  overallView.hidden = false;
  window.scrollTo(0, 0);
  renderOverall();
}

function closeOverall() {
  overallView.hidden = true;
  todayView.hidden = false;
  render();
}

function renderOverall() {
  const today = shownDay;
  const overall = calculateOverall(data.habits, data.entries, today);
  const isMonth = overallMode === 'month';

  for (const button of overallModeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === overallMode));
  }
  overallNav.hidden = !isMonth;
  overallGrid.hidden = !isMonth;
  overallYear.hidden = isMonth;
  overallDetail.hidden = !isMonth;

  if (isMonth) renderOverallMonth(overall, today);
  else renderOverallYear(overall, today);
}

// Aussehen und Vorlesetext eines Tages (gleich für Monat und 12 Monate)
function overallCellInfo(stats, day, today) {
  if (day > today) return { className: 'future', label: '' };
  if (!stats) return { className: 'before', label: '' };
  if (stats.percent === null) return { className: 'neutral', label: 'nichts fällig' };
  // Heute noch nichts abgehakt ist kein verpasster Tag, also nicht rot
  const level = day === today && stats.percent === 0 ? 'open' : `level-${percentLevel(stats.percent)}`;
  return {
    className: level + (stats.battle ? ' battle' : ''),
    label: `${stats.percent} Prozent${stats.battle ? ', Kampftag' : ''}`,
  };
}

// ---------- Monat ----------

function renderOverallMonth({ first, days, weeks }, today) {
  const hasWeeks = Object.keys(weeks).length > 0;
  document.getElementById('overall-month').textContent = monthLabel(overallMonth);
  overallPrev.disabled = !first || overallMonth <= first.slice(0, 7);
  overallNext.disabled = overallMonth >= today.slice(0, 7);

  overallGrid.innerHTML = '';
  overallGrid.classList.toggle('weekly', hasWeeks);
  for (const label of hasWeeks ? [...WEEKDAY_SHORT, 'Ziele'] : WEEKDAY_SHORT) {
    const head = document.createElement('div');
    head.className = 'cal-head';
    head.textContent = label;
    overallGrid.appendChild(head);
  }

  const firstDay = `${overallMonth}-01`;
  const lastDay = `${overallMonth}-${String(daysInMonth(overallMonth)).padStart(2, '0')}`;
  const gridEnd = addDays(weekStartOf(lastDay), 6);
  for (let day = weekStartOf(firstDay); day <= gridEnd; day = addDays(day, 1)) {
    overallGrid.appendChild(day < firstDay || day > lastDay
      ? document.createElement('div')
      : buildOverallDay(days[day], day, today));
    if (hasWeeks && weekdayOf(day) === 7) {
      overallGrid.appendChild(buildOverallWeek(weeks[weekStartOf(day)]));
    }
  }

  showOverallAverage(overallAverage(days, firstDay, lastDay, today), 'Monatsschnitt');
  renderOverallDetail(days[overallDay], today);
}

function buildOverallDay(stats, day, today) {
  const info = overallCellInfo(stats, day, today);
  const tappable = Boolean(stats);
  const cell = document.createElement(tappable ? 'button' : 'div');
  cell.className = `overall-day ${info.className}`;
  if (day === today) cell.classList.add('today');
  if (day === overallDay) cell.classList.add('selected');

  const number = document.createElement('span');
  number.textContent = Number(day.slice(8, 10));
  cell.appendChild(number);
  if (stats && stats.percent !== null) {
    const percent = document.createElement('small');
    percent.textContent = `${stats.percent}%`;
    cell.appendChild(percent);
  }
  if (tappable) {
    cell.type = 'button';
    cell.dataset.day = day;
    cell.setAttribute('aria-label', `${longDate(day)}: ${info.label}`);
    cell.setAttribute('aria-pressed', String(day === overallDay));
  }
  return cell;
}

// Erreichte Wochenziele neben der Kalenderzeile, z. B. "1/2" oder "2/2 ✓"
function buildOverallWeek(week) {
  const cell = document.createElement('div');
  cell.className = 'cal-week';
  if (week) {
    const all = week.reached === week.total;
    cell.textContent = `${week.reached}/${week.total}${all ? ' ✓' : ''}`;
    cell.setAttribute('aria-label', `${week.reached} von ${week.total} Wochenzielen erreicht`);
    if (all) cell.classList.add('reached');
  }
  return cell;
}

function showOverallAverage({ done, due, percent }, label) {
  document.getElementById('overall-summary').textContent = percent === null
    ? `${label}: noch kein abgeschlossener Tag`
    : `${label} ${percent} % (${done} von ${due})`;
}

// Liste unter dem Kalender: was war am angetippten Tag erledigt, was nicht?
function renderOverallDetail(stats, today) {
  overallDetail.innerHTML = '';
  if (!overallDay || !stats) return;

  const title = document.createElement('p');
  title.className = 'overall-detail-title';
  title.textContent = stats.percent === null
    ? `${longDate(overallDay)}: nichts fällig`
    : `${longDate(overallDay)}: ${stats.done} von ${stats.due} erledigt${stats.battle ? ' · Kampftag' : ''}`;
  overallDetail.appendChild(title);

  const list = document.createElement('ul');
  list.className = 'overall-detail-list';
  for (const { name, status, weekly } of overallDayDetails(data.habits, data.entries, overallDay, today)) {
    const item = document.createElement('li');
    const nameElement = document.createElement('span');
    nameElement.textContent = name;
    const statusElement = document.createElement('span');
    statusElement.className = `overall-status ${status}`;
    statusElement.textContent = STATUS_LABELS[status] + (weekly ? ' (Wochenziel)' : '');
    item.append(nameElement, statusElement);
    list.appendChild(item);
  }
  overallDetail.appendChild(list);
}

// ---------- 12 Monate ----------

function renderOverallYear({ days }, today) {
  overallYear.innerHTML = '';
  const currentMonth = today.slice(0, 7);
  for (let i = 0; i < 12; i += 1) { // neuester Monat zuerst
    const month = shiftMonth(currentMonth, -i);
    const block = document.createElement('section');
    const title = document.createElement('h2');
    title.className = 'year-month-title';
    title.textContent = shortMonthLabel(month);
    const grid = document.createElement('div');
    grid.className = 'year-days';

    const firstDay = `${month}-01`;
    for (let blank = 1; blank < weekdayOf(firstDay); blank += 1) {
      grid.appendChild(document.createElement('span'));
    }
    for (let n = 0; n < daysInMonth(month); n += 1) {
      const day = addDays(firstDay, n);
      const info = overallCellInfo(days[day], day, today);
      const cell = document.createElement(days[day] ? 'button' : 'span');
      cell.className = `year-day ${info.className}`;
      if (day === today) cell.classList.add('today');
      if (days[day]) {
        cell.type = 'button';
        cell.dataset.day = day;
        cell.setAttribute('aria-label', `${longDate(day)}: ${info.label}`);
      }
      grid.appendChild(cell);
    }
    block.append(title, grid);
    overallYear.appendChild(block);
  }
  const from = `${shiftMonth(currentMonth, -11)}-01`;
  showOverallAverage(overallAverage(days, from, today, today), 'Schnitt der letzten 12 Monate');
}

// ---------- Antippen ----------

overallGrid.addEventListener('click', (event) => {
  const cell = event.target.closest('button.overall-day');
  if (!cell) return;
  overallDay = overallDay === cell.dataset.day ? null : cell.dataset.day;
  renderOverall();
});

// Kästchen in den 12 Monaten: diesen Monat öffnen, Tag aufgeklappt
overallYear.addEventListener('click', (event) => {
  const cell = event.target.closest('button.year-day');
  if (!cell) return;
  overallDay = cell.dataset.day;
  overallMonth = overallDay.slice(0, 7);
  overallMode = 'month';
  window.scrollTo(0, 0);
  renderOverall();
});

for (const button of overallModeButtons) {
  button.addEventListener('click', () => {
    overallMode = button.dataset.mode;
    renderOverall();
  });
}

function turnOverallMonth(delta) {
  overallMonth = shiftMonth(overallMonth, delta);
  overallDay = null;
  renderOverall();
}
overallPrev.addEventListener('click', () => turnOverallMonth(-1));
overallNext.addEventListener('click', () => turnOverallMonth(1));

document.getElementById('open-overall').addEventListener('click', openOverall);
document.getElementById('overall-close').addEventListener('click', closeOverall);

// app.js
// Die Steuerung: baut die Heute-Liste auf und reagiert auf Antippen.

// Welcher Tag ist "heute"?
// Normalerweise das Gerätedatum. Nur zum Testen kann man in der Adresszeile
// ?heute=2026-12-06 anhängen, um einen anderen Tag zu simulieren.
function getToday() {
  const testDate = new URLSearchParams(location.search).get('heute');
  if (testDate && /^\d{4}-\d{2}-\d{2}$/.test(testDate)) {
    const [y, m, d] = testDate.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date();
}

// Text der grauen Hinweiszeile. Eine laufende Rettung hat Vorrang vor den Jokern.
// detail = gewählte Option (z. B. "Laufen") oder Zählerstand (z. B. "3 Sätze · 60 Stück"), sonst leer.
// Tägliche Gewohnheit / Wochentage: "Rettung läuft bis Fr 18.12." · "1 Joker"
// Wochenziel: zusätzlich der Wochenstand.
//   Beispiele: "1/3 diese Woche · 2 Joker" · "Laufen · 1/2 diese Woche · 1 Joker"
function hintText(habit, result, detail) {
  const parts = [];
  if (detail) parts.push(detail);
  if (habit.rhythm === 'weekly') {
    parts.push(`${result.weekCount}/${result.weekTarget} diese Woche`);
  }
  if (result.rescueUntil) {
    const [y, m, d] = result.rescueUntil.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const weekday = date.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '');
    parts.push(`Rettung läuft bis ${weekday} ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.`);
  } else if (result.jokers) {
    parts.push(`${result.jokers} Joker`);
  }
  return parts.join(' · ');
}

const listElement = document.getElementById('habit-list');
const dateElement = document.getElementById('today-date');
const quoteElement = document.getElementById('quote-text');

let data = loadData();
let shownDay = null;    // welcher Tag gerade angezeigt wird
let openPicker = null;  // id der Gewohnheit, deren Auswahl gerade aufgeklappt ist
let openSteps = null;   // id der Gewohnheit, deren Unterpunkte gerade aufgeklappt sind
let ui = loadUiState(); // was schon gezeigt wurde (Vollbild heute, gemeldeter Rang) und letztes Backup

// ---------- Avatar, Hinweis, Vollbild und Rang-Meldung (Etappe C4) ----------
const hintElement = document.getElementById('battle-hint');
const avatarMini = document.getElementById('avatar-mini');
const overlay = document.getElementById('battle-overlay');
const rankToast = document.getElementById('rank-toast');
const OVERLAY_MS = 2000;   // so lange bleibt "Kampftag erfüllt" stehen
const TOAST_MS = 4000;     // so lange bleibt die Rang-Meldung stehen
const FADE_MS = 250;       // Ein-/Ausblenden (bei "Bewegung reduzieren" sofort)
let overlayTimer = null;
let pendingToast = null;   // Rang-Meldung, die wartet, bis das Vollbild weg ist

// Avatar oben rechts und Hinweis unter dem Datum
function renderBattleHeader(progress, day) {
  const avatar = resolveAvatar(data.avatar, progress.battle.best, progress.badges);
  avatarMini.innerHTML = buildPortraitSvg(avatar, { size: 48 });
  avatarMini.setAttribute('aria-label', `Profil öffnen, Rang ${progress.progress.rank.name}`);
  const hint = openHintText(progress.battle);
  hintElement.textContent = hint;
  hintElement.hidden = hint === '';
}

// ---------- Backup-Hinweis (Etappe G1, Regeln in backup.js) ----------
const backupHint = document.getElementById('backup-hint');

function renderBackupHint(day) {
  const text = backupReminderText(data.habits, ui.lastBackupDay, ui.backupSnoozedUntil, day);
  document.getElementById('backup-hint-text').textContent = text;
  backupHint.hidden = text === '';
}

document.getElementById('backup-hint-open').addEventListener('click', () => {
  openDataView(); // data-view.js
  document.getElementById('backup-section').scrollIntoView();
});

document.getElementById('backup-hint-later').addEventListener('click', () => {
  ui.backupSnoozedUntil = addDays(dateKey(getToday()), BACKUP_SNOOZE_DAYS);
  saveUiState(ui);
  render();
});

// ---------- Karte "Gestern vergessen?" (Etappe H2, Regeln in today.js) ----------
const yesterdayCard = document.getElementById('yesterday-card');
const yesterdayList = document.getElementById('yesterday-list');
let yesterdayTicked = []; // gerade nachgetragen: bleibt kurz stehen und lässt sich zurücknehmen

function renderYesterday(day) {
  const yesterday = addDays(day, -1);
  const open = openYesterday(data, day).map((habit) => habit.id);
  const shown = data.habits.filter((habit) => open.includes(habit.id) || yesterdayTicked.includes(habit.id));
  yesterdayCard.hidden = shown.length === 0 || ui.yesterdayHiddenOn === day;
  yesterdayList.innerHTML = '';
  for (const habit of shown) {
    const ticked = isDone(data, yesterday, habit.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'yesterday-item' + (ticked ? ' ticked' : '');
    button.dataset.habitId = habit.id;
    if (needsCalendar(habit)) {
      button.textContent = `${habit.name} ›`;
      button.setAttribute('aria-label', `${habit.name} für gestern im Kalender eintragen`);
    } else {
      button.textContent = ticked ? `✓ ${habit.name}` : habit.name;
      button.setAttribute('aria-label', `${habit.name} für gestern abhaken`);
      button.setAttribute('aria-pressed', String(ticked));
    }
    yesterdayList.appendChild(button);
  }
}

yesterdayList.addEventListener('click', (event) => {
  const button = event.target.closest('button.yesterday-item');
  if (!button) return;
  const { habitId } = button.dataset;
  const yesterday = addDays(shownDay, -1);
  if (needsCalendar(findHabit(data, habitId))) {
    openPicker = null;
    openCalendarOn(habitId, yesterday); // steht in calendar.js
    return;
  }
  toggleDone(data, yesterday, habitId);
  saveData(data);
  if (!yesterdayTicked.includes(habitId)) yesterdayTicked.push(habitId);
  renderHeld();
});

document.getElementById('yesterday-hide').addEventListener('click', () => {
  ui.yesterdayHiddenOn = shownDay;
  saveUiState(ui);
  renderHeld();
});

// Neuer Rang? Dann einmal melden; sonst nur still merken (siehe rankAnnouncement).
function checkRankUp(progress) {
  const { announce, seenRank } = rankAnnouncement(ui.seenRank, progress.progress.rank.id);
  if (seenRank !== ui.seenRank) {
    ui.seenRank = seenRank;
    saveUiState(ui);
  }
  if (announce) showToast(`Neuer Rang: ${announce.name} · ${RANK_REWARDS[announce.id]}`);
}

// Nach einem Import: aktuellen Rang still merken, damit keine Meldung kommt
function markRankSeen() {
  const today = dateKey(getToday());
  ui.seenRank = calculateProgress(data.habits, data.entries, today).progress.rank.id;
  saveUiState(ui);
}

function fadeIn(element) {
  element.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('visible')));
}

function fadeOut(element, then) {
  element.classList.remove('visible');
  setTimeout(() => {
    element.hidden = true;
    if (then) then();
  }, FADE_MS);
}

function showToast(text) {
  if (!overlay.hidden) {
    pendingToast = text; // erst nach dem Vollbild
    return;
  }
  rankToast.textContent = text;
  fadeIn(rankToast);
  clearTimeout(rankToast.timer);
  rankToast.timer = setTimeout(() => fadeOut(rankToast), TOAST_MS);
}

function showOverlay(day, progress) {
  const avatar = resolveAvatar(data.avatar, progress.battle.best, progress.badges);
  document.getElementById('battle-helmet').innerHTML = buildHelmetIcon(avatar, { size: 96 });
  document.getElementById('battle-saying').textContent = battleSayingForDay(day);
  fadeIn(overlay);
  clearTimeout(overlayTimer);
  overlayTimer = setTimeout(hideOverlay, OVERLAY_MS);
}

function hideOverlay() {
  clearTimeout(overlayTimer);
  if (overlay.hidden) return;
  fadeOut(overlay, () => {
    if (pendingToast) {
      const text = pendingToast;
      pendingToast = null;
      showToast(text);
    }
  });
}

overlay.addEventListener('click', hideOverlay);
rankToast.addEventListener('click', () => fadeOut(rankToast));

// ---------- Reihenfolge der Heute-Liste (Etappe H1, Regeln in today.js) ----------
// Nach einem Tipp bleibt zuerst alles an seinem Platz. Erst wenn kurz nichts mehr
// angetippt wurde, rutschen erledigte Zeilen nach unten bzw. offene nach oben.
const SETTLE_MS = 1000;
const SLIDE_MS = 250;
let shownGroups = {};      // { habitId: Gruppe }, wie gerade angezeigt
let settleTimer = null;

function renderHeld() {
  render(shownGroups);
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, SETTLE_MS);
}

function settle() {
  // Wird gerade eine Stückzahl eingetippt, bleibt alles stehen und wird später erneut versucht.
  // Auf das "Feld verlassen"-Signal des Browsers ist dafür kein Verlass.
  if (document.activeElement && document.activeElement.classList.contains('reps-input')) {
    settleTimer = setTimeout(settle, SETTLE_MS);
    return;
  }
  listElement.querySelectorAll('.reps-input').forEach(applyReps); // Eingetipptes zuerst sichern
  const before = rowTops();
  render();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const after = rowTops();
  for (const [id, { item, top }] of Object.entries(after)) {
    const moved = before[id] ? before[id].top - top : 0;
    if (moved !== 0) {
      item.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }],
        { duration: SLIDE_MS, easing: 'ease-out' });
    }
  }
}

// Wo steht welche Zeile gerade auf dem Bildschirm?
function rowTops() {
  const tops = {};
  for (const item of listElement.querySelectorAll('.habit-row')) {
    tops[habitIdOfRow(item)] = { item, top: item.getBoundingClientRect().top };
  }
  return tops;
}

// Überschrift "Erledigt (5)": Antippen klappt die erledigten Zeilen ein und aus (Etappe H3)
function buildDoneHeader(count) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'done-toggle';
  button.setAttribute('aria-expanded', String(!ui.doneCollapsed));
  button.textContent = `${ui.doneCollapsed ? '▸' : '▾'} Erledigt (${count})`;
  item.appendChild(button);
  return item;
}

// Zeichnet die Liste für heute (komplett neu).
// held = Gruppen, in denen die Zeilen vorerst bleiben (siehe renderHeld); ohne Angabe
// wird sofort richtig einsortiert.
function render(held = null) {
  if (!held) {
    clearTimeout(settleTimer);
    yesterdayTicked = [];
  }
  const today = getToday();
  const day = dateKey(today);
  shownDay = day;

  dateElement.textContent = today.toLocaleDateString('de-DE', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
  quoteElement.textContent = quoteForDay(day); // steht in quotes.js

  // Avatar, Hinweis "Noch … offen" und Rang-Meldung (Etappe C4, rank.js)
  const progress = calculateProgress(data.habits, data.entries, day);
  renderBattleHeader(progress, day);
  checkRankUp(progress);
  renderBackupHint(day);
  renderYesterday(day);

  listElement.innerHTML = '';
  // Fällig: ab Start, nicht archiviert, bei "Wochentage" nur an den gewählten Tagen
  // (isDueOn steht in streak.js). Offenes oben, Erledigtes unten (todayOrder in today.js).
  const rows = todayOrder(data, day, held || {});
  shownGroups = Object.fromEntries(rows.map(({ habit, group }) => [habit.id, group]));
  const doneCount = rows.filter(({ group }) => group === 'done').length;
  let doneHeaderShown = false;

  // Leere Liste (Etappe D1): Neuinstallation bzw. alles archiviert → Knopf zum Anlegen;
  // sonst einfach "Heute ist nichts fällig." (todayEmptyKind steht in manage.js)
  const emptyKind = todayEmptyKind(data.habits, day);
  if (emptyKind) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    if (emptyKind === 'none') {
      const text = document.createElement('p');
      text.className = 'empty-text';
      text.textContent = 'Noch keine aktiven Gewohnheiten. Lege deine erste an – sie zählt ab heute.';
      const start = document.createElement('button');
      start.type = 'button';
      start.className = 'data-button start-add';
      start.textContent = 'Gewohnheit anlegen';
      empty.append(text, start);
    } else {
      empty.textContent = 'Heute ist nichts fällig.';
    }
    listElement.appendChild(empty);
    return;
  }

  for (const { habit, group } of rows) {
    if (group === 'done') {
      if (!doneHeaderShown) listElement.appendChild(buildDoneHeader(doneCount));
      doneHeaderShown = true;
      if (ui.doneCollapsed) continue;
    }
    const done = isDone(data, day, habit.id);
    const result = calculateStreak(habit, data.entries, day);

    // Eine Zeile besteht aus zwei Knöpfen:
    //   links der Kreis zum Abhaken, rechts Name + Streak zum Öffnen des Kalenders
    const item = document.createElement('li');
    item.className = 'habit-row' + (done ? ' done' : '');

    const row = document.createElement('div');
    row.className = 'row';

    const checkButton = document.createElement('button');
    checkButton.type = 'button';
    checkButton.className = 'check-button';
    checkButton.dataset.habitId = habit.id;
    checkButton.setAttribute('aria-pressed', String(done)); // für Bildschirmleser (VoiceOver)
    checkButton.setAttribute('aria-label', `${habit.name} abhaken`);

    const check = document.createElement('span');
    check.className = 'check';
    const sets = isCounter(habit) ? setsOn(data, day, habit.id) : [];
    if (isCounter(habit)) {
      // Zähler: Anzahl der Sätze im Kreis, vor dem ersten Satz ein Plus.
      // Ein Haken aus der Zeit vor dem Zähler bleibt ein Haken.
      checkButton.removeAttribute('aria-pressed');
      checkButton.setAttribute('aria-label', `${habit.name}: einen Satz zählen, heute ${sets.length}`);
      if (sets.length > 0 || !done) {
        check.classList.add('count');
        check.textContent = sets.length > 0 ? sets.length : '+';
      }
    }
    check.setAttribute('aria-hidden', 'true');
    checkButton.appendChild(check);

    const calendarButton = document.createElement('button');
    calendarButton.type = 'button';
    calendarButton.className = 'open-calendar';
    calendarButton.dataset.habitId = habit.id;

    // Mitte: Name und darunter eine kleine graue Hinweiszeile
    const text = document.createElement('span');
    text.className = 'text';

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = habit.name;
    text.appendChild(name);

    const hint = hintText(habit, result, isCounter(habit) ? setsText(sets, unitOf(habit)) : chosenOption(data, day, habit.id));
    if (hint) {
      const hintElement = document.createElement('span');
      hintElement.className = 'hint' + (result.rescueUntil ? ' rescue' : '');
      hintElement.textContent = hint;
      text.appendChild(hintElement);
    }

    // Streak rechts in der Zeile, bei 0 leer. Wochenziele zählen in Wochen ("Wo.").
    const streakElement = document.createElement('span');
    streakElement.className = 'streak';
    if (result.streak) {
      const isWeekly = habit.rhythm === 'weekly';
      streakElement.textContent = `🔥 ${result.streak}${isWeekly ? ' Wo.' : ''}`;
      const one = result.streak === 1;
      const unit = isWeekly ? (one ? 'Woche' : 'Wochen') : (one ? 'Tag' : 'Tage');
      streakElement.setAttribute('aria-label', `Streak ${result.streak} ${unit}`);
    }

    calendarButton.append(text, streakElement);
    row.append(checkButton, calendarButton);
    item.appendChild(row);
    if (isCounter(habit)) item.appendChild(buildCounterBar(habit.counter.reps, done, unitOf(habit)));
    if (activeSteps(habit).length > 0) {
      const steps = stepsForDay(data, habit, day, day);
      const open = openSteps === habit.id;
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'steps-toggle';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = `${open ? '▾' : '▸'} Unterpunkte ${stepsCount(steps)}`;
      item.appendChild(toggle);
      if (open) item.appendChild(buildStepList(steps));
    }

    // Aufgeklappte Auswahl (nur bei Gewohnheiten mit options, z. B. Ausdauer)
    if (openPicker === habit.id && !done) {
      item.appendChild(buildPicker(habit));
    }

    listElement.appendChild(item);
  }
}

// Liste der Unterpunkte zum Abhaken. Wird auch im Monatskalender benutzt (calendar.js).
function buildStepList(steps, readOnly = false) {
  const list = document.createElement('ul');
  list.className = 'step-list';
  for (const step of steps) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'step' + (step.checked ? ' checked' : '');
    button.dataset.stepId = step.id;
    button.disabled = readOnly;
    button.setAttribute('aria-pressed', String(step.checked));
    const box = document.createElement('span');
    box.className = 'step-box';
    box.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'step-name';
    name.textContent = step.name;
    button.append(box, name);
    item.appendChild(button);
    list.appendChild(item);
  }
  return list;
}

// Zeile unter einer Gewohnheit mit Zähler: "−" nimmt den letzten Satz zurück,
// das Feld bestimmt die Stückzahl für die nächsten Sätze (leer = nur Sätze zählen).
// Wird auch im Monatskalender benutzt (calendar.js).
function buildCounterBar(reps, canRemove, unit) {
  const bar = document.createElement('div');
  bar.className = 'counter-bar';
  const minus = document.createElement('button');
  minus.type = 'button';
  minus.className = 'set-remove';
  minus.textContent = '−';
  minus.disabled = !canRemove;
  minus.setAttribute('aria-label', 'Letzten Satz zurücknehmen');
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'text';
  input.inputMode = 'numeric'; // Zifferntastatur auf dem iPhone
  input.className = 'reps-input';
  input.maxLength = 3;
  input.placeholder = 'Zahl';
  input.value = reps === null ? '' : reps;
  label.append(input, ` ${unit} pro Satz`);
  bar.append(minus, label);
  return bar;
}

// Baut die Knopfreihe "Laufen · Radfahren · Schwimmen · Abbrechen".
function buildPicker(habit) {
  const picker = document.createElement('div');
  picker.className = 'picker';
  for (const option of habit.options) {
    const optionButton = document.createElement('button');
    optionButton.type = 'button';
    optionButton.className = 'option';
    optionButton.dataset.habitId = habit.id;
    optionButton.dataset.option = option;
    optionButton.textContent = option;
    picker.appendChild(optionButton);
  }
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'cancel';
  cancel.textContent = 'Abbrechen';
  picker.appendChild(cancel);
  return picker;
}

// Antippen: Ein einziger "Zuhörer" auf der ganzen Liste schaut nach,
// welcher Knopf angetippt wurde.
listElement.addEventListener('click', (event) => {
  // Das iPhone meldet eine eingetippte Stückzahl nicht sicher, bevor der Tipp auf den
  // Kreis ankommt. Deshalb die Felder hier selbst auslesen (nicht beim Tippen ins Feld).
  if (!event.target.closest('.counter-bar label')) {
    listElement.querySelectorAll('.reps-input').forEach(applyReps);
  }

  const optionButton = event.target.closest('button.option');
  const cancelButton = event.target.closest('button.cancel');
  const habitButton = event.target.closest('button.check-button');
  const calendarButton = event.target.closest('button.open-calendar');
  const removeButton = event.target.closest('button.set-remove');

  // Leere Liste: "Gewohnheit anlegen" öffnet die Daten-Ansicht mit dem Formular (data-view.js)
  if (event.target.closest('button.start-add')) {
    openDataView();
    addButton.click();
    return;
  }

  if (calendarButton) {
    openPicker = null;
    openCalendar(calendarButton.dataset.habitId); // steht in calendar.js
    return;
  }

  if (event.target.closest('button.done-toggle')) {
    ui.doneCollapsed = !ui.doneCollapsed;
    saveUiState(ui);
    renderHeld();
    return;
  }

  // Unterpunkte auf- und zuklappen oder abhaken. Das ändert nie den Haken der
  // Gewohnheit, deshalb ist danach auch kein Kampftag zu prüfen.
  const stepsToggle = event.target.closest('button.steps-toggle');
  const stepButton = event.target.closest('button.step');
  if (stepsToggle) {
    const habitId = habitIdOfRow(stepsToggle);
    openSteps = openSteps === habitId ? null : habitId;
    renderHeld();
    return;
  }
  if (stepButton) {
    toggleStep(data, shownDay, habitIdOfRow(stepButton), stepButton.dataset.stepId);
    saveData(data);
    renderHeld();
    return;
  }

  // Stand vor dem Antippen, um zu erkennen, ob heute dadurch zum Kampftag wird
  const before = calculateBattleDays(data.habits, data.entries, shownDay);

  if (optionButton) {
    // Option gewählt: abhaken mit Option, Auswahl zuklappen
    setDoneWithOption(data, shownDay, optionButton.dataset.habitId, optionButton.dataset.option);
    saveData(data);
    openPicker = null;
  } else if (cancelButton) {
    openPicker = null;
  } else if (removeButton) {
    removeSet(data, shownDay, habitIdOfRow(removeButton));
    saveData(data);
  } else if (habitButton) {
    const habitId = habitButton.dataset.habitId;
    const habit = findHabit(data, habitId);
    const hasOptions = Boolean(habit.options && habit.options.length);

    if (isCounter(habit)) {
      addSet(data, shownDay, habitId, habit.counter.reps);
      saveData(data);
      openPicker = null;
    } else if (hasOptions && !isDone(data, shownDay, habitId)) {
      // Noch nicht erledigt: Auswahl auf- bzw. zuklappen, noch nichts speichern
      openPicker = openPicker === habitId ? null : habitId;
    } else {
      // Normale Gewohnheit, oder Haken (samt Option) zurücknehmen
      toggleDone(data, shownDay, habitId);
      saveData(data);
      openPicker = null;
    }
  } else {
    return;
  }

  // Vollbild "Kampftag erfüllt": nur wenn dieses Antippen den Tag vollendet hat,
  // und höchstens einmal pro Tag (auch nach Neuladen, siehe agoge-ui)
  const after = calculateBattleDays(data.habits, data.entries, shownDay);
  if (shouldCelebrate(before, after, shownDay, ui.celebratedDay)) {
    ui.celebratedDay = shownDay;
    saveUiState(ui);
    showOverlay(shownDay, calculateProgress(data.habits, data.entries, shownDay));
  }
  renderHeld();
});

// Zu welcher Gewohnheit gehört dieses Element in der Liste?
function habitIdOfRow(element) {
  return element.closest('.habit-row').querySelector('.check-button').dataset.habitId;
}

// Stückzahl aus dem Feld übernehmen: gilt für die nächsten Sätze und für heutige Sätze,
// die noch keine Zahl haben. Hier absichtlich kein render(): Tippt man direkt vom Feld auf
// den Kreis, würde der Kreis sonst unter dem Finger ersetzt. Nur der Hinweistext ändert sich.
function applyReps(input) {
  const habit = findHabit(data, habitIdOfRow(input));
  const { counter } = habit;
  const checked = checkReps(input.value);
  if (checked.ok && checked.reps !== counter.reps) {
    const oldText = setsText(setsOn(data, shownDay, habit.id), unitOf(habit));
    counter.reps = checked.reps;
    fillOpenSets(data, shownDay, habit.id, checked.reps);
    saveData(data);
    const hint = input.closest('.habit-row').querySelector('.hint');
    if (hint && oldText) {
      hint.textContent = hint.textContent.replace(oldText, () => setsText(setsOn(data, shownDay, habit.id), unitOf(habit)));
    }
  }
  input.value = counter.reps === null ? '' : counter.reps; // Ungültiges zurücksetzen
}

listElement.addEventListener('change', (event) => {
  if (event.target.classList.contains('reps-input')) applyReps(event.target);
});

// Enter/„Fertig“ im Stückzahl-Feld schließt die Tastatur
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.classList.contains('reps-input')) event.target.blur();
});

// Wenn die App aus dem Hintergrund zurückkommt (z. B. am nächsten Morgen)
// oder einfach über Mitternacht offen bleibt: neuen Tag anzeigen.
function refreshIfNewDay() {
  if (dateKey(getToday()) !== shownDay) {
    openPicker = null;
    render();
    if (calHabit) renderCalendar(); // offener Kalender kennt dann den neuen Tag
    if (!overallView.hidden) renderOverall(); // ebenso der Gesamtkalender
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshIfNewDay();
});
setInterval(refreshIfNewDay, 60 * 1000);

render();

// Service Worker anmelden (sw.js), damit die App auch offline startet.
// Klappt nur über https:// oder localhost; sonst läuft die App einfach ohne.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.error('Service Worker nicht angemeldet:', error);
  });
}

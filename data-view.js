// data-view.js
// Ansicht "Daten": Gewohnheiten verwalten, Backup exportieren und importieren.
// Die Rechen- und Prüffunktionen stehen in manage.js und backup.js,
// das Speichern in storage.js.
//
// Nutzt aus app.js: data, ui, render(), getToday()
// (wird erst beim Antippen gebraucht, deshalb darf app.js später geladen werden)

const dataView = document.getElementById('data-view');
const dataCurrent = document.getElementById('data-current');
const dataLastBackup = document.getElementById('data-last-backup');
const dataStatus = document.getElementById('data-status');
const importFile = document.getElementById('import-file');
const importConfirm = document.getElementById('import-confirm');
const importPreview = document.getElementById('import-preview');

let pendingImport = null; // geprüftes Backup, das auf "Ersetzen" wartet

// ---------- Texte ----------

// z. B. "8 Gewohnheiten (1 archiviert), 143 Einträge (05.12.2026–06.12.2026)"
function summaryText(summary) {
  const archived = summary.archived ? ` (${summary.archived} archiviert)` : '';
  const habits = `${summary.habits} ${summary.habits === 1 ? 'Gewohnheit' : 'Gewohnheiten'}${archived}`;
  const entries = `${summary.entries} ${summary.entries === 1 ? 'Eintrag' : 'Einträge'}`;
  const period = summary.from
    ? ` (${germanDate(summary.from)}–${germanDate(summary.to)})`
    : '';
  const notes = summary.notes ? `, ${summary.notes} ${summary.notes === 1 ? 'Notiz' : 'Notizen'}` : '';
  return `${habits}, ${entries}${period}${notes}`;
}

function showStatus(message, isError = false) {
  dataStatus.textContent = message;
  dataStatus.classList.toggle('error', isError);
}

// ---------- Öffnen und Schließen ----------

function openDataView() {
  todayView.hidden = true;
  dataView.hidden = false;
  window.scrollTo(0, 0);
  hideImportConfirm();
  showStatus('');
  resetManager();
  renderDataView();
}

// Zeichnet Verwaltung und Übersicht neu (z. B. nach jeder Änderung)
function renderDataView() {
  renderHabitManager();
  dataCurrent.textContent = `Aktuell gespeichert: ${summaryText(backupSummary(data))}.`;
  renderLastBackup();
}

// "Letztes Backup: 19.11.2026 (vor 30 Tagen)." (Etappe G1)
function renderLastBackup() {
  dataLastBackup.textContent = lastBackupText(ui.lastBackupDay, dateKey(getToday()));
}

// Merkt sich den Tag des letzten Backups; ein "Später" ist damit erledigt.
function rememberBackup(day) {
  ui.lastBackupDay = day;
  ui.backupSnoozedUntil = null;
  saveUiState(ui);
  renderLastBackup();
}

function closeDataView() {
  hideImportConfirm();
  dataView.hidden = true;
  todayView.hidden = false;
  render();
}

// ---------- Export ----------

// Startet den Download der Datei (Ausweichweg, wenn Teilen nicht geht)
function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10 * 1000);
}

// Teilen-Menü des iPhones (Web Share API). Manche Geräte teilen JSON-Dateien
// nur als "Text"; deshalb wird notfalls derselbe Inhalt als text/plain angeboten.
// Ergebnis: "shared", "cancelled" oder "unsupported"
async function shareFile(text, name) {
  if (!navigator.canShare) return 'unsupported';
  for (const type of ['application/json', 'text/plain']) {
    const file = new File([text], name, { type });
    if (!navigator.canShare({ files: [file] })) continue;
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled'; // Nutzer hat abgebrochen
      console.error('Teilen fehlgeschlagen:', error);
      return 'unsupported';
    }
  }
  return 'unsupported';
}

async function exportBackup() {
  hideImportConfirm();
  const now = new Date();
  const today = dateKey(getToday());
  const name = exportFileName(now);
  const text = buildExportText(data, now);

  const result = await shareFile(text, name);
  if (result === 'cancelled') {
    showStatus('');
    return;
  }
  if (result === 'unsupported') {
    downloadFile(new File([text], name, { type: 'application/json' }));
  }
  // Ob die Datei wirklich gesichert wurde, verrät das iPhone der App nicht.
  rememberBackup(today);
  showStatus(`Backup erstellt: ${name}`);
}

// ---------- Import ----------

function hideImportConfirm() {
  pendingImport = null;
  importConfirm.hidden = true;
  importPreview.textContent = '';
}

async function handleChosenFile() {
  const file = importFile.files[0];
  importFile.value = ''; // damit dieselbe Datei später erneut gewählt werden kann
  hideImportConfirm();
  if (!file) return;

  if (file.size > BACKUP_MAX_BYTES) {
    showStatus('Die Datei ist zu groß für ein Agoge-Backup. Nichts wurde verändert.', true);
    return;
  }

  let text;
  try {
    text = await file.text();
  } catch (error) {
    showStatus('Die Datei konnte nicht gelesen werden. Nichts wurde verändert.', true);
    return;
  }

  const result = parseImport(text);
  if (!result.ok) {
    showStatus(`${result.error} Nichts wurde verändert.`, true);
    return;
  }

  pendingImport = result;
  const exportedAt = result.exportedAt
    ? ` vom ${germanDate(result.exportedAt.slice(0, 10))}, ${result.exportedAt.slice(11, 16)} Uhr`
    : '';
  importPreview.textContent =
    `Backup${exportedAt}: ${summaryText(result.summary)}. ` +
    'Ersetzt alle aktuellen Daten.';
  importConfirm.hidden = false;
  showStatus('');
}

function applyImport() {
  if (!pendingImport) return;
  const importedDay = backupDayOfImport(pendingImport.exportedAt, dateKey(getToday()));
  const ok = replaceAllData(pendingImport.data);
  hideImportConfirm();
  if (!ok) {
    showStatus('Speichern fehlgeschlagen. Nichts wurde verändert.', true);
    return;
  }
  data = loadData(); // Variable aus app.js: ab jetzt mit den importierten Daten rechnen
  markRankSeen(); // nach einem Import keine Rang-Meldung (app.js)
  if (importedDay) rememberBackup(importedDay); // der neue Stand ist so alt wie diese Datei
  resetManager();
  renderDataView();
  showStatus('Import abgeschlossen. Der vorherige Stand wurde als Sicherheitskopie aufbewahrt.');
}

// ---------- Antippen ----------

document.getElementById('open-data').addEventListener('click', openDataView);
document.getElementById('data-close').addEventListener('click', closeDataView);
document.getElementById('export-button').addEventListener('click', exportBackup);
document.getElementById('import-button').addEventListener('click', () => {
  hideImportConfirm();
  showStatus('');
  importFile.click();
});
importFile.addEventListener('change', handleChosenFile);
document.getElementById('import-cancel').addEventListener('click', () => {
  hideImportConfirm();
  showStatus('Import abgebrochen. Nichts wurde verändert.');
});
document.getElementById('import-apply').addEventListener('click', applyImport);

// ---------- Gewohnheiten verwalten ----------

const activeList = document.getElementById('active-habits');
const archivedList = document.getElementById('archived-habits');
const archivedTitle = document.getElementById('archived-title');
const archivedHelp = document.getElementById('archived-help');
const manageStatus = document.getElementById('manage-status');
const addButton = document.getElementById('add-habit-button');
const addForm = document.getElementById('add-habit-form');
const addError = document.getElementById('add-error');
const newName = document.getElementById('new-name');
const newDays = document.getElementById('new-days');
const newTargetRow = document.getElementById('new-target-row');
const newTarget = document.getElementById('new-target');

let renamingId = null; // Gewohnheit, die gerade umbenannt wird
let deletingId = null; // Gewohnheit, deren Löschen gerade nachgefragt wird
let stepsId = null;    // Gewohnheit, deren Unterpunkte gerade bearbeitet werden
let measuresId = null; // Gewohnheit, deren Mengen-Einheiten gerade bearbeitet werden

function todayKey() {
  return dateKey(getToday());
}

function showManageStatus(message, isError = false) {
  manageStatus.textContent = message;
  manageStatus.classList.toggle('error', isError);
}

function resetManager() {
  renamingId = null;
  deletingId = null;
  stepsId = null;
  measuresId = null;
  closeAddForm();
  showManageStatus('');
}

// Kleiner Knopf in einer Verwaltungszeile
function actionButton(action, habitId, text, label, extraClass = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `manage-button ${extraClass}`.trim();
  button.dataset.action = action;
  button.dataset.habitId = habitId;
  button.textContent = text;
  if (label) button.setAttribute('aria-label', label);
  return button;
}

function metaLine(text) {
  const meta = document.createElement('span');
  meta.className = 'manage-meta';
  meta.textContent = text;
  return meta;
}

function nameBlock(habit, meta) {
  const block = document.createElement('div');
  block.className = 'manage-main';
  const name = document.createElement('span');
  name.className = 'manage-name';
  name.textContent = habit.name;
  block.append(name, metaLine(meta));
  return block;
}

// Zeile im Umbenennen-Modus: Eingabefeld plus Sichern/Abbrechen
function renameRow(habit) {
  const item = document.createElement('li');
  item.className = 'manage-row';
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'text-input rename-input';
  input.maxLength = MAX_NAME_LENGTH;
  input.value = habit.name;
  input.setAttribute('aria-label', 'Neuer Name');
  const actions = document.createElement('div');
  actions.className = 'manage-actions';
  actions.append(
    actionButton('rename-cancel', habit.id, 'Abbrechen'),
    actionButton('rename-save', habit.id, 'Sichern', null, 'primary'),
  );
  item.append(input, actions);
  return item;
}

function activeRow(habit, index, count) {
  if (habit.id === renamingId) return renameRow(habit);
  const item = document.createElement('li');
  item.className = 'manage-row';
  const actions = document.createElement('div');
  actions.className = 'manage-actions';
  const up = actionButton('up', habit.id, '↑', `${habit.name} nach oben`, 'arrow');
  const down = actionButton('down', habit.id, '↓', `${habit.name} nach unten`, 'arrow');
  up.disabled = index === 0;
  down.disabled = index === count - 1;
  actions.append(
    up,
    down,
    actionButton('rename', habit.id, 'Umbenennen'),
    actionButton('archive', habit.id, 'Archivieren'),
  );
  // Gewohnheiten mit fester Auswahl (Ausdauer) haben keinen Zähler
  if (!(habit.options && habit.options.length)) {
    const counter = actionButton('counter', habit.id, `Mehrmals am Tag zählen: ${isCounter(habit) ? 'an' : 'aus'}`,
      null, isCounter(habit) ? 'primary' : '');
    counter.setAttribute('aria-pressed', String(isCounter(habit)));
    actions.appendChild(counter);
  }
  const units = activeMeasures(habit).map((measure) => measure.unit);
  // Grün erst, wenn wirklich eine Einheit da ist; das Aufklappen allein schaltet noch nichts ein
  const measuresOpen = habit.id === measuresId;
  const measuresState = units.length ? units.join(', ') : (measuresOpen ? 'Einheit wählen' : 'aus');
  const measuresButton = actionButton('measures', habit.id, `Mengen: ${measuresState} ${measuresOpen ? '▾' : '▸'}`,
    null, units.length ? 'primary' : '');
  measuresButton.setAttribute('aria-expanded', String(measuresOpen));
  actions.appendChild(measuresButton);
  const stepTotal = activeSteps(habit).length;
  const stepsButton = actionButton('steps', habit.id, `Unterpunkte${stepTotal ? ` (${stepTotal})` : ''}`,
    null, habit.id === stepsId ? 'primary' : '');
  stepsButton.setAttribute('aria-expanded', String(habit.id === stepsId));
  actions.appendChild(stepsButton);
  item.append(nameBlock(habit, `${rhythmText(habit)} · seit ${germanDate(habit.startDate)}`), actions);
  if (isCounter(habit)) item.appendChild(unitField(habit));
  if (habit.id === measuresId) item.appendChild(measuresEditor(habit));
  if (habit.id === stepsId) item.appendChild(stepsEditor(habit));
  return item;
}

// Was zählt der Zähler? (Etappe G2) Leer = Name der Gewohnheit
function unitField(habit) {
  const label = document.createElement('label');
  label.className = 'unit-field';
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'text-input unit-input';
  input.maxLength = MAX_NAME_LENGTH;
  input.autocomplete = 'off';
  input.dataset.habitId = habit.id;
  input.placeholder = habit.name;
  input.value = habit.counter.unit || '';
  label.append('Gezählt wird:', input);
  return label;
}

// Einheiten für Mengen bearbeiten (Etappe I): vorhandene mit ✕, darunter Auswahl und "Hinzufügen"
function measuresEditor(habit) {
  const editor = document.createElement('div');
  editor.className = 'steps-editor';
  const active = activeMeasures(habit);
  for (const { id, unit } of active) {
    const line = document.createElement('div');
    line.className = 'steps-line measure-line';
    const name = document.createElement('span');
    name.textContent = unit;
    const remove = actionButton('measure-remove', habit.id, '✕', `${unit} entfernen`, 'arrow danger-text');
    remove.dataset.measureId = id;
    line.append(name, remove);
    editor.appendChild(line);
  }
  if (active.length < MAX_MEASURES) {
    const line = document.createElement('div');
    line.className = 'steps-line';
    const select = document.createElement('select');
    select.className = 'text-input measure-select';
    select.setAttribute('aria-label', 'Einheit');
    for (const unit of UNIT_PRESETS.filter((preset) => !active.some((measure) => measure.unit === preset))) {
      select.add(new Option(unit, unit));
    }
    select.add(new Option('Eigene …', ''));
    const own = document.createElement('input');
    own.type = 'text';
    own.className = 'text-input measure-own';
    own.maxLength = MAX_UNIT_LENGTH;
    own.autocomplete = 'off';
    own.placeholder = 'z. B. Liter';
    own.setAttribute('aria-label', 'Eigene Einheit');
    own.hidden = true;
    select.addEventListener('change', () => {
      own.hidden = select.value !== '';
      if (!own.hidden) own.focus();
    });
    line.append(select, own, actionButton('measure-add', habit.id, 'Hinzufügen', null, 'primary'));
    editor.appendChild(line);
  }
  const help = document.createElement('p');
  help.className = 'data-help';
  help.textContent = 'Bis zu zwei Einheiten. Jede Eingabe wird dazugezählt und hakt den Tag ab; '
    + 'abhaken ohne Zahl geht weiterhin. Haken und Streak ändern sich durch die Einheiten nicht.';
  editor.appendChild(help);
  return editor;
}

// Unterpunkte bearbeiten (Etappe E3b): je Punkt ein Namensfeld mit ↑ ↓ ✕, darunter "Hinzufügen"
function stepsEditor(habit) {
  const editor = document.createElement('div');
  editor.className = 'steps-editor';
  const steps = activeSteps(habit);
  const stepInput = (className, label) => {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = `text-input ${className}`;
    input.maxLength = MAX_NAME_LENGTH;
    input.autocomplete = 'off';
    input.dataset.habitId = habit.id;
    input.setAttribute('aria-label', label);
    return input;
  };
  steps.forEach((step, index) => {
    const line = document.createElement('div');
    line.className = 'steps-line';
    const input = stepInput('step-rename', 'Name des Unterpunkts');
    input.value = step.name;
    const up = actionButton('step-up', habit.id, '↑', `${step.name} nach oben`, 'arrow');
    const down = actionButton('step-down', habit.id, '↓', `${step.name} nach unten`, 'arrow');
    const remove = actionButton('step-remove', habit.id, '✕', `${step.name} entfernen`, 'arrow danger-text');
    up.disabled = index === 0;
    down.disabled = index === steps.length - 1;
    for (const element of [input, up, down, remove]) element.dataset.stepId = step.id;
    line.append(input, up, down, remove);
    editor.appendChild(line);
  });
  const addLine = document.createElement('div');
  addLine.className = 'steps-line';
  const newInput = stepInput('step-new', 'Neuer Unterpunkt');
  newInput.placeholder = 'Neuer Unterpunkt';
  addLine.append(newInput, actionButton('step-add', habit.id, 'Hinzufügen', null, 'primary'));
  const help = document.createElement('p');
  help.className = 'data-help';
  help.textContent = 'Freiwillig zum Abhaken in der Heute-Liste. Haken und Streak der Gewohnheit ändern sich dadurch nicht.';
  editor.append(addLine, help);
  return editor;
}

function archivedRow(habit) {
  const item = document.createElement('li');
  item.className = 'manage-row';
  const open = habit.archived.find((period) => period.to === null);
  item.appendChild(nameBlock(habit, `${rhythmText(habit)} · archiviert seit ${germanDate(open.from)}`));

  const actions = document.createElement('div');
  actions.className = 'manage-actions';
  if (habit.id === deletingId) {
    const entries = countEntries(data, habit.id);
    const question = document.createElement('p');
    question.className = 'delete-question';
    const notes = countNotes(data, habit.id);
    const parts = [];
    if (entries > 0) parts.push(entries === 1 ? 'der 1 Eintrag' : `alle ${entries} Einträge`);
    if (notes > 0) parts.push(notes === 1 ? '1 Notiz' : `${notes} Notizen`);
    const what = parts.length === 0 ? `„${habit.name}“ (ohne Einträge) wird`
      : `„${habit.name}“ und ${parts.join(' und ')} werden`;
    question.textContent = `${what} endgültig gelöscht. Das kann nicht rückgängig gemacht werden.`;
    item.appendChild(question);
    actions.append(
      actionButton('delete-cancel', habit.id, 'Abbrechen'),
      actionButton('delete-confirm', habit.id, 'Endgültig löschen', null, 'danger'),
    );
  } else {
    actions.append(
      actionButton('restore', habit.id, 'Wiederherstellen', null, 'primary'),
      actionButton('calendar', habit.id, 'Kalender'),
      actionButton('delete', habit.id, 'Löschen', `${habit.name} endgültig löschen`, 'danger-text'),
    );
  }
  item.appendChild(actions);
  return item;
}

function renderHabitManager() {
  const active = data.habits.filter((habit) => !isArchivedNow(habit));
  const archived = data.habits.filter((habit) => isArchivedNow(habit));

  activeList.innerHTML = '';
  if (active.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'manage-empty';
    empty.textContent = 'Keine aktiven Gewohnheiten.';
    activeList.appendChild(empty);
  }
  active.forEach((habit, index) => activeList.appendChild(activeRow(habit, index, active.length)));

  archivedList.innerHTML = '';
  archived.forEach((habit) => archivedList.appendChild(archivedRow(habit)));
  archivedTitle.hidden = archived.length === 0;
  archivedHelp.hidden = archived.length === 0;
  archivedList.hidden = archived.length === 0;

  const input = activeList.querySelector('.rename-input');
  if (input) input.focus();
}

// Nach jeder erfolgreichen Änderung: speichern, neu zeichnen, Meldung zeigen
function afterChange(message) {
  saveData(data);
  renderDataView();
  render(); // Heute-Liste im Hintergrund aktuell halten
  showManageStatus(message);
}

function handleManageClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const habitId = button.dataset.habitId;
  const habit = findHabit(data, habitId);
  if (!habit) return;
  const today = todayKey();
  let result;

  switch (button.dataset.action) {
    case 'up':
    case 'down':
      moveHabit(data, habitId, button.dataset.action === 'up' ? -1 : 1);
      afterChange('');
      // Fokus auf demselben Pfeil behalten, damit man mehrmals tippen kann
      activeList.querySelector(`button[data-action="${button.dataset.action}"][data-habit-id="${habitId}"]`)
        ?.focus();
      return;
    case 'rename':
      renamingId = habitId;
      deletingId = null;
      showManageStatus('');
      renderHabitManager();
      return;
    case 'rename-cancel':
      renamingId = null;
      renderHabitManager();
      return;
    case 'rename-save': {
      const input = activeList.querySelector('.rename-input');
      result = renameHabit(data, habitId, input.value);
      if (!result.ok) {
        showManageStatus(result.error, true);
        return;
      }
      renamingId = null;
      afterChange(`Umbenannt in „${result.habit.name}“. Historie und Streak bleiben.`);
      return;
    }
    case 'measures':
      if (isCounter(habit)) {
        showManageStatus(`„${habit.name}“: Bitte zuerst „Mehrmals am Tag zählen“ ausschalten.`, true);
        return;
      }
      measuresId = measuresId === habitId ? null : habitId;
      stepsId = null;
      showManageStatus('');
      renderHabitManager();
      return;
    case 'measure-add':
      result = addMeasure(habit, activeList.querySelector('.measure-select').value
        || activeList.querySelector('.measure-own').value);
      if (!result.ok) {
        showManageStatus(result.error, true);
        return;
      }
      afterChange(`„${habit.name}“: ${result.measure.unit} hinzugefügt. Historie und Streak bleiben.`);
      return;
    case 'measure-remove': {
      const { unit } = habit.measures.find((measure) => measure.id === button.dataset.measureId);
      removeMeasure(data, habitId, button.dataset.measureId);
      afterChange(`„${unit}“ entfernt. Eingetragene Werte bleiben gespeichert.`);
      return;
    }
    case 'steps':
      stepsId = stepsId === habitId ? null : habitId;
      measuresId = null;
      showManageStatus('');
      renderHabitManager();
      return;
    case 'step-add':
      result = addStep(habit, activeList.querySelector('.step-new').value);
      if (!result.ok) {
        showManageStatus(result.error, true);
        return;
      }
      afterChange(`„${result.step.name}“ hinzugefügt.`);
      activeList.querySelector('.step-new')?.focus(); // gleich den nächsten eintippen
      return;
    case 'step-up':
    case 'step-down':
      moveStep(habit, button.dataset.stepId, button.dataset.action === 'step-up' ? -1 : 1);
      afterChange('');
      activeList.querySelector(`button[data-action="${button.dataset.action}"][data-step-id="${button.dataset.stepId}"]`)
        ?.focus();
      return;
    case 'step-remove': {
      const { name } = habit.steps.find((step) => step.id === button.dataset.stepId);
      removeStep(data, habitId, button.dataset.stepId);
      afterChange(`„${name}“ entfernt. Frühere Häkchen bleiben im Kalender sichtbar.`);
      return;
    }
    case 'counter':
      if (!isCounter(habit) && activeMeasures(habit).length > 0) {
        showManageStatus(`„${habit.name}“: Bitte zuerst die Mengen entfernen.`, true);
        return;
      }
      measuresId = null;
      setCounter(habit, !isCounter(habit));
      afterChange(isCounter(habit)
        ? `„${habit.name}“: Jeder Tipp auf den Kreis zählt jetzt einen Satz. Historie und Streak bleiben.`
        : `„${habit.name}“: wieder einfach abhaken. Gezählte Sätze bleiben gespeichert.`);
      return;
    case 'archive':
      archiveHabit(data, habitId, today);
      renamingId = null;
      afterChange(`„${habit.name}“ archiviert. Die Historie bleibt erhalten.`);
      return;
    case 'restore':
      restoreHabit(data, habitId, today);
      deletingId = null;
      afterChange(`„${habit.name}“ wiederhergestellt.`);
      return;
    case 'calendar':
      openCalendar(habitId, dataView);
      return;
    case 'delete':
      deletingId = habitId;
      renamingId = null;
      showManageStatus('');
      renderHabitManager();
      return;
    case 'delete-cancel':
      deletingId = null;
      renderHabitManager();
      showManageStatus('Löschen abgebrochen. Nichts wurde verändert.');
      return;
    case 'delete-confirm':
      result = deleteHabit(data, habitId);
      deletingId = null;
      if (!result.ok) {
        showManageStatus(result.error, true);
        return;
      }
      afterChange(`„${habit.name}“ wurde endgültig gelöscht.`);
      return;
    default:
  }
}

activeList.addEventListener('click', handleManageClick);
archivedList.addEventListener('click', handleManageClick);

// Bezeichnung des Zählers geändert: sofort speichern, ohne Neuzeichnen (wie bei den Unterpunkten)
activeList.addEventListener('change', (event) => {
  if (!event.target.classList.contains('unit-input')) return;
  const habit = findHabit(data, event.target.dataset.habitId);
  const result = setUnit(habit, event.target.value);
  if (result.ok) {
    saveData(data);
    render();
  }
  showManageStatus(result.ok ? `„${habit.name}“ zählt: ${unitOf(habit)}.` : result.error, !result.ok);
  event.target.value = habit.counter.unit || '';
});

// Unterpunkt umbenannt: sofort speichern. Hier kein Neuzeichnen, sonst ginge ein Tipp
// vom Feld direkt auf einen Knopf verloren.
activeList.addEventListener('change', (event) => {
  if (!event.target.classList.contains('step-rename')) return;
  const { habitId, stepId } = event.target.dataset;
  const habit = findHabit(data, habitId);
  const result = renameStep(habit, stepId, event.target.value);
  if (result.ok) {
    saveData(data);
    render();
  }
  showManageStatus(result.ok ? 'Unterpunkt umbenannt.' : result.error, !result.ok);
  event.target.value = activeSteps(habit).find((step) => step.id === stepId).name;
});

// Enter im Umbenennen-Feld = Sichern, bei Unterpunkten = Hinzufügen bzw. Übernehmen
activeList.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.classList.contains('step-new')) {
    event.preventDefault();
    activeList.querySelector('button[data-action="step-add"]').click();
    return;
  }
  if (event.key === 'Enter' && event.target.matches('.step-rename, .unit-input')) event.target.blur();
  if (event.key !== 'Enter' || !event.target.classList.contains('rename-input')) return;
  event.preventDefault();
  activeList.querySelector('button[data-action="rename-save"]').click();
});

// ---------- Neue Gewohnheit ----------

function chosenRhythm() {
  return addForm.querySelector('input[name="rhythm"]:checked').value;
}

function updateRhythmFields() {
  const rhythm = chosenRhythm();
  newDays.hidden = rhythm !== 'weekdays';
  newTargetRow.hidden = rhythm !== 'weekly';
}

function closeAddForm() {
  addForm.reset();
  addForm.hidden = true;
  addButton.hidden = false;
  addError.textContent = '';
  updateRhythmFields();
}

addButton.addEventListener('click', () => {
  renamingId = null;
  deletingId = null;
  renderHabitManager();
  showManageStatus('');
  addForm.hidden = false;
  addButton.hidden = true;
  newName.focus();
});

addForm.addEventListener('change', updateRhythmFields);
document.getElementById('add-cancel').addEventListener('click', closeAddForm);

addForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const days = [...newDays.querySelectorAll('input:checked')].map((box) => Number(box.value));
  const result = addHabit(data, {
    name: newName.value,
    rhythm: chosenRhythm(),
    days,
    target: Number(newTarget.value),
    counter: document.getElementById('new-counter').checked,
  }, todayKey(), new Date());
  if (!result.ok) {
    addError.textContent = result.error;
    return;
  }
  closeAddForm();
  afterChange(`„${result.habit.name}“ angelegt (${rhythmText(result.habit)}).`);
});

// data-view.js
// Ansicht "Daten": Backup exportieren und importieren.
// Die Prüf- und Baufunktionen stehen in backup.js, das Speichern in storage.js.
//
// Nutzt aus app.js: data, render()
// (wird erst beim Antippen gebraucht, deshalb darf app.js später geladen werden)

const dataView = document.getElementById('data-view');
const dataCurrent = document.getElementById('data-current');
const dataStatus = document.getElementById('data-status');
const importFile = document.getElementById('import-file');
const importConfirm = document.getElementById('import-confirm');
const importPreview = document.getElementById('import-preview');

let pendingImport = null; // geprüftes Backup, das auf "Ersetzen" wartet

// ---------- Texte ----------

// "2026-12-06" → "06.12.2026"
function germanDate(day) {
  const [y, m, d] = day.split('-');
  return `${d}.${m}.${y}`;
}

// z. B. "8 Gewohnheiten, 143 Einträge (05.12.2026–06.12.2026)"
function summaryText(summary) {
  const habits = `${summary.habits} ${summary.habits === 1 ? 'Gewohnheit' : 'Gewohnheiten'}`;
  const entries = `${summary.entries} ${summary.entries === 1 ? 'Eintrag' : 'Einträge'}`;
  const period = summary.from
    ? ` (${germanDate(summary.from)}–${germanDate(summary.to)})`
    : '';
  return `${habits}, ${entries}${period}`;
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
  dataCurrent.textContent = `Aktuell gespeichert: ${summaryText(backupSummary(data))}.`;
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
  const name = exportFileName(dateKey(now));
  const text = buildExportText(data, now);

  const result = await shareFile(text, name);
  if (result === 'cancelled') {
    showStatus('');
    return;
  }
  if (result === 'unsupported') {
    downloadFile(new File([text], name, { type: 'application/json' }));
  }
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
  const ok = replaceAllData(pendingImport.data);
  hideImportConfirm();
  if (!ok) {
    showStatus('Speichern fehlgeschlagen. Nichts wurde verändert.', true);
    return;
  }
  data = loadData(); // Variable aus app.js: ab jetzt mit den importierten Daten rechnen
  dataCurrent.textContent = `Aktuell gespeichert: ${summaryText(backupSummary(data))}.`;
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

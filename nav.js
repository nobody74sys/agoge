// nav.js
// Wechsel zwischen den Ansichten (Etappe J). Merkt sich, von wo eine Seite geöffnet
// wurde, damit "‹ Zurück" genau dorthin führt. Es wird nichts gespeichert.
//
// Hauptseiten: Heute, Kalender (Gesamtkalender), Profil, Einstellungen.
// Alles andere sind Unterseiten.

// Jede Ansicht und wie sie gezeichnet wird. Die Funktionen stehen in den anderen Dateien
// und werden erst beim Öffnen gebraucht.
const VIEWS = {
  'today-view': () => render(),
  'overall-view': () => renderOverall(),
  'profile-view': () => renderProfile(),
  'data-view': () => renderDataView(),
  'habits-view': () => renderDataView(),
  'backup-view': () => renderDataView(),
  'ranks-view': () => renderRanks(),
  'calendar-view': () => renderCalendar(),
  'year-view': () => renderYearView(),
};

let currentView = 'today-view';
let viewStack = []; // Weg zurück: [{ id, scroll }], leer auf einer Hauptseite

function showView(id, scroll = 0) {
  document.activeElement?.blur(); // Eingetipptes noch übernehmen, Tastatur schließen
  if (id !== 'calendar-view' && id !== 'year-view') calHabit = null; // kein Kalender mehr offen
  currentView = id;
  for (const viewId of Object.keys(VIEWS)) {
    document.getElementById(viewId).hidden = viewId !== id;
  }
  VIEWS[id]();
  window.scrollTo(0, scroll);
}

// Unterseite öffnen
function openView(id) {
  viewStack.push({ id: currentView, scroll: window.scrollY });
  showView(id);
}

// Zurück zur vorigen Seite, an dieselbe Stelle
function goBack() {
  const previous = viewStack.pop() || { id: 'today-view', scroll: 0 };
  showView(previous.id, previous.scroll);
}

// Hauptseite öffnen: Der Weg zurück beginnt neu
function openMainView(id) {
  viewStack = [];
  showView(id);
}

for (const button of document.querySelectorAll('.back-button')) {
  button.addEventListener('click', goBack);
}

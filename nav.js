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
  markActiveTab();
  updateTyping();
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

// ---------- Leiste am unteren Rand ----------

const navBar = document.getElementById('nav-bar');

// Unterseiten gehören zu der Hauptseite, von der aus sie geöffnet wurden
function markActiveTab() {
  const main = viewStack.length ? viewStack[0].id : currentView;
  for (const tab of navBar.children) {
    if (tab.dataset.view === main) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
}

navBar.addEventListener('click', (event) => {
  const tab = event.target.closest('.nav-tab');
  if (!tab) return;
  if (tab.dataset.view === 'overall-view') openOverall(); // beginnt beim aktuellen Monat
  else openMainView(tab.dataset.view);
});

// Beim Eintippen ist die Leiste weg, sonst läge sie über der Tastatur auf den Feldern.
// Geprüft wird kurz verzögert: So erscheint sie nicht unter dem Finger, der gerade tippt,
// und auch dann wieder, wenn das Feld beim Neuzeichnen verschwunden ist.
const NO_KEYBOARD = ['checkbox', 'radio', 'button', 'submit', 'file'];

function isTyping() {
  const field = document.activeElement;
  return !!field && (field.tagName === 'TEXTAREA'
    || (field.tagName === 'INPUT' && !NO_KEYBOARD.includes(field.type)));
}

function updateTyping() {
  navBar.hidden = isTyping();
}

document.addEventListener('focusin', updateTyping);
for (const name of ['focusout', 'click']) {
  document.addEventListener(name, () => setTimeout(updateTyping, 250));
}
markActiveTab();

// ---------- Zurück ----------

for (const button of document.querySelectorAll('.back-button')) {
  button.addEventListener('click', goBack);
}

// Vom linken Rand wischen = "‹ Zurück" (swipe.js, Etappe K1); auf Hauptseiten ohne Wirkung
watchSwipeBack(() => (viewStack.length ? document.getElementById(currentView) : null), goBack);

// vorschau.js
// Avatar-Vorschau mit erfundenen Testdaten (Etappe C3).
//
// Für jeden Rang werden Testdaten erzeugt: eine tägliche Gewohnheit, die genau so
// viele Tage in Folge erledigt ist, wie der Rang verlangt. Rang und Avatar kommen
// dann aus derselben Rechnung wie in der App (calculateProgress, resolveAvatar).
// Diese Seite lädt storage.js nicht und schreibt nichts in den Speicher.

// Heutiger Tag nach Gerätezeit, Format JJJJ-MM-TT
function previewToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

// Testdaten: Gewohnheit seit "days" Tagen, alle Tage bis gestern erledigt, heute offen
function previewData(days, today) {
  const habit = { id: 'test', name: 'Test', rhythm: 'daily', startDate: addDays(today, -days), archived: [] };
  const entries = {};
  for (let day = habit.startDate; day < today; day = addDays(day, 1)) entries[day] = { test: { done: true } };
  return { habits: [habit], entries };
}

const TODAY = previewToday();
const state = {
  rank: 0,
  choice: { ...DEFAULT_AVATAR },
  badges: { schild: false, kranz: false, eisen: false, gymnasion: false, dreihundert: false },
};

const LABELS = {
  figures: { 1: 'Figur 1 · kurzer Bart', 2: 'Figur 2 · langes Haar', 3: 'Figur 3 · Locken' },
  cloaks: { rot: 'Rot', purpur: 'Purpur', ocker: 'Ocker' },
  signs: { lambda: 'Λ Lambda', keule: 'Keule', rosette: 'Rosette' },
  helmets: { standard: 'Standard', dreihundert: 'Sonderhelm' },
};

// Knopfreihe; aktiv = aktuell gewählt
function chips(containerId, items, isActive, onPick) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  for (const [value, label] of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preview-chip' + (isActive(value) ? ' active' : '');
    button.setAttribute('aria-pressed', String(isActive(value)));
    button.textContent = label;
    button.addEventListener('click', () => { onPick(value); render(); });
    container.appendChild(button);
  }
}

function render() {
  const best = RANKS[state.rank].min;
  const { habits, entries } = previewData(best, TODAY);
  const result = calculateProgress(habits, entries, TODAY);
  // "Die 300" folgt aus dem Bestwert; die übrigen Abzeichen schaltet man hier von Hand
  const badges = { ...state.badges, dreihundert: result.badges.dreihundert };
  const avatar = resolveAvatar(state.choice, result.battle.best, badges);

  document.getElementById('preview-large').innerHTML =
    buildAvatarSvg(avatar, { size: 180, showBadges: true, badges });
  document.getElementById('preview-small').innerHTML = buildAvatarSvg(avatar, { size: 48 });
  document.getElementById('preview-rank').textContent = result.progress.rank.name;
  const { next, remaining } = result.progress;
  document.getElementById('preview-numbers').textContent =
    `Bestwert ${result.battle.best} · Serie ${result.battle.current}`
    + (next ? ` · noch ${remaining} bis ${next.name}` : ' · höchster Rang');

  chips('preview-ranks', RANKS.map((rank, i) => [i, `${rank.min} ${rank.name}`]),
    (i) => i === state.rank, (i) => { state.rank = i; });
  chips('preview-figures', FIGURES.map((f) => [f, LABELS.figures[f]]),
    (f) => f === state.choice.figure, (f) => { state.choice.figure = f; });
  chips('preview-cloaks', CLOAKS.map((c) => [c, LABELS.cloaks[c]]),
    (c) => c === state.choice.cloak, (c) => { state.choice.cloak = c; });
  chips('preview-signs', SHIELD_SIGNS.map((s) => [s, LABELS.signs[s]]),
    (s) => s === state.choice.shieldSign, (s) => { state.choice.shieldSign = s; });
  chips('preview-badges', BADGES.filter((b) => b.id !== 'dreihundert').map((b) => [b.id, b.name]),
    (id) => state.badges[id], (id) => { state.badges[id] = !state.badges[id]; });
  chips('preview-helmets', HELMETS.map((h) => [h, LABELS.helmets[h]]),
    (h) => h === state.choice.helmet, (h) => { state.choice.helmet = h; });

  // Alle Ränge nebeneinander, mit der aktuellen Wahl
  const gallery = document.getElementById('preview-gallery');
  gallery.innerHTML = '';
  RANKS.forEach((rank, i) => {
    const figure = document.createElement('figure');
    figure.className = 'preview-gallery-item';
    const shown = resolveAvatar({ ...state.choice, outfit: rank.id }, rank.min,
      { dreihundert: rank.min >= DREIHUNDERT_BEST });
    figure.innerHTML = buildAvatarSvg(shown, { size: 88 });
    const caption = document.createElement('figcaption');
    caption.textContent = `${rank.name} · ${rank.min}`;
    figure.appendChild(caption);
    gallery.appendChild(figure);
  });
}

render();

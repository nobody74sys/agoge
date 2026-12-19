// profile.js
// Profil (Rang, Kampfserie, Bestwert, Skin-Auswahl) und Ansicht „Ränge“ (Etappe C5).
//
// Gerechnet wird mit calculateProgress (rank.js) aus den Haken; gespeichert wird nur
// die Avatar-Wahl (setAvatar in storage.js). Texte stehen in rank-texts.js.
// Nutzt aus app.js: data, render(), getToday(); aus calendar.js: todayView.

const profileView = document.getElementById('profile-view');
const ranksView = document.getElementById('ranks-view');

const SKIN_LABELS = {
  ...LOOK_LABELS, // Aussehen (avatar.js)
  cloak: { rot: 'Rot', purpur: 'Purpur', ocker: 'Ocker' },
  shieldSign: { lambda: 'Λ Lambda', keule: 'Keule', rosette: 'Rosette' },
  helmetOn: { true: 'Auf', false: 'Ab' },
  helmet: { standard: 'Standard', dreihundert: 'Sonderhelm' },
};

function currentProgress() {
  return calculateProgress(data.habits, data.entries, dateKey(getToday()));
}

// ---------- Öffnen und Schließen ----------

function openProfile() {
  todayView.hidden = true;
  ranksView.hidden = true;
  profileView.hidden = false;
  window.scrollTo(0, 0);
  renderProfile();
}

function closeProfile() {
  profileView.hidden = true;
  todayView.hidden = false;
  render(); // Avatar auf der Startseite mit der neuen Wahl
}

function openRanks() {
  profileView.hidden = true;
  ranksView.hidden = false;
  window.scrollTo(0, 0);
  renderRanks();
}

function closeRanks() {
  ranksView.hidden = true;
  profileView.hidden = false;
  window.scrollTo(0, 0);
  renderProfile();
}

// ---------- Profil ----------

function renderProfile() {
  const { battle, progress, badges } = currentProgress();
  const avatar = resolveAvatar(data.avatar, battle.best, badges);
  const rank = progress.rank;

  document.getElementById('profile-rank').textContent = rank.name;
  document.getElementById('profile-translation').textContent = RANK_INFO[rank.id].translation;
  document.getElementById('profile-avatar').innerHTML =
    buildAvatarSvg(avatar, { size: 140, showBadges: true, badges });
  document.getElementById('profile-current').textContent = battle.current;
  document.getElementById('profile-best').textContent = battle.best;

  // Rangleiste: ein Punkt je Rang, erreichte gefüllt, der eigene hervorgehoben
  const ladder = document.getElementById('profile-ladder');
  ladder.innerHTML = '';
  ranksWithStatus(battle.best).forEach((item) => {
    const step = document.createElement('li');
    step.className = 'ladder-step' + (item.unlocked ? ' reached' : '') + (item.id === rank.id ? ' current' : '');
    step.setAttribute('aria-label', `${item.name}, ${item.unlocked ? 'erreicht' : unlockHint(item)}`);
    ladder.appendChild(step);
  });

  document.getElementById('profile-bar-fill').style.width = `${Math.round(progressShare(progress, battle.current) * 100)}%`;
  const remaining = progress.remaining;
  document.getElementById('profile-next').textContent = progress.next
    ? `Noch ${remaining} Kampftag${remaining === 1 ? '' : 'e'} bis ${progress.next.name} (Serie von ${progress.next.min}).`
    : 'Höchster Rang erreicht.';

  document.getElementById('skin-helmet-hint').hidden = !avatarLayers(avatar).includes('helm');
  renderSkinOptions(skinOptions(data.avatar, battle.best, badges), avatar, battle.best, badges);
}

// Farbfleck auf dem Knopf, je Auswahl
const SWATCH_COLORS = {
  skin: (value) => SKINS[value][0],
  hairColor: (value) => HAIRS[value][0],
  garment: (value) => GARMENTS[value][0],
  cloak: (value) => CLOAK_COLORS[value],
};

// Knöpfe für die Skin-Auswahl. Bei Figur, Frisur und Bart zeigt jeder Knopf ein Porträt
// (ohne Helm, damit man die Auswahl sieht), bei Farben einen Farbfleck.
function renderSkinOptions(options, avatar, best, badges) {
  for (const [key, list] of Object.entries(options)) {
    const container = document.getElementById(`skin-${key}`);
    container.innerHTML = '';
    // Überschrift ausblenden, wenn es nichts zu wählen gibt (Bart bei der Frau)
    container.previousElementSibling.hidden = list.length === 0;
    for (const option of list) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'skin-option' + (option.active ? ' active' : '');
      button.disabled = !option.enabled;
      button.setAttribute('aria-pressed', String(option.active));
      button.dataset.key = key;
      button.dataset.value = option.value === null ? '' : String(option.value);

      if (['body', 'hair', 'beard'].includes(key)) {
        const preview = document.createElement('span');
        preview.className = 'skin-preview';
        preview.innerHTML = buildPortraitSvg({ ...avatar, rankIndex: 0, [key]: option.value }, { size: 48 });
        button.appendChild(preview);
      }
      if (SWATCH_COLORS[key]) {
        const swatch = document.createElement('span');
        swatch.className = 'skin-swatch';
        swatch.style.background = SWATCH_COLORS[key](option.value);
        button.appendChild(swatch);
      }
      const label = document.createElement('span');
      label.textContent = key === 'outfit'
        ? (option.value === null ? 'Automatisch' : RANKS.find((rank) => rank.id === option.value).name)
        : SKIN_LABELS[key][option.value];
      button.appendChild(label);
      if (option.lockedHint) {
        const hint = document.createElement('span');
        hint.className = 'skin-locked';
        hint.textContent = option.lockedHint;
        button.appendChild(hint);
      }
      container.appendChild(button);
    }
  }
}

// Antippen einer Auswahl: speichern, Profil neu zeichnen
profileView.addEventListener('click', (event) => {
  const button = event.target.closest('button.skin-option');
  if (!button || button.disabled) return;
  const { key, value } = button.dataset;
  let parsed = value;
  if (key === 'helmetOn') parsed = value === 'true';
  if (key === 'outfit' && value === '') parsed = null;
  setAvatar(data, { [key]: parsed });
  saveData(data);
  renderProfile();
});

// ---------- Ränge und Abzeichen ----------

// Ein aufklappbarer Eintrag (details/summary: eingebautes Auf- und Zuklappen)
function infoItem({ icon, title, subtitle, status, locked, body }) {
  const item = document.createElement('li');
  const details = document.createElement('details');
  details.className = 'info-item' + (locked ? ' locked' : '');
  const summary = document.createElement('summary');
  const iconBox = document.createElement('span');
  iconBox.className = 'info-icon';
  iconBox.innerHTML = icon;
  const text = document.createElement('span');
  text.className = 'info-text';
  const name = document.createElement('span');
  name.className = 'info-title';
  name.textContent = title;
  const sub = document.createElement('span');
  sub.className = 'info-sub';
  sub.textContent = subtitle;
  text.append(name, sub);
  const state = document.createElement('span');
  state.className = 'info-status';
  state.textContent = status;
  summary.append(iconBox, text, state);
  const content = document.createElement('div');
  content.className = 'info-body';
  for (const [className, value] of body) {
    if (!value) continue;
    const paragraph = document.createElement('p');
    paragraph.className = className;
    paragraph.textContent = value;
    content.appendChild(paragraph);
  }
  details.append(summary, content);
  item.appendChild(details);
  return item;
}

function renderRanks() {
  const { battle, progress, badges } = currentProgress();
  document.getElementById('ranks-intro').textContent = BATTLE_DAY_EXPLANATION;

  const ranksList = document.getElementById('ranks-list');
  ranksList.innerHTML = '';
  ranksWithStatus(battle.best).forEach((rank, i) => {
    const info = RANK_INFO[rank.id];
    const look = resolveAvatar({ ...data.avatar, outfit: rank.id }, rank.min, { dreihundert: false });
    let status = unlockHint(rank);
    if (rank.id === progress.rank.id) status = 'Dein Rang';
    else if (rank.unlocked) status = 'erreicht';
    ranksList.appendChild(infoItem({
      icon: buildAvatarSvg({ ...look, helmet: 'standard', helmetOn: true }, { size: 36 }),
      title: rank.name,
      subtitle: info.translation,
      status,
      locked: !rank.unlocked,
      body: [
        ['info-greek', `${info.greek} · ${info.translation} · ab ${rank.min} Kampftag${rank.min === 1 ? '' : 'en'}`],
        ['info-line', info.text],
        ['info-reward', `Neu: ${RANK_REWARDS[rank.id]}`],
        ['info-note', info.note ? `Hinweis: ${info.note}` : ''],
      ],
    }));
  });

  const badgesList = document.getElementById('badges-list');
  badgesList.innerHTML = '';
  for (const badge of BADGES) {
    const info = BADGE_INFO[badge.id];
    badgesList.appendChild(infoItem({
      icon: buildBadgeIcon(badge.id, { size: 28 }),
      title: badge.name,
      subtitle: info.requirement,
      status: badges[badge.id] ? 'erreicht' : 'noch offen',
      locked: !badges[badge.id],
      body: [
        ['info-line', `Dafür: ${info.requirement}`],
        ['info-line', `Name: ${info.origin}`],
      ],
    }));
  }
}

// ---------- Antippen ----------

document.getElementById('avatar-mini').addEventListener('click', openProfile);
document.getElementById('profile-close').addEventListener('click', closeProfile);
document.getElementById('open-ranks').addEventListener('click', openRanks);
document.getElementById('ranks-close').addEventListener('click', closeRanks);

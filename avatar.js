// avatar.js
// Zeichnet den Krieger als SVG (Etappe C3).
//
// SVG ist eine Bildbeschreibung aus einfachen Formen (Kreise, Rechtecke, Linien) als
// Text. Sie bleibt in jeder Größe scharf. Alle Formen hier sind selbst entworfen:
// flach und schlicht, angelehnt an Silhouetten der griechischen Vasenmalerei.
//
// Das Bild besteht aus Ebenen, von hinten nach vorne. Welche Ebenen erscheinen,
// hängt am Rang (rankIndex aus resolveAvatar in rank.js):
//   0 Pais          Grundfigur mit Chiton, barfuß
//   1 Paidiskos     + Übungsstab
//   2 Doryphoros    Speer statt Stab
//   3 Aspidophoros  + Rundschild mit Zeichen
//   4 Hoplit        + korinthischer Helm, Umhang
//   5 Enomotarch    + Helmbusch
//   6 Pentekonter   + Beinschienen
//   7 Lochagos      + verzierter Brustpanzer
//   8 Polemarch     + goldene Akzente, Feldherrnumhang statt Umhang
// Abzeichen erscheinen nur auf Wunsch (showBadges) als kleine Zeichen darunter.
//
// buildAvatarSvg ist eine reine Funktion: gleiche Eingabe → gleicher Text.
// Sie liest weder Speicher noch Uhr und lässt sich deshalb testen.

const AVATAR_COLORS = {
  line: '#2b2118',
  skin: '#d9a577',
  linen: '#ece2cc',
  belt: '#6b4423',
  wood: '#8b5a2b',
  bronze: '#b9893f',
  bronzeDark: '#8a6326',
  darkBronze: '#5a4a3a',
  gold: '#e2b33c',
  opening: '#241a12',
  sign: '#2b1a12',
  laurel: '#5f7f3a',
  iron: '#7d7f85',
};

const CLOAK_COLORS = { rot: '#a3262a', purpur: '#6b2a5e', ocker: '#c08a2e' };
const HAIR_COLORS = { 1: '#3b2a1d', 2: '#1f1a17', 3: '#7a4a24' };

// Rang-Index, ab dem eine Ebene erscheint
const LAYER_FROM = {
  stab: 1, speer: 2, schild: 3, helm: 4, umhang: 4, busch: 5,
  beinschienen: 6, panzer: 7, gold: 8, feldherrnumhang: 8,
};

// Welche Ebenen gezeichnet werden, von hinten nach vorne.
// avatar = Ergebnis von resolveAvatar; badges = { schild: true, … } (nur mit showBadges)
function avatarLayers(avatar, { showBadges = false, badges = {} } = {}) {
  const r = avatar.rankIndex;
  const layers = ['hintergrund'];
  if (r >= LAYER_FROM.feldherrnumhang) layers.push('feldherrnumhang');
  else if (r >= LAYER_FROM.umhang) layers.push('umhang');
  layers.push('koerper');
  if (r >= LAYER_FROM.beinschienen) layers.push('beinschienen');
  if (r >= LAYER_FROM.panzer) layers.push('panzer');
  layers.push('kopf');
  if (r >= LAYER_FROM.helm) layers.push('helm');
  if (r >= LAYER_FROM.busch) layers.push('busch');
  if (r >= LAYER_FROM.speer) layers.push('speer');
  else if (r >= LAYER_FROM.stab) layers.push('stab');
  if (r >= LAYER_FROM.schild) layers.push('schild');
  if (r >= LAYER_FROM.gold) layers.push('gold');
  if (showBadges && BADGES.some((badge) => badges[badge.id])) layers.push('abzeichen');
  return layers;
}

// ---------- Die einzelnen Ebenen ----------
// Jede Funktion gibt SVG-Text zurück. c = Farben, a = Avatar, gold = Polemarch-Akzente

function layerHintergrund() {
  // Farbe aus style.css (--avatar-bg), damit sie hell und dunkel passt
  return '<rect x="0" y="0" width="120" height="160" rx="24" fill="var(--avatar-bg, #efe6d6)" stroke="none"/>';
}

function layerUmhang(c, a) {
  return `<path d="M40 58 Q60 54 80 58 L94 140 Q60 146 26 140 Z" fill="${CLOAK_COLORS[a.cloak]}"/>`;
}

function layerFeldherrnumhang(c, a) {
  return `<path d="M38 56 Q60 52 82 56 L100 152 Q60 158 20 152 Z" fill="${CLOAK_COLORS[a.cloak]}"/>`
    + `<path d="M21 149 Q60 155 99 149" fill="none" stroke="${c.gold}" stroke-width="3"/>`;
}

function layerKoerper(c, a) {
  return [
    // Beine und Füße (barfuß)
    `<rect x="48" y="108" width="9" height="38" rx="3" fill="${c.skin}"/>`,
    `<rect x="63" y="108" width="9" height="38" rx="3" fill="${c.skin}"/>`,
    `<ellipse cx="51" cy="148" rx="7" ry="3.5" fill="${c.skin}"/>`,
    `<ellipse cx="69" cy="148" rx="7" ry="3.5" fill="${c.skin}"/>`,
    // Arme und Hände
    `<rect x="32" y="62" width="9" height="38" rx="4" fill="${c.skin}"/>`,
    `<rect x="79" y="62" width="9" height="38" rx="4" fill="${c.skin}"/>`,
    `<circle cx="36.5" cy="102" r="5" fill="${c.skin}"/>`,
    `<circle cx="83.5" cy="102" r="5" fill="${c.skin}"/>`,
    // Hals
    `<rect x="55" y="48" width="10" height="12" fill="${c.skin}"/>`,
    // Chiton mit kurzen Ärmeln, Saum in der gewählten Farbe, Gürtel
    `<rect x="31" y="58" width="12" height="14" rx="4" fill="${c.linen}"/>`,
    `<rect x="77" y="58" width="12" height="14" rx="4" fill="${c.linen}"/>`,
    `<path d="M42 58 L78 58 L86 112 L34 112 Z" fill="${c.linen}"/>`,
    `<path d="M35.2 104 L84.8 104 L86 112 L34 112 Z" fill="${CLOAK_COLORS[a.cloak]}"/>`,
    `<path d="M38.5 84 L81.5 84 L82 88 L38 88 Z" fill="${c.belt}"/>`,
    // Kopf mit Augen
    `<circle cx="60" cy="38" r="13" fill="${c.skin}"/>`,
    `<circle cx="55" cy="38" r="1.3" fill="${c.line}" stroke="none"/>`,
    `<circle cx="65" cy="38" r="1.3" fill="${c.line}" stroke="none"/>`,
  ].join('');
}

function layerBeinschienen(c) {
  return `<path d="M47 118 Q52.5 116 58 118 L58 142 Q52.5 144 47 142 Z" fill="${c.bronze}"/>`
    + `<path d="M62 118 Q67.5 116 73 118 L73 142 Q67.5 144 62 142 Z" fill="${c.bronze}"/>`;
}

function layerPanzer(c) {
  return `<path d="M41 60 L79 60 L80 92 Q60 97 40 92 Z" fill="${c.bronze}"/>`
    + `<circle cx="52" cy="70" r="4" fill="none" stroke="${c.bronzeDark}" stroke-width="1.5"/>`
    + `<circle cx="68" cy="70" r="4" fill="none" stroke="${c.bronzeDark}" stroke-width="1.5"/>`
    + `<path d="M60 77 L60 90" fill="none" stroke="${c.bronzeDark}" stroke-width="1.5"/>`
    + `<path d="M43 87 Q60 92 77 87" fill="none" stroke="${c.bronzeDark}" stroke-width="1.5"/>`;
}

// Haare und Bart: das Einzige, worin sich die drei Grundfiguren unterscheiden
function layerKopf(c, a) {
  const hair = HAIR_COLORS[a.figure];
  if (a.figure === 2) {
    // lange Haare bis auf die Schultern, Vollbart
    return `<path d="M46 38 Q45 21 60 21 Q75 21 74 38 L76 56 L70 56 L71 36 Q66 28 60 28 Q54 28 49 36 L50 56 L44 56 Z" fill="${hair}"/>`
      + `<path d="M48 40 Q49 58 60 60 Q71 58 72 40 Q67 49 60 49 Q53 49 48 40 Z" fill="${hair}"/>`;
  }
  if (a.figure === 3) {
    // Locken, kein Bart
    return [[49, 29], [54, 25], [60, 23], [66, 25], [71, 29]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${hair}"/>`).join('')
      + `<path d="M57 45 Q60 47 63 45" fill="none"/>`;
  }
  // Figur 1: kurze Haare, kurzer Bart
  return `<path d="M47 37 Q47 22 60 22 Q73 22 73 37 Q70 29 60 29 Q50 29 47 37 Z" fill="${hair}"/>`
    + `<path d="M50 42 Q52 53 60 54 Q68 53 70 42 Q66 47 60 47 Q54 47 50 42 Z" fill="${hair}"/>`;
}

// Korinthischer Helm: geschlossen, mit Wangenklappen und T-förmiger Öffnung.
// Sonderhelm ("Die 300"): dunkle Bronze mit goldenem Stirnband.
function layerHelm(c, a, gold) {
  const special = a.helmet === 'dreihundert';
  const fill = special ? c.darkBronze : c.bronze;
  let svg = `<path d="M45 40 Q45 20 60 20 Q75 20 75 40 L75 52 Q72 56 66 56 L64 42 L56 42 L54 56 Q48 56 45 52 Z" fill="${fill}"/>`
    + `<path d="M50 36 L70 36 L70 40 L63 40 L63 56 L57 56 L57 40 L50 40 Z" fill="${c.opening}"/>`
    + `<rect x="59" y="35" width="2" height="12" fill="${fill}" stroke="none"/>`;
  const band = special || gold;
  svg += `<path d="M46 33 Q60 28 74 33" fill="none" stroke="${band ? c.gold : c.bronzeDark}" stroke-width="${band ? 2.5 : 1.5}"/>`;
  return svg;
}

// Helmbusch: von vorne als hoher, schmaler Kamm. Beim Sonderhelm quer und breit.
function layerBusch(c, a, gold) {
  const holder = gold || a.helmet === 'dreihundert' ? c.gold : c.bronzeDark;
  const color = CLOAK_COLORS[a.cloak];
  if (a.helmet === 'dreihundert') {
    return `<ellipse cx="60" cy="15" rx="24" ry="6" fill="${color}"/>`
      + `<rect x="55" y="17" width="10" height="4" fill="${holder}"/>`;
  }
  return `<path d="M53 23 Q52 4 60 2 Q68 4 67 23 Z" fill="${color}"/>`
    + `<rect x="57" y="19" width="6" height="4" fill="${holder}"/>`;
}

function layerStab(c) {
  return `<rect x="82" y="40" width="4" height="112" rx="2" fill="${c.wood}"/>`
    + `<circle cx="83.5" cy="102" r="5" fill="${c.skin}"/>`;
}

function layerSpeer(c, a, gold) {
  const tip = gold ? c.gold : c.bronze;
  return `<rect x="82" y="14" width="3.5" height="138" fill="${c.wood}"/>`
    + `<path d="M83.75 1 L87.75 15 L83.75 20 L79.75 15 Z" fill="${tip}"/>`
    + `<rect x="82" y="150" width="3.5" height="8" fill="${c.bronze}"/>`
    + `<circle cx="83.5" cy="102" r="5" fill="${c.skin}"/>`;
}

// Schildzeichen in der Mitte des Schilds (Mittelpunkt 40/92)
function shieldSign(c, sign) {
  if (sign === 'keule') {
    // Keule des Herakles: dünner Griff, dicker knotiger Kopf (leicht schräg)
    return `<g transform="rotate(-20 40 92)" fill="${c.sign}" stroke="none">`
      + '<path d="M38.6 106 L37.4 88 L42.6 88 L41.4 106 Z"/>'
      + '<ellipse cx="40" cy="83" rx="5.5" ry="8"/>'
      + '<circle cx="34.8" cy="81" r="2"/><circle cx="45.2" cy="81" r="2"/>'
      + '<circle cx="35.6" cy="87" r="1.8"/><circle cx="44.4" cy="87" r="1.8"/>'
      + '<circle cx="40" cy="75.5" r="2"/></g>';
  }
  if (sign === 'rosette') {
    let petals = '';
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      const x = (40 + 8 * Math.cos(angle)).toFixed(1);
      const y = (92 + 8 * Math.sin(angle)).toFixed(1);
      petals += `<circle cx="${x}" cy="${y}" r="3" fill="${c.sign}" stroke="none"/>`;
    }
    return petals + `<circle cx="40" cy="92" r="3.5" fill="${c.sign}" stroke="none"/>`;
  }
  // Λ (Lambda)
  return `<path d="M31 104 L40 80 L49 104" fill="none" stroke="${c.sign}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function layerSchild(c, a, gold) {
  return `<circle cx="40" cy="92" r="23" fill="${c.bronze}" stroke-width="2"/>`
    + `<circle cx="40" cy="92" r="19" fill="none" stroke="${gold ? c.gold : c.bronzeDark}" stroke-width="${gold ? 3 : 1.5}"/>`
    + shieldSign(c, a.shieldSign);
}

// Goldene Akzente beim Polemarch: Gewandspangen an den Schultern
function layerGold(c) {
  return `<circle cx="44" cy="60" r="3.5" fill="${c.gold}"/>`
    + `<circle cx="76" cy="60" r="3.5" fill="${c.gold}"/>`;
}

// Abzeichen: kleine Zeichen in einer Reihe unter der Figur (y = 170)
function layerAbzeichen(c, badges) {
  const icons = {
    schild: (x) => `<circle cx="${x}" cy="170" r="7" fill="${c.bronze}"/>`
      + `<path d="M${x - 3.5} 174.5 L${x} 165.5 L${x + 3.5} 174.5" fill="none" stroke="${c.sign}" stroke-width="1.8" stroke-linecap="round"/>`,
    kranz: (x) => `<path d="M${x - 6} 166 Q${x - 7} 175 ${x} 176 Q${x + 7} 175 ${x + 6} 166" fill="none" stroke="${c.laurel}" stroke-width="3" stroke-linecap="round"/>`,
    eisen: (x) => `<rect x="${x - 8}" y="166" width="16" height="8" rx="2" fill="${c.iron}"/>`,
    gymnasion: (x) => `<circle cx="${x}" cy="170" r="7" fill="${c.bronze}"/>`
      + `<circle cx="${x}" cy="170" r="3" fill="none" stroke="${c.bronzeDark}" stroke-width="1.5"/>`,
    dreihundert: (x) => `<text x="${x}" y="174" text-anchor="middle" font-size="10" font-weight="700" font-family="Georgia, serif" fill="${c.gold}" stroke="none">300</text>`,
  };
  const earned = BADGES.filter((badge) => badges[badge.id]);
  const start = 60 - ((earned.length - 1) * 20) / 2;
  return earned.map((badge, i) => icons[badge.id](start + i * 20)).join('');
}

const LAYER_DRAW = {
  hintergrund: layerHintergrund,
  umhang: layerUmhang,
  feldherrnumhang: layerFeldherrnumhang,
  koerper: layerKoerper,
  beinschienen: layerBeinschienen,
  panzer: layerPanzer,
  kopf: layerKopf,
  helm: layerHelm,
  busch: layerBusch,
  stab: layerStab,
  speer: layerSpeer,
  schild: layerSchild,
  gold: layerGold,
};

// Das ganze Bild als SVG-Text.
//   avatar:  Ergebnis von resolveAvatar (rank.js)
//   size:    Breite in Punkten (Höhe ergibt sich)
//   showBadges, badges: Abzeichen-Reihe unter der Figur (nur im Profil)
function buildAvatarSvg(avatar, { size = 120, showBadges = false, badges = {} } = {}) {
  const layers = avatarLayers(avatar, { showBadges, badges });
  const gold = avatar.rankIndex >= LAYER_FROM.gold;
  const height = layers.includes('abzeichen') ? 182 : 160;
  const rankName = RANKS[avatar.rankIndex].name;
  const body = layers.map((layer) => {
    const inner = layer === 'abzeichen'
      ? layerAbzeichen(AVATAR_COLORS, badges)
      : LAYER_DRAW[layer](AVATAR_COLORS, avatar, gold);
    return `<g data-layer="${layer}">${inner}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 ${height}" `
    + `width="${size}" height="${Math.round((size * height) / 120)}" role="img" aria-label="Avatar: ${rankName}">`
    + `<g stroke="${AVATAR_COLORS.line}" stroke-width="1.2" stroke-linejoin="round">${body}</g></svg>`;
}

// Helm-Icon für das Vollbild „Kampftag erfüllt“: korinthischer Helm mit Busch in der
// Umhangfarbe (Sonderhelm, wenn er gewählt und freigeschaltet ist). Ausschnitt um den Kopf.
function buildHelmetIcon(avatar, { size = 96 } = {}) {
  const c = AVATAR_COLORS;
  const inner = layerBusch(c, avatar, false) + layerHelm(c, avatar, false);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="34 -2 52 62" width="${size}" `
    + `height="${Math.round((size * 62) / 52)}" aria-hidden="true">`
    + `<g stroke="${c.line}" stroke-width="1.2" stroke-linejoin="round">${inner}</g></svg>`;
}

// Einzelnes Abzeichen als kleines Icon (für die Ansicht „Ränge“)
function buildBadgeIcon(badgeId, { size = 28 } = {}) {
  const inner = layerAbzeichen(AVATAR_COLORS, { [badgeId]: true });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="49 159 22 22" width="${size}" height="${size}" aria-hidden="true">`
    + `<g stroke="${AVATAR_COLORS.line}" stroke-width="1.2" stroke-linejoin="round">${inner}</g></svg>`;
}

// avatar.js
// Zeichnet den Avatar als SVG (Etappe C3, neu gezeichnet in Etappe F).
//
// SVG ist eine Bildbeschreibung aus Formen (Flächen, Kreise, Linien) als Text.
// Sie bleibt in jeder Größe scharf. Alle Formen hier sind selbst entworfen.
//
//   buildAvatarSvg    ganze Figur (Profil, Ansicht "Ränge")
//   buildPortraitSvg  Kopf und Schultern (klein auf der Startseite)
//   buildHelmetIcon   nur der Helm (Vollbild "Kampftag erfüllt")
//   buildBadgeIcon    einzelnes Abzeichen
//
// Figur und Porträt benutzen denselben gezeichneten Kopf (drawHead), deshalb passen sie
// immer zusammen. Alles reine Funktionen: gleiche Eingabe → gleicher SVG-Text. Sie lesen
// weder Speicher noch Uhr und lassen sich deshalb testen.
//
// look = Ergebnis von resolveAvatar (rank.js). Die Ausrüstung hängt am Rang (rankIndex):
//   0 Pais          Chiton, barfuß
//   1 Paidiskos     + Übungsstab
//   2 Doryphoros    Speer statt Stab
//   3 Aspidophoros  + Rundschild mit Zeichen
//   4 Hoplit        + korinthischer Helm (abnehmbar: helmetOn), Umhang
//   5 Enomotarch    + Helmbusch
//   6 Pentekonter   + Beinschienen
//   7 Lochagos      + verzierter Brustpanzer
//   8 Polemarch     + goldene Akzente, Feldherrnumhang statt Umhang
// Licht kommt immer von links; die Schattenflächen liegen deshalb rechts.

const AVATAR_COLORS = {
  line: '#2b2118',
  bronze: '#b9893f',
  bronzeDark: '#8a6326',
  darkBronze: '#6d5b49',
  gold: '#f0c04a',
  sign: '#2b1a12',
  laurel: '#5f7f3a',
  iron: '#7d7f85',
};

const CLOAK_COLORS = { rot: '#a3262a', purpur: '#6b2a5e', ocker: '#c08a2e' };

// Rang-Index, ab dem eine Ebene erscheint
const LAYER_FROM = {
  stab: 1, speer: 2, schild: 3, helm: 4, umhang: 4, busch: 5,
  beinschienen: 6, panzer: 7, gold: 8, feldherrnumhang: 8,
};

// ---------- Farben und Bezeichnungen ----------
// [Fläche, Schatten, Lippen]
const SKINS = {
  hell: ['#f0c9a6', '#cd9a75', '#b5655a'],
  warm: ['#dba579', '#b87a50', '#a45a48'],
  oliv: ['#c98d62', '#a0643f', '#994a3f'],
  braun: ['#9a6541', '#714529', '#7c3b32'],
  dunkel: ['#704731', '#4d2e1e', '#8a4a42'],
};

// [Fläche, helle Strähnen, Augenbrauen]
const HAIRS = {
  schwarz: ['#1e1a19', '#514744', '#1e1a19'],
  dunkelbraun: ['#3a2618', '#6d4a2f', '#3a2618'],
  braun: ['#6b4426', '#976a41', '#573519'],
  blond: ['#c99c50', '#ecd08d', '#8f6b33'],
  rot: ['#9c4522', '#cc7544', '#7a3317'],
  grau: ['#a9a59e', '#d8d4cc', '#77736c'],
};

// [Fläche, Schatten, Falten]
const GARMENTS = {
  leinen: ['#e8dab8', '#c5b28a', '#a8946a'],
  weiss: ['#f8f5ee', '#d3cec2', '#b3ad9e'],
  blau: ['#6389a8', '#466880', '#38546b'],
  oliv: ['#8f9463', '#6b6f46', '#555938'],
};

const CLOAK_SHADES = { rot: '#741a20', purpur: '#4a1c41', ocker: '#8e6420' };

// Bezeichnungen für Profil und Vorschau (Reihenfolge = Reihenfolge der Knöpfe)
const LOOK_LABELS = {
  body: { mann: 'Mann', frau: 'Frau' },
  skin: { hell: 'Hell', warm: 'Warm', oliv: 'Oliv', braun: 'Braun', dunkel: 'Dunkel' },
  hair: { kurz: 'Kurz', locken: 'Locken', lang: 'Lang', zopf: 'Zopf', hochgesteckt: 'Hochgesteckt', glatze: 'Glatze' },
  hairColor: { schwarz: 'Schwarz', dunkelbraun: 'Dunkelbraun', braun: 'Braun', blond: 'Blond', rot: 'Rot', grau: 'Grau' },
  beard: { keiner: 'Keiner', stoppeln: 'Stoppeln', kurz: 'Kurz', voll: 'Voll' },
  garment: { leinen: 'Leinen', weiss: 'Weiß', blau: 'Blau', oliv: 'Oliv' },
};

const METAL = { base: '#c4933f', shade: '#855b24', light: '#f2d48c', line: '#5b3b15' };
const DARK_METAL = { base: AVATAR_COLORS.darkBronze, shade: '#3d3127', light: '#e2b33c', line: '#2a2019' };
const GOLD_TRIM = AVATAR_COLORS.gold;
const WOOD = '#7b4f28';

// ---------- Kleine Helfer ----------
const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
const stroke = (d, color, width, opacity = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" `
  + `stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
// Form und ihr Spiegelbild an der senkrechten Linie x = cx
const both = (svg, cx) => `${svg}<g transform="translate(${2 * cx} 0) scale(-1 1)">${svg}</g>`;

// Alles, was sich aus dem look ergibt, an einer Stelle
function lookParts(look) {
  const r = look.rankIndex;
  const metal = look.helmet === 'dreihundert' ? DARK_METAL : METAL;
  return {
    female: look.body === 'frau',
    beard: look.body === 'frau' ? 'keiner' : look.beard, // die Wahl bleibt gespeichert, nur unsichtbar
    skin: SKINS[look.skin], hair: HAIRS[look.hairColor], garment: GARMENTS[look.garment],
    cloak: CLOAK_COLORS[look.cloak], cloakShade: CLOAK_SHADES[look.cloak],
    metal, gold: r >= LAYER_FROM.gold,
    helm: r >= LAYER_FROM.helm && look.helmetOn,
    busch: r >= LAYER_FROM.busch && look.helmetOn,
  };
}

// Ebenen von hinten nach vorne (Figur und Porträt; im Porträt fehlen die Beinschienen)
function avatarLayers(look, { portrait = false, showBadges = false, badges = {} } = {}) {
  const r = look.rankIndex;
  const { helm, busch } = lookParts(look);
  const layers = ['hintergrund'];
  if (r >= LAYER_FROM.feldherrnumhang) layers.push('feldherrnumhang');
  else if (r >= LAYER_FROM.umhang) layers.push('umhang');
  layers.push('koerper');
  if (r >= LAYER_FROM.beinschienen && !portrait) layers.push('beinschienen');
  if (r >= LAYER_FROM.panzer) layers.push('panzer');
  if (r >= LAYER_FROM.gold) layers.push('gold');
  layers.push('kopf');
  if (busch) layers.push('busch');
  if (helm) layers.push('helm');
  if (r >= LAYER_FROM.speer) layers.push('speer');
  else if (r >= LAYER_FROM.stab) layers.push('stab');
  if (r >= LAYER_FROM.schild) layers.push('schild');
  if (showBadges && BADGES.some((badge) => badges[badge.id])) layers.push('abzeichen');
  return layers;
}

// ---------- Kopf (Mitte bei 0/0, etwa 100 breit) ----------
// Haare hinter Hals und Schultern
function drawHairBack(look, p) {
  if (look.hair === 'lang') {
    return shape('M-50 -30 C-70 10 -68 70 -56 104 C-40 112 40 112 56 104 C68 70 70 10 50 -30Z', p.hair[0])
      + stroke('M-57 20 C-58 50 -55 76 -48 100 M57 20 C58 50 55 76 48 100', p.hair[1], 2.4, 0.7);
  }
  if (look.hair === 'zopf') return shape('M-50 -30 C-64 10 -62 46 -38 62 C-20 74 24 78 44 72 C62 54 64 10 50 -30Z', p.hair[0]);
  if (look.hair === 'hochgesteckt' && !p.helm) {
    return dot(0, -98, 25, p.hair[0]) + stroke('M-17 -98 C-12 -114 12 -114 17 -98 M-11 -90 C-6 -104 8 -104 12 -92', p.hair[1], 2.4, 0.75);
  }
  return '';
}

// Haare vor Stirn und Schläfen (nicht unter dem Helm)
function drawHairFront(look, p) {
  const [base, light] = p.hair;
  const band = stroke('M-55 -40 C-34 -76 34 -76 55 -40', p.cloak, 7) + stroke('M-55 -44.5 C-34 -80.5 34 -80.5 55 -44.5', GOLD_TRIM, 1.8);
  const strands = stroke('M-2 -66 C-26 -60 -46 -42 -50 -8 M-4 -77 C-32 -72 -52 -50 -56 -18 M2 -66 C26 -60 46 -42 50 -8 M4 -77 C32 -72 52 -50 56 -18', light, 2.2, 0.75);
  switch (look.hair) {
    case 'lang':
    case 'zopf':
      return shape('M0 -62 C-18 -56 -38 -42 -43 -10 C-45 2 -47 12 -54 20 C-66 -22 -60 -90 0 -90 C60 -90 66 -22 54 20 C47 12 45 2 43 -10 C38 -42 18 -56 0 -62Z', base)
        + strands + (look.hair === 'zopf' ? band : '');
    case 'hochgesteckt':
      return shape('M0 -60 C-18 -55 -37 -42 -42 -18 C-44 -12 -47 -8 -51 -6 C-62 -40 -54 -90 0 -90 C54 -90 62 -40 51 -6 C47 -8 44 -12 42 -18 C37 -42 18 -55 0 -60Z', base)
        + strands + band;
    case 'locken': {
      const curls = [[-49, -14, 10], [-52, -32, 12], [-46, -52, 14], [-33, -68, 15], [-14, -78, 16], [8, -79, 16],
        [28, -70, 15], [43, -55, 14], [52, -34, 12], [49, -15, 10], [-30, -46, 12], [-12, -54, 13], [8, -54, 13], [28, -47, 12], [-3, -66, 14]];
      return curls.map(([x, y, r]) => dot(x, y, r, base)).join('')
        + curls.map(([x, y, r]) => stroke(`M${x - r * 0.5} ${y + r * 0.1} A${r * 0.5} ${r * 0.5} 0 1 1 ${x + r * 0.3} ${y + r * 0.4}`, light, 2, 0.65)).join('');
    }
    case 'glatze':
      return stroke('M-30 -50 C-24 -60 -14 -65 -4 -66', '#ffffff', 5, 0.3);
    default: // kurz
      return shape('M-50 -8 C-60 -50 -42 -88 0 -90 C44 -90 60 -52 50 -8 C47 -20 45 -32 38 -42 C24 -34 12 -46 0 -40 C-10 -48 -24 -36 -34 -44 C-43 -34 -47 -20 -50 -8Z', base)
        + stroke('M-42 -48 C-38 -68 -22 -80 -6 -80 M-22 -48 C-20 -62 -8 -72 8 -72 M4 -48 C6 -62 18 -70 30 -66 M26 -48 C30 -56 38 -58 44 -50', light, 2.6, 0.75);
  }
}

// Geflochtener Zopf über der Schulter (vor dem Gewand)
function drawBraid(look, p) {
  if (look.hair !== 'zopf') return '';
  let svg = '';
  for (let i = 0; i < 8; i += 1) {
    const k = 1 - i * 0.05;
    const y = 48 + i * 13;
    svg += `<ellipse cx="${i % 2 ? 51 : 45}" cy="${y}" rx="${(14 * k).toFixed(1)}" ry="${(12 * k).toFixed(1)}" fill="${p.hair[0]}" `
      + `stroke="${p.hair[1]}" stroke-width="1.8" transform="rotate(${i % 2 ? 25 : -25} 48 ${y})"/>`;
  }
  return svg + shape('M42 154 L54 154 L48 172Z', p.hair[0]) + shape('M40 147 L56 147 L55 156 L41 156Z', p.cloak);
}

function drawBeard(p) {
  const [base, light] = p.hair;
  const short = 'M-49 -4 C-49 24 -44 46 -28 63 C-15 76 15 76 28 63 C44 46 49 24 49 -4 C44 14 38 25 25 26 C14 25 8 28 0 28 C-8 28 -14 25 -25 26 C-38 25 -44 14 -49 -4Z';
  if (p.beard === 'stoppeln') return shape(short, base, 'opacity=".32"');
  if (p.beard === 'kurz') {
    return shape(short, base)
      + stroke('M-38 34 C-32 50 -24 58 -14 64 M-24 36 C-21 48 -14 58 -7 66 M24 36 C21 48 14 58 7 66 M38 34 C32 50 24 58 14 64 M0 50 L0 68', light, 2, 0.7);
  }
  if (p.beard === 'voll') {
    return shape('M-50 -6 C-54 26 -50 56 -38 78 C-26 98 -12 108 0 112 C12 108 26 98 38 78 C50 56 54 26 50 -6 C44 14 38 24 25 25 C14 23 8 27 0 27 C-8 27 -14 23 -25 25 C-38 24 -44 14 -50 -6Z', base)
      + stroke('M-42 34 C-38 58 -28 78 -14 92 M-28 36 C-26 58 -18 80 -6 98 M-14 52 C-12 70 -6 86 0 102 M14 52 C12 70 6 86 0 102 M28 36 C26 58 18 80 6 98 M42 34 C38 58 28 78 14 92', light, 2.2, 0.7);
  }
  return '';
}

function drawHead(look, p) {
  const [skin, shade, lips] = p.skin;
  const jaw = p.female
    ? 'M-45 -20 C-46 8 -38 32 -20 53 C-12 61 -5 65 0 65 C5 65 12 61 20 53 C38 32 46 8 45 -20 C45 -56 26 -72 0 -72 C-26 -72 -45 -56 -45 -20Z'
    : 'M-47 -20 C-48 12 -44 36 -27 55 C-16 66 -7 69 0 69 C7 69 16 66 27 55 C44 36 48 12 47 -20 C46 -56 26 -72 0 -72 C-26 -72 -46 -56 -47 -20Z';
  let svg = '';
  // Lange Haare und Zopf verdecken die Ohren
  if (!p.helm && !['lang', 'zopf'].includes(look.hair)) svg += `<ellipse cx="-47" cy="2" rx="7" ry="13" fill="${skin}"/><ellipse cx="47" cy="2" rx="7" ry="13" fill="${shade}"/>`;
  svg += shape(jaw, skin)
    + shape(p.female
      ? 'M16 -69 C34 -62 45 -46 45 -20 C46 8 38 32 20 53 C13 60 6 64 1 65 C20 48 31 28 31 0 C31 -30 26 -54 16 -69Z'
      : 'M16 -70 C36 -62 46 -46 46 -20 C47 10 43 36 26 55 C16 64 8 67 1 68 C20 50 32 28 32 0 C32 -30 26 -54 16 -70Z', shade, 'opacity=".6"')
    + drawBeard(p);
  const lash = p.female ? 3.4 : 2.6;
  const eye = shape('M-32 -3 C-27 -11 -14 -11 -9 -1 C-15 4 -26 5 -32 -3Z', '#fbf7ef')
    + dot(-20, -3.5, 5.4, '#4a3220') + dot(-20, -3.5, 2.4, '#140d08') + dot(-18.2, -5.6, 1.4, '#ffffff')
    + stroke('M-33 -3 C-27 -12 -14 -12 -8 -1', '#20130b', lash)
    + (p.female ? stroke('M-32 -4 L-37 -8', '#20130b', 2.6) : '')
    + stroke(p.female ? 'M-34 -17 C-27 -24 -16 -23 -9 -19' : 'M-35 -16 C-28 -23 -16 -22 -8 -16', p.hair[2], p.female ? 3.4 : 5.4);
  svg += both(eye, 0)
    + shape('M2 -10 C5 4 10 14 10 19 C8 25 2 25 0 25Z', shade, 'opacity=".8"')
    + stroke('M-8 20 C-5 25 5 25 9 20', '#2f190e', 2, 0.6);
  svg += p.female
    ? shape('M-14 39 C-7 34 -3 35 0 37 C3 35 7 34 14 39 C8 48 -8 48 -14 39Z', lips) + stroke('M-14 39 C-6 41 6 41 14 39', '#4a1a18', 1.8, 0.8)
    : shape('M-13 39 C-6 36 6 36 13 39 C7 46 -7 46 -13 39Z', lips) + stroke('M-13 39 C-6 41 6 41 13 39', '#351610', 2, 0.85);
  return svg + (p.helm ? '' : drawHairFront(look, p));
}

// Korinthischer Helm mit Augenöffnungen, Nasenschutz und Wangenklappen
const HELMET_SHELL = 'M0 -98 C-40 -98 -64 -60 -60 10 L-56 60 C-52 82 -34 94 -12 92 C-9 68 -9 48 -14 32 C-22 20 -41 16 -46 -3 C-36 -19 -18 -18 -9 -9 L-7 24 C-4 31 4 31 7 24 L9 -9 C18 -18 36 -19 46 -3 C41 16 22 20 14 32 C9 48 9 68 12 92 C34 94 52 82 56 60 L60 10 C64 -60 40 -98 0 -98Z';

function drawHelmet(look, p) {
  const m = p.metal;
  const brow = p.gold ? GOLD_TRIM : m.light;
  return shape('M-46 -20 L46 -20 L46 30 L14 90 L-14 90 L-46 30Z', '#1c0f08', 'opacity=".35"') // Schatten auf dem Gesicht
    + shape(HELMET_SHELL, m.base)
    + shape('M18 -95 C48 -84 63 -48 60 10 L56 60 C52 80 38 91 20 92 C40 70 44 40 44 10 C50 -30 40 -70 18 -95Z', m.shade, 'opacity=".55"')
    + stroke(HELMET_SHELL, m.line, 2.4)
    + stroke('M-57 -30 C-34 -50 -12 -36 0 -24 C12 -36 34 -50 57 -30', brow, p.gold || look.helmet === 'dreihundert' ? 5.5 : 3.4)
    + stroke('M-44 -62 C-36 -80 -24 -88 -12 -90', '#fff2c9', 5, look.helmet === 'dreihundert' ? 0.35 : 0.75)
    + [[-48, 36], [-46, 56], [-36, 74], [48, 36], [46, 56], [36, 74]].map(([x, y]) => dot(x, y, 2.4, brow)).join('');
}

// Helmbusch: schmal und hoch; beim Sonderhelm quer und breit
function drawCrest(look, p) {
  const holder = p.gold || look.helmet === 'dreihundert' ? GOLD_TRIM : METAL.shade;
  if (look.helmet === 'dreihundert') {
    let hairs = '';
    for (let i = -5; i <= 5; i += 1) hairs += `M${i * 10} ${-88 + Math.abs(i) * 4} L${i * 16} ${-134 + i * i * 2.2} `;
    return shape('M-88 -58 C-92 -158 92 -158 88 -58 C62 -92 -62 -92 -88 -58Z', p.cloak)
      + shape('M20 -132 C62 -128 92 -104 88 -58 C76 -74 52 -82 26 -84Z', p.cloakShade, 'opacity=".8"')
      + stroke(hairs.trim(), p.cloakShade, 2, 0.8)
      + stroke('M-66 -72 C-36 -96 36 -96 66 -72', holder, 6);
  }
  return shape('M-13 -88 C-25 -128 -17 -166 0 -170 C17 -166 25 -128 13 -88Z', p.cloak)
    + shape('M2 -169 C17 -166 25 -128 13 -88 L3 -88Z', p.cloakShade)
    + stroke('M-11 -110 C-12 -135 -8 -152 -4 -160 M-3 -102 L-2 -164', '#ffffff', 1.6, 0.35)
    + stroke('M7 -104 L6 -158', p.cloak, 1.6, 0.8)
    + shape('M-14 -102 L14 -102 L16 -90 L-16 -90Z', holder);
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

// Schild: Bronzerand, Feld in der Umhangfarbe, Zeichen in Gold (auf Ocker dunkel)
function drawShield(look, p, x, y, r) {
  const f = r * 0.83;
  const sign = look.cloak === 'ocker' ? '#2b1a12' : '#f0cf85';
  return dot(x + r * 0.07, y + r * 0.1, r, '#000000', 'opacity=".22"')
    + dot(x, y, r, METAL.base)
    + shape(`M${x} ${y - r} A${r} ${r} 0 0 1 ${x} ${y + r} A${r * 1.25} ${r * 1.25} 0 0 0 ${x} ${y - r}Z`, METAL.shade, 'opacity=".5"')
    + dot(x, y, f, p.cloak)
    + shape(`M${x} ${y - f} A${f} ${f} 0 0 1 ${x} ${y + f} A${f * 1.45} ${f * 1.45} 0 0 0 ${x} ${y - f}Z`, p.cloakShade, 'opacity=".7"')
    + `<circle cx="${x}" cy="${y}" r="${r * 0.915}" fill="none" stroke="${p.gold ? GOLD_TRIM : METAL.light}" stroke-width="${r * (p.gold ? 0.1 : 0.035)}"/>`
    // shieldSign zeichnet um den Mittelpunkt 40/92
    + `<g transform="translate(${x} ${y}) scale(${(r / 23).toFixed(3)}) translate(-40 -92)">${shieldSign({ sign }, look.shieldSign)}</g>`;
}

function drawSpearTip(x, y, k, p) {
  const at = (dx, dy) => `${x + dx * k} ${y + dy * k}`;
  return shape(`M${at(0, 0)} C${at(6, 12)} ${at(7, 22)} ${at(0.5, 36)} C${at(-6, 22)} ${at(-5, 12)} ${at(0, 0)}Z`, p.gold ? GOLD_TRIM : METAL.base,
    `stroke="${METAL.line}" stroke-width="${k}"`)
    + stroke(`M${at(0, 5)} L${at(0.4, 31)}`, METAL.line, k, 0.6);
}

// ---------- Ganze Figur (240 × 320) ----------
const FIGURE_HEAD = 'translate(120 56) scale(.34)';

function figureBody(look, p) {
  const [skin, shade] = p.skin;
  const [cloth, clothShade, fold] = p.garment;
  const f = p.female;
  const w = f ? 5 : 0;           // schmalere Schultern
  const hem = f ? 226 : 204;     // längeres Gewand
  const left = 90 + w;
  const right = 150 - w;
  const x = (v) => v + w;
  let svg = `<ellipse cx="120" cy="300" rx="58" ry="8" fill="#000000" opacity=".16"/>`;

  // Beine, barfuß
  svg += both(shape('M96 188 C95 214 99 230 102 243 C98 256 102 274 106 287 C100 292 91 295 90 299 C92 302 112 302 117 300 C119 296 118 290 117 286 C119 270 121 258 117 244 C120 228 120 210 119 188Z', skin)
    + shape('M110 190 C112 214 109 230 110 244 C113 258 111 274 112 288 L112 301 L117 300 C119 296 118 290 117 286 C119 270 121 258 117 244 C120 228 120 210 119 188Z', shade, 'opacity=".6"')
    + stroke('M94 299 L94.500 296.500 M98 300 L98.500 297', shade, 1.2), 120);

  // Arme
  svg += both(shape(`M${x(88)} 98 C${x(78)} 104 ${x(74)} 122 ${x(74)} 140 C${x(70)} 152 ${x(70)} 164 ${x(73)} 178 C${x(71)} 186 ${x(74)} 194 ${x(80)} 194 C${x(86)} 193 ${x(86)} 184 ${x(84)} 177 C${x(87)} 163 ${x(88)} 152 ${x(88)} 141 C${x(92)} 128 ${x(98)} 116 ${x(99)} 104Z`, skin)
    + shape(`M${x(94)} 106 C${x(90)} 120 ${x(84)} 130 ${x(83)} 142 C${x(83)} 154 ${x(80)} 166 ${x(80)} 178 L${x(84)} 178 C${x(87)} 163 ${x(88)} 152 ${x(88)} 141 C${x(92)} 128 ${x(98)} 116 ${x(99)} 104Z`, shade, 'opacity=".6"'), 120);

  // Haare hinter dem Hals, Hals
  svg += `<g transform="${FIGURE_HEAD}">${drawHairBack(look, p)}</g>`;
  const n = f ? 111 : 109;
  svg += shape(`M${n} 70 L${n} 90 C104 95 97 97 92 99 L148 99 C143 97 136 95 ${240 - n} 90 L${240 - n} 70Z`, skin)
    + shape(`M${n} 78 C115 86 126 86 ${240 - n} 78 L${240 - n} 90 C136 95 143 97 148 99 L122 99 C116 94 110 88 ${n} 78Z`, shade, 'opacity=".7"');

  // Chiton mit Falten, Saum in der Umhangfarbe, Gürtel
  const waist = f ? 101 : 94;
  svg += shape(`M${left + 2} 95 C104 100 110 108 120 ${f ? 108 : 111} C130 108 136 100 ${right - 2} 95 L${right + 8} 101 C${right + 11} 110 ${right + 8} 119 ${right + 5} 125 L${right - 1} 122 C${right} 134 ${240 - waist} 144 ${240 - waist} 153 C${f ? 156 : 153} 170 160 190 162 ${hem} C142 ${hem + 6} 98 ${hem + 6} 78 ${hem} C80 190 ${f ? 84 : 87} 170 ${waist} 153 C${waist} 144 ${left} 134 ${left + 1} 122 L${left - 5} 125 C${left - 8} 119 ${left - 11} 110 ${left - 8} 101Z`, cloth)
    + shape(`M134 102 C138 100 ${right - 4} 97 ${right - 2} 95 L${right + 8} 101 C${right + 11} 110 ${right + 8} 119 ${right + 5} 125 L${right - 1} 122 C${right} 134 ${240 - waist} 144 ${240 - waist} 153 C${f ? 156 : 153} 170 160 190 162 ${hem} C156 ${hem + 2} 150 ${hem + 3} 144 ${hem + 4} C142 180 134 165 132 152 C136 136 138 118 134 102Z`, clothShade, 'opacity=".8"')
    + stroke(`M104 162 C100 180 96 192 95 ${hem} M113 162 C111 182 110 192 110 ${hem + 2} M124 162 C126 182 127 192 127 ${hem + 2} M104 108 C108 122 106 136 108 148 M119 114 C119 126 120 136 118 148`, fold, 2)
    + shape(`M78.600 ${hem - 8} C98 ${hem - 2} 142 ${hem - 2} 161.400 ${hem - 8} L162 ${hem} C142 ${hem + 6} 98 ${hem + 6} 78 ${hem}Z`, p.cloak);
  svg += f
    ? shape('M100.500 148 C112 152 128 152 139.500 148 L140 156 C128 160 112 160 100 156Z', p.cloak)
    : shape('M94 149 C110 154 130 154 146 149 L146.500 158 C130 163 110 163 93.500 158Z', '#6b4423') + `<rect x="114" y="151" width="12" height="10" rx="2" fill="${METAL.base}"/>`;
  return svg + both(dot(left + 1, 98, 3.6, METAL.base, `stroke="${METAL.line}" stroke-width=".8"`), 120);
}

// Hand am Speer oder Stab
const figureHand = (p) => {
  const dx = p.female ? -3 : 0;
  return shape(`M${161 + dx} 178 C${159 + dx} 184 ${161 + dx} 193 ${168 + dx} 193 C${174 + dx} 192 ${174 + dx} 182 ${172 + dx} 177Z`, p.skin[0])
    + stroke(`M${164 + dx} 183 L${171 + dx} 183 M${164 + dx} 188 L${171 + dx} 188`, p.skin[1], 1.2);
};

const FIGURE_DRAW = {
  // Farbe aus style.css, damit sie hell und dunkel passt
  hintergrund: () => '<rect width="240" height="320" rx="48" fill="var(--avatar-bg, #efe6d6)"/>',
  umhang: (look, p) => shape('M86 92 C62 140 56 220 52 268 C84 280 156 280 188 268 C184 220 178 140 154 92Z', p.cloak)
    + shape('M154 92 C178 140 184 220 188 268 C176 273 164 275 152 276 C156 214 152 150 140 92Z', p.cloakShade)
    + stroke('M74 150 C68 196 68 236 67 271 M86 180 L83 274', p.cloakShade, 3, 0.7),
  feldherrnumhang: (look, p) => shape('M84 90 C56 140 46 230 38 292 C80 304 160 304 202 292 C194 230 184 140 156 90Z', p.cloak)
    + shape('M156 90 C184 140 194 230 202 292 C188 296 172 299 156 300 C160 220 154 150 140 90Z', p.cloakShade)
    + stroke('M70 150 C62 200 58 250 56 293 M84 190 L80 296', p.cloakShade, 3, 0.7)
    + stroke('M39 289 C80 301 160 301 201 289', GOLD_TRIM, 5),
  koerper: figureBody,
  beinschienen: () => both(shape('M99 240 C104 235 113 235 119 240 C121 258 119 272 117 283 L105 283 C100 270 97 255 99 240Z', METAL.base, `stroke="${METAL.line}" stroke-width="1"`)
    + shape('M112 237 C115 237 117 238 119 240 C121 258 119 272 117 283 L112 283 C114 268 114 252 112 237Z', METAL.shade, 'opacity=".5"')
    + stroke('M103 244 C105 256 106 266 108 276', METAL.light, 1.6, 0.8), 120),
  panzer: (look, p) => `<g transform="translate(120 0) scale(${p.female ? 0.86 : 1} 1) translate(-120 0)">`
    + shape('M92 99 C104 108 136 108 148 99 C151 116 148 134 146 150 C130 157 110 157 94 150 C92 134 89 116 92 99Z', METAL.base, `stroke="${METAL.line}" stroke-width="1.2"`)
    + shape('M136 105 C141 104 145 102 148 99 C151 116 148 134 146 150 C141 153 135 154 129 155 C138 140 140 122 136 105Z', METAL.shade, 'opacity=".55"')
    + stroke('M101 119 C106 129 116 128 120 122 C124 128 134 129 139 119 M120 124 L120 148 M108 138 C114 142 126 142 132 138', METAL.line, 1.8, 0.75)
    + stroke('M98 106 C97 114 97 122 98 130', METAL.light, 2, 0.8) + '</g>',
  kopf: (look, p) => `<g transform="${FIGURE_HEAD}">${drawHead(look, p)}${drawBraid(look, p)}</g>`,
  // etwas niedriger als im Porträt, damit der Busch oben nicht anstößt
  busch: (look, p) => `<g transform="${FIGURE_HEAD} translate(0 -90) scale(1 .78) translate(0 90)">${drawCrest(look, p)}</g>`,
  helm: (look, p) => `<g transform="${FIGURE_HEAD}">${drawHelmet(look, p)}</g>`,
  stab: (look, p) => stroke('M168 88 L166 300', WOOD, 5) + figureHand(p),
  speer: (look, p) => stroke('M170 40 L166 296', WOOD, 4.5) + drawSpearTip(170.5, 8, 1, p) + shape('M164 292 L168.500 292 L166 304Z', METAL.base) + figureHand(p),
  schild: (look, p) => drawShield(look, p, 80, 160, 40),
  gold: (look, p) => both(dot(p.female ? 96 : 91, 98, 5.5, GOLD_TRIM, `stroke="${METAL.line}" stroke-width="1"`), 120),
};

// ---------- Porträt (240 × 320) ----------
const PORTRAIT_FRAME = { bare: 'translate(120 140) scale(1.06)', helm: 'translate(120 168) scale(.94)' };

function portraitBody(look, p) {
  const [skin, shade] = p.skin;
  const [cloth, clothShade, fold] = p.garment;
  const sh = p.female ? 88 : 104; // halbe Schulterbreite
  const n = p.female ? 20 : 27;   // halbe Halsbreite
  const neck = p.female ? 140 : 132;
  return drawHairBack(look, p)
    + shape(`M-${n} 40 L-${n} 84 C-40 98 -${sh - 14} 100 -${sh} 130 C-${sh + 6} 160 -${sh + 8} 200 -${sh + 8} 200 L${sh + 8} 200 C${sh + 8} 200 ${sh + 6} 160 ${sh} 130 C${sh - 14} 100 40 98 ${n} 84 L${n} 40Z`, skin)
    + shape(`M-${n} 56 C-10 78 14 78 ${n} 56 L${n} 84 C40 98 ${sh - 14} 100 ${sh} 130 L${sh + 8} 200 L60 200 C66 150 40 110 8 98 C-8 90 -16 76 -${n} 56Z`, shade, 'opacity=".6"')
    + shape(`M-64 102 C-44 ${neck} 44 ${neck} 64 102 L${sh - 10} 112 C${sh - 4} 150 ${sh - 4} 200 ${sh - 4} 200 L-${sh - 4} 200 C-${sh - 4} 200 -${sh - 4} 150 -${sh - 10} 112Z`, cloth)
    + shape(`M44 119 C54 114 60 108 64 102 L${sh - 10} 112 C${sh - 4} 150 ${sh - 4} 200 ${sh - 4} 200 L50 200 C56 170 54 140 44 119Z`, clothShade)
    + stroke('M-54 116 C-44 140 -40 170 -42 200 M-34 127 C-26 150 -20 170 -20 200 M0 131 L2 200 M30 127 C28 150 26 170 26 200', fold, 3)
    + stroke(`M-64 102 C-44 ${neck} 44 ${neck} 64 102`, p.cloak, 7)
    + both(dot(-64, 106, 9, METAL.base, `stroke="${METAL.shade}" stroke-width="2"`) + dot(-64, 106, 3.5, METAL.shade), 0);
}

// Umhang im Porträt: hinter den Schultern sichtbar, vorne über die linke Schulter gelegt
const portraitCloak = (look, p) => shape('M-60 84 C-112 96 -138 140 -140 220 L140 220 C138 140 112 96 60 84Z', p.cloak)
  + shape('M60 84 C112 96 138 140 140 220 L96 220 C104 160 92 110 60 84Z', p.cloakShade);

const PORTRAIT_DRAW = {
  umhang: portraitCloak,
  feldherrnumhang: (look, p) => portraitCloak(look, p) + stroke('M60 84 C112 96 138 140 140 220 M-60 84 C-112 96 -138 140 -140 220', GOLD_TRIM, 6),
  koerper: portraitBody,
  panzer: (look, p) => `<g transform="scale(${p.female ? 0.86 : 1} 1)">`
    + shape('M-66 104 C-44 138 44 138 66 104 L90 114 C96 150 94 200 94 200 L-94 200 C-94 200 -96 150 -90 114Z', METAL.base, `stroke="${METAL.line}" stroke-width="2.500"`)
    + shape('M46 124 C56 118 62 111 66 104 L90 114 C96 150 94 200 94 200 L54 200 C60 170 58 146 46 124Z', METAL.shade, 'opacity=".55"')
    + stroke('M-66 104 C-44 138 44 138 66 104', METAL.light, 5)
    + stroke('M-62 168 C-44 188 -14 186 0 170 C14 186 44 188 62 168 M0 150 L0 200', METAL.line, 4, 0.7) + '</g>',
  gold: () => both(dot(-70, 108, 13, GOLD_TRIM, `stroke="${METAL.line}" stroke-width="2"`) + dot(-70, 108, 5, METAL.shade), 0),
  kopf: (look, p) => drawHead(look, p) + drawBraid(look, p),
  busch: drawCrest,
  helm: drawHelmet,
};

// Teile, die im Porträt fest am Bildrand sitzen (nicht am Kopf)
const PORTRAIT_EDGE = {
  // Fester Mittelton: Helle und dunkle Haare heben sich davon ab, bei hellem und dunklem Design
  hintergrund: () => '<rect width="240" height="320" fill="#70857d"/>' + dot(120, 140, 106, '#8fa39a'),
  stab: () => stroke('M208 92 L204 330', WOOD, 10),
  speer: (look, p) => stroke('M208 70 L204 330', WOOD, 8.5) + drawSpearTip(208.5, 4, 2.1, p),
  schild: (look, p) => drawShield(look, p, 36, 302, 62),
};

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

// ---------- Fertige Bilder ----------
const layerGroup = (name, inner) => `<g data-layer="${name}">${inner}</g>`;

function buildAvatarSvg(look, { size = 120, showBadges = false, badges = {} } = {}) {
  const p = lookParts(look);
  const layers = avatarLayers(look, { showBadges, badges });
  const height = layers.includes('abzeichen') ? 364 : 320;
  const inner = layers.map((layer) => layerGroup(layer, layer === 'abzeichen'
    ? `<g transform="scale(2)" stroke="${AVATAR_COLORS.line}" stroke-width="1.2" stroke-linejoin="round">${layerAbzeichen(AVATAR_COLORS, badges)}</g>`
    : FIGURE_DRAW[layer](look, p))).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 ${height}" width="${size}" height="${Math.round((size * height) / 240)}" `
    + `role="img" aria-label="Avatar: ${RANKS[look.rankIndex].name}">${inner}</svg>`;
}

function buildPortraitSvg(look, { size = 48 } = {}) {
  const p = lookParts(look);
  const frame = p.helm ? PORTRAIT_FRAME.helm : PORTRAIT_FRAME.bare;
  const inner = avatarLayers(look, { portrait: true }).map((layer) => layerGroup(layer, PORTRAIT_EDGE[layer]
    ? PORTRAIT_EDGE[layer](look, p)
    : `<g transform="${frame}">${PORTRAIT_DRAW[layer](look, p)}</g>`)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" width="${size}" height="${Math.round((size * 4) / 3)}" `
    + `style="border-radius:${Math.round(size / 6)}px" role="img" aria-label="Avatar: ${RANKS[look.rankIndex].name}">${inner}</svg>`;
}

// Nur der Helm mit Busch, dunkle Öffnung statt Gesicht
function buildHelmetIcon(look, { size = 96 } = {}) {
  const p = { ...lookParts(look), helm: true };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-92 -176 184 274" width="${size}" height="${Math.round((size * 274) / 184)}" aria-hidden="true">`
    + shape('M-48 -24 L48 -24 L48 30 L14 88 L-14 88 L-48 30Z', '#241a12') + drawCrest(look, p) + drawHelmet(look, p) + '</svg>';
}

// Einzelnes Abzeichen als kleines Icon (für die Ansicht „Ränge“)
function buildBadgeIcon(badgeId, { size = 28 } = {}) {
  const inner = layerAbzeichen(AVATAR_COLORS, { [badgeId]: true });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="49 159 22 22" width="${size}" height="${size}" aria-hidden="true">`
    + `<g stroke="${AVATAR_COLORS.line}" stroke-width="1.2" stroke-linejoin="round">${inner}</g></svg>`;
}

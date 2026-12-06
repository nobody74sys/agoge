// rank-texts.js
// Texte rund um Ränge und Kampftage (Etappe C), getrennt von der Rechenlogik.
// Alle Texte sind selbst formuliert, keine Film- oder Spielzitate.

// Sprüche für das Vollbild „Kampftag erfüllt“ (freigegeben 06.12.2026)
const BATTLE_SAYINGS = [
  'Der Tag gehört dir.',
  'Pflicht getan. Ruhe verdient.',
  'Schild hoch – Tag gehalten.',
  'Kleine Schritte, feste Reihe.',
  'Wieder einen Tag in der Phalanx.',
  'Gehalten, nicht geschenkt.',
  'Disziplin schlägt Laune.',
  'Du hast deinen Platz gehalten.',
  'Wenig Worte, ganze Arbeit.',
  'Λ – Tag gehalten.',
  'Morgen wieder. Heute: erledigt.',
  'Ein Tag mehr in der Reihe.',
];

// Spruch für einen Tag: gleiche Zählung wie beim englischen Spruch des Tages
// (quotes.js), also am selben Tag immer derselbe. Braucht keyToUTC, DAY_MS, QUOTE_EPOCH.
function battleSayingForDay(day) {
  const daysSinceEpoch = Math.round((keyToUTC(day) - keyToUTC(QUOTE_EPOCH)) / DAY_MS);
  const index = ((daysSinceEpoch % BATTLE_SAYINGS.length) + BATTLE_SAYINGS.length) % BATTLE_SAYINGS.length;
  return BATTLE_SAYINGS[index];
}

// Neues Element je Rang (für die Rang-Meldung und später die Ansicht „Ränge“)
const RANK_REWARDS = {
  pais: 'Chiton, barfuß',
  paidiskos: 'Übungsstab aus Holz',
  doryphoros: 'Speer',
  aspidophoros: 'Rundschild mit Schildzeichen',
  hoplit: 'Korinthischer Helm und Umhang',
  enomotarch: 'Helmbusch',
  pentekonter: 'Beinschienen',
  lochagos: 'Verzierter Brustpanzer',
  polemarch: 'Goldene Akzente und Feldherrnumhang',
};

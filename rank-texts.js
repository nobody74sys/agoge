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

// ---------- Ansicht „Ränge“ (Etappe C5) ----------
// Historische Angaben bewusst vorsichtig. "note" kennzeichnet unsichere Quellenlage
// oder eine Vereinfachung für diese App.

const BATTLE_DAY_EXPLANATION =
  'Ein Kampftag ist ein Tag, an dem alle an diesem Tag fälligen Gewohnheiten erledigt sind. '
  + 'Joker-Tage und gerettete Tage zählen mit. Tage, an denen nichts fällig ist, sind neutral: '
  + 'Sie zählen nicht und unterbrechen nichts. Wochenziele zählen hier nicht mit – dafür gibt es '
  + 'das Abzeichen „Gymnasion“. Die Kampfserie zählt Kampftage in Folge. Dein Rang richtet sich '
  + 'nach deiner besten Serie (Bestwert); ein späterer Bruch kostet keinen Rang.';

const RANK_INFO = {
  pais: {
    greek: 'παῖς',
    translation: 'Knabe',
    text: 'Laut Plutarch kamen spartanische Jungen mit etwa sieben Jahren in die staatliche '
      + 'Erziehung, die Agoge. Sie lebten in Gruppen, gingen meist barfuß und trugen ein einfaches Gewand.',
    note: 'Die meisten Einzelheiten zur Agoge stammen von Plutarch und Xenophon, die nicht als '
      + 'Spartaner bzw. erst Jahrhunderte später schrieben.',
  },
  paidiskos: {
    greek: 'παιδίσκος',
    translation: 'Jüngling, Bursche',
    text: 'Ältere Jungen der Agoge, etwa im Jugendalter. Sie wurden härter gefordert und '
      + 'übten sich in Laufen, Ringen und Waffengebrauch.',
    note: 'Die Altersstufen der Agoge und ihre Namen sind nur bruchstückhaft und meist aus späten '
      + 'Quellen überliefert. Der Übungsstab ist eine Vereinfachung für diese App.',
  },
  doryphoros: {
    greek: 'δορυφόρος',
    translation: 'Speerträger',
    text: 'Das Wort bezeichnet allgemein einen Speerträger, oft auch einen Leibwächter. '
      + 'Der Speer (Dory) war die Hauptwaffe des Hopliten.',
    note: 'In Sparta kein fester Rang. Hier steht er vereinfacht für die Stufe, auf der man mit dem Speer übt.',
  },
  aspidophoros: {
    greek: 'ἀσπιδοφόρος',
    translation: 'Schildträger',
    text: 'Der große Rundschild (Aspis) war für den Hopliten zentral: In der geschlossenen Reihe '
      + 'deckte er auch den Nebenmann. Den Schild zu verlieren galt als Schande.',
    note: 'Kein überlieferter spartanischer Rang, für diese App gebildet. Das Λ (für Lakedaimon) '
      + 'auf Schilden ist erst ab dem späten 5. Jahrhundert v. Chr. belegt; wie verbreitet es war, ist unsicher.',
  },
  hoplit: {
    greek: 'ὁπλίτης',
    translation: 'Schwerbewaffneter',
    text: 'Schwer bewaffneter Fußsoldat, der in der geschlossenen Schlachtreihe (Phalanx) kämpfte. '
      + 'In Sparta waren die Vollbürger, die Spartiaten, Hopliten. Xenophon erwähnt ihren roten Umhang.',
    note: 'Der korinthische Helm war in archaischer und frühklassischer Zeit verbreitet, später '
      + 'kamen leichtere Helmformen auf.',
  },
  enomotarch: {
    greek: 'ἐνωμοτάρχης',
    translation: 'Führer einer Enomotie',
    text: 'Die Enomotie („vereidigte Schar“) war die kleinste Einheit des spartanischen Heeres, '
      + 'einige Dutzend Männer. Thukydides beschreibt sie bei der Schlacht von Mantineia (418 v. Chr.).',
    note: 'Die Stärke der Einheiten schwankte; Thukydides und Xenophon beschreiben den Aufbau des Heeres '
      + 'unterschiedlich. Der Helmbusch als Rangzeichen ist eine Vereinfachung.',
  },
  pentekonter: {
    greek: 'πεντηκοντήρ',
    translation: 'Führer einer Pentekostys („Fünfzigschaft“)',
    text: 'Die Pentekostys stand zwischen Enomotie und Lochos. Ihr Führer war für mehrere '
      + 'Enomotien verantwortlich.',
    note: 'Der Name deutet auf fünfzig Mann, die tatsächliche Stärke war wohl oft anders. '
      + 'Die Quellen widersprechen sich im Aufbau.',
  },
  lochagos: {
    greek: 'λοχαγός',
    translation: 'Führer eines Lochos',
    text: 'Der Lochos war eine größere Einheit von mehreren hundert Männern. Sein Führer '
      + 'gehörte zu den erfahrenen Offizieren des Heeres.',
    note: 'Zahl und Größe der spartanischen Lochoi werden in den Quellen verschieden angegeben. '
      + 'Der verzierte Brustpanzer ist eine Vereinfachung für diese App.',
  },
  polemarch: {
    greek: 'πολέμαρχος',
    translation: 'Kriegsführer',
    text: 'Laut Xenophon führte ein Polemarch eine Mora, die größte Einheit des spartanischen '
      + 'Heeres; über ihm standen nur die Könige.',
    note: 'Ob es die Mora zu allen Zeiten gab, ist umstritten. Goldene Akzente und Feldherrnumhang '
      + 'sind freie Gestaltung, kein überliefertes Abzeichen.',
  },
};

const BADGE_INFO = {
  schild: {
    requirement: 'Eine Streak-Rettung ist gelungen.',
    origin: 'Plutarch überliefert, eine spartanische Mutter habe ihrem Sohn den Schild mit der '
      + 'Mahnung gereicht, mit ihm oder auf ihm zurückzukehren. Ob der Satz so gefallen ist, lässt sich nicht prüfen.',
  },
  kranz: {
    requirement: 'Eine ganze Woche (Mo–So) alle fälligen Gewohnheiten erledigt, ohne Joker-Tag und ohne Rettung.',
    origin: 'Sieger bei den Olympischen Spielen erhielten einen Kranz aus Zweigen des wilden Ölbaums. '
      + 'In früher Zeit gehörten Spartaner zu den häufigen Olympiasiegern.',
  },
  eisen: {
    requirement: 'Eine Gewohnheit an 30 fälligen Tagen in Folge erledigt, ohne Joker-Tag und ohne Rettung.',
    origin: 'Laut Plutarch führte der Gesetzgeber Lykurg schweres Eisengeld ein, damit Reichtum nicht lockte. '
      + 'Lykurg selbst ist eine halb legendäre Gestalt.',
  },
  gymnasion: {
    requirement: 'Alle Wochenziele (z. B. Kraft und Ausdauer) 4 Wochen in Folge erreicht, ohne Joker.',
    origin: 'Das Gymnasion war in griechischen Städten der Ort für Leibesübungen. Das Wort kommt von '
      + 'gymnós, „nackt“, weil man unbekleidet trainierte. In Sparta lief die Ausbildung über die Agoge.',
  },
  dreihundert: {
    requirement: 'Bestwert von 300 Kampftagen. Schaltet den Sonderhelm frei.',
    origin: 'Nach Herodot hielten König Leonidas und 300 Spartiaten 480 v. Chr. mit Verbündeten den Pass '
      + 'an den Thermopylen. Neben ihnen kämpften mehrere tausend andere Griechen.',
  },
};

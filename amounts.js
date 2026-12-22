// amounts.js
// Mengen und Dauer (Etappe I): z. B. Lesen in Seiten, Laufen in km und Minuten.
// Jede Eingabe wird dazugezählt. Es gibt kein Tagesziel: Schon die erste Menge macht den Tag
// "erledigt", deshalb rechnen Streak, Joker und Kampftage unverändert weiter.
//
// Reine Funktionen wie in manage.js: Sie ändern nur das übergebene data- bzw.
// habit-Objekt. Speichern macht der Aufrufer.
//
// Gespeichert wird:
//   an der Gewohnheit: measures: [ { id: "m-1", unit: "km" }, { id: "m-2", unit: "Minuten" } ]
//                      (entfernte Einheiten, die schon benutzt wurden, mit removed: true)
//   am Tag:            { done: true, amounts: [ { option: "Laufen", values: { "m-1": 5.2 } }, … ] }
//                      Jede Eingabe steht einzeln da. "option" (Sportart) nur bei Gewohnheiten
//                      mit Auswahl; so sind mehrere Sportarten am selben Tag möglich.
//                      dazu ticked: true, wenn der Haken schon vor der ersten Menge gesetzt war.
//                      Dann bleibt er stehen, wenn alle Mengen zurückgenommen werden.

const MAX_MEASURES = 2;        // Einheiten je Gewohnheit
const MAX_AMOUNT = 9999;       // je Eingabe
const MAX_AMOUNTS_PER_DAY = 99;
const MAX_UNIT_LENGTH = 20;
const UNIT_PRESETS = ['Minuten', 'km', 'Seiten'];
const WHOLE_UNITS = ['Minuten', 'Seiten']; // nur ganze Zahlen, sonst bis zu 2 Nachkommastellen

// ---------- Einheiten einer Gewohnheit ----------

// Einheiten, die gerade benutzt werden (ohne entfernte)
function activeMeasures(habit) {
  return (habit.measures || []).filter((measure) => !measure.removed);
}

// Werden bei dieser Gewohnheit Mengen eingetragen? (Zähler und Mengen schließen sich aus)
function hasMeasures(habit) {
  return !isCounter(habit) && activeMeasures(habit).length > 0;
}

// Einheit hinzufügen. Gab es sie schon einmal, wird sie samt ihren Werten zurückgeholt.
// Ergebnis: { ok: true, measure } oder { ok: false, error }
function addMeasure(habit, rawUnit) {
  if (isCounter(habit)) return failed('Bitte zuerst „Mehrmals am Tag zählen“ ausschalten.');
  const text = String(rawUnit || '').trim();
  if (text === '') return failed('Bitte eine Einheit eingeben.');
  if (text.length > MAX_UNIT_LENGTH) return failed(`Die Einheit darf höchstens ${MAX_UNIT_LENGTH} Zeichen lang sein.`);
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const unit = UNIT_PRESETS.find((preset) => same(preset, text)) || text;
  if (activeMeasures(habit).some((measure) => same(measure.unit, unit))) return failed(`„${unit}“ gibt es schon.`);
  if (activeMeasures(habit).length >= MAX_MEASURES) return failed(`Höchstens ${MAX_MEASURES} Einheiten je Gewohnheit.`);
  const measures = habit.measures || [];
  const old = measures.find((measure) => measure.removed && same(measure.unit, unit));
  let n = measures.length + 1;
  while (measures.some((measure) => measure.id === `m-${n}`)) n += 1;
  const measure = old ? { id: old.id, unit: old.unit } : { id: `m-${n}`, unit };
  habit.measures = [...measures.filter((other) => other !== old), measure];
  return { ok: true, measure };
}

// Einheit entfernen. Schon eingetragene Werte bleiben gespeichert, werden aber nicht mehr angezeigt.
function removeMeasure(data, habitId, measureId) {
  const habit = findHabit(data, habitId);
  const measure = activeMeasures(habit).find((m) => m.id === measureId);
  if (!measure) return failed('Einheit nicht gefunden.');
  const wasUsed = Object.keys(data.entries).some((day) =>
    amountsOn(data, day, habitId).some((input) => measureId in input.values));
  if (wasUsed) measure.removed = true;
  else habit.measures = habit.measures.filter((m) => m !== measure);
  if (habit.measures.length === 0) delete habit.measures;
  return { ok: true };
}

// ---------- Eingaben prüfen ----------

// Eine eingetippte Zahl. Komma und Punkt gelten als Dezimalzeichen; "1.000" wird abgelehnt,
// weil unklar wäre, ob 1 oder 1000 gemeint ist. Leer = kein Wert.
// Ergebnis: { ok: true, value } (Zahl oder null) oder { ok: false, error }
function checkAmount(raw, unit) {
  const text = String(raw === null || raw === undefined ? '' : raw).trim().replace(',', '.');
  if (text === '') return { ok: true, value: null };
  const whole = WHOLE_UNITS.includes(unit);
  const pattern = whole ? /^\d+$/ : /^\d+(\.\d{1,2})?$/;
  const value = Number(text);
  if (!pattern.test(text) || value <= 0 || value > MAX_AMOUNT) {
    return failed(`${unit}: Bitte ${whole ? 'eine ganze Zahl' : 'eine Zahl (höchstens 2 Nachkommastellen)'} von ${
      whole ? '1' : '0,01'} bis ${MAX_AMOUNT.toLocaleString('de-DE')} eingeben.`);
  }
  return { ok: true, value };
}

// Alle Felder einer Eingabe prüfen. raws = { "m-1": "5,2", "m-2": "" }
// Ergebnis: { ok: true, values } mit mindestens einem Wert oder { ok: false, error }
function checkAmounts(habit, raws) {
  const values = {};
  for (const { id, unit } of activeMeasures(habit)) {
    const checked = checkAmount(raws[id], unit);
    if (!checked.ok) return checked;
    if (checked.value !== null) values[id] = checked.value;
  }
  if (Object.keys(values).length === 0) return failed('Bitte zuerst eine Zahl eingeben.');
  return { ok: true, values };
}

// ---------- Mengen eines Tages ----------

// Alle Eingaben dieses Tages in der Reihenfolge, in der sie gemacht wurden
function amountsOn(data, day, habitId) {
  const dayEntries = data.entries[day];
  return (dayEntries && dayEntries[habitId] && dayEntries[habitId].amounts) || [];
}

// Eine Menge dazuzählen; der Tag ist damit erledigt. option = Sportart oder null
function addAmount(data, day, habitId, values, option = null) {
  const amounts = amountsOn(data, day, habitId);
  if (amounts.length >= MAX_AMOUNTS_PER_DAY) return data;
  const wasTicked = amounts.length === 0 && isDone(data, day, habitId);
  if (!data.entries[day]) data.entries[day] = {};
  const entry = { ...data.entries[day][habitId], done: true };
  if (wasTicked) entry.ticked = true;
  entry.amounts = [...amounts, option ? { option, values } : { values }];
  data.entries[day][habitId] = entry;
  return data;
}

// Eingaben, die mit den aktuellen Einheiten sichtbar sind, mit ihrer Stelle in "amounts"
function visibleAmounts(data, day, habit) {
  const active = activeMeasures(habit).map((measure) => measure.id);
  return amountsOn(data, day, habit.id)
    .map((input, index) => ({ ...input, index }))
    .filter((input) => active.some((id) => id in input.values));
}

// Eine Eingabe entfernen. Werte einer entfernten Einheit bleiben dabei erhalten.
// Ist danach keine Menge mehr da, ist der Tag wieder offen, außer der Haken war vorher schon da.
function removeAmountAt(data, day, habit, index) {
  const amounts = amountsOn(data, day, habit.id);
  if (!amounts[index]) return data;
  const values = { ...amounts[index].values };
  for (const { id } of activeMeasures(habit)) delete values[id];
  const rest = amounts.flatMap((input, i) => {
    if (i !== index) return [input];
    return Object.keys(values).length > 0 ? [{ ...input, values }] : [];
  });
  const entry = data.entries[day][habit.id];
  if (rest.length > 0) {
    entry.amounts = rest;
  } else if (entry.ticked) {
    delete entry.amounts;
    delete entry.ticked;
  } else {
    toggleDone(data, day, habit.id); // entfernt den ganzen Eintrag
  }
  return data;
}

// "−": die letzte sichtbare Eingabe zurücknehmen
function removeLastAmount(data, day, habit) {
  const last = visibleAmounts(data, day, habit).pop();
  return last ? removeAmountAt(data, day, habit, last.index) : data;
}

// Sportart einer Eingabe nachträglich ändern; die Menge bleibt
function setAmountOption(data, day, habitId, index, option) {
  const input = amountsOn(data, day, habitId)[index];
  if (input) input.option = option;
  return data;
}

// ---------- Summen und Texte ----------

// Summe je Einheit: { "m-1": 8.3, "m-2": 31 }. Gerechnet wird in Hundertsteln, damit
// 0,1 + 0,2 genau 0,3 ergibt.
function sumAmounts(inputs) {
  const hundredths = {};
  for (const { values } of inputs) {
    for (const [id, value] of Object.entries(values)) hundredths[id] = (hundredths[id] || 0) + Math.round(value * 100);
  }
  return Object.fromEntries(Object.entries(hundredths).map(([id, sum]) => [id, sum / 100]));
}

// Kurzform für die Anzeige
function unitLabel(unit) {
  return unit === 'Minuten' ? 'Min.' : unit;
}

// "5,2 km", "31 Min.", "1 Seite"
function amountText(value, unit) {
  const label = unit === 'Seiten' && value === 1 ? 'Seite' : unitLabel(unit);
  return `${value.toLocaleString('de-DE', { maximumFractionDigits: 2 })} ${label}`;
}

// Summen als Text in der Reihenfolge der Einheiten: "28,3 km · 91 Min." ('' = nichts da)
function sumText(habit, sums, separator = ' · ') {
  return activeMeasures(habit)
    .filter(({ id }) => sums[id] !== undefined)
    .map(({ id, unit }) => amountText(sums[id], unit))
    .join(separator);
}

// Was steht an diesem Tag? "30 Seiten" oder, mit Auswahl, "Laufen 5 km · Radfahren 45 Min."
// Ein Haken ohne Zahl zeigt nur die Sportart. '' = nichts zu zeigen
function amountDayText(data, day, habit) {
  const inputs = visibleAmounts(data, day, habit);
  const ticked = chosenOption(data, day, habit.id);
  const options = [...new Set([ticked, ...inputs.map((input) => input.option)].filter(Boolean))];
  const parts = options.map((option) => {
    const text = sumText(habit, sumAmounts(inputs.filter((input) => input.option === option)), ', ');
    return text ? `${option} ${text}` : option;
  });
  const plain = sumText(habit, sumAmounts(inputs.filter((input) => !input.option)));
  if (plain) parts.push(plain);
  return parts.join(' · ');
}

// ---------- Auswertung ----------

// Auswertung für einen Monat "JJJJ-MM" und sein Kalenderjahr, gerechnet aus allen Mengen bis heute.
// option = nur diese Sportart, null = alle
// Ergebnis:
//   options: alle Sportarten mit Mengen (für den Filter)
//   any:     gibt es überhaupt Mengen?
//   month:   Summe je Einheit im Monat
//   weeks:   Wochen Mo–So, die den Monat berühren und Mengen haben, neueste zuerst:
//            [{ from, to, current, sums }]. Sie zählen auch über den Monatswechsel voll.
//   year:    Summe je Einheit im Kalenderjahr
//   average: Durchschnitt je Einheit im Jahr, nur über Tage mit einem Wert in dieser Einheit
//   best:    bester Tag des Jahres je Einheit: { "m-1": { day, value } }, bei Gleichstand der frühere
function amountStats(data, habit, month, today, option = null) {
  const year = month.slice(0, 4);
  const options = new Set();
  const all = { month: [], year: [] };
  const weeks = new Map();
  const dayCount = {};
  const best = {};
  for (const day of Object.keys(data.entries).filter((key) => key <= today).sort()) {
    const visible = visibleAmounts(data, day, habit);
    for (const input of visible) if (input.option) options.add(input.option);
    const inputs = visible.filter((input) => !option || input.option === option);
    if (inputs.length === 0) continue;
    if (day.startsWith(month)) all.month.push(...inputs);
    const from = weekStartOf(day); // streak.js
    const to = addDays(from, 6);
    if (from.slice(0, 7) <= month && to.slice(0, 7) >= month) {
      if (!weeks.has(from)) weeks.set(from, { from, to, current: from <= today && today <= to, inputs: [] });
      weeks.get(from).inputs.push(...inputs);
    }
    if (day.startsWith(year)) {
      all.year.push(...inputs);
      for (const [id, value] of Object.entries(sumAmounts(inputs))) {
        dayCount[id] = (dayCount[id] || 0) + 1;
        if (!best[id] || value > best[id].value) best[id] = { day, value };
      }
    }
  }
  const yearSums = sumAmounts(all.year);
  // Auf eine Nachkommastelle gerundet, wieder in Hundertsteln gerechnet
  const average = Object.fromEntries(Object.entries(yearSums)
    .map(([id, sum]) => [id, Math.round(Math.round(sum * 100) / (dayCount[id] * 10)) / 10]));
  return {
    options: [...options],
    any: options.size > 0 || Object.keys(data.entries).some((day) => day <= today && visibleAmounts(data, day, habit).length > 0),
    month: sumAmounts(all.month),
    weeks: [...weeks.values()].reverse().map(({ from, to, current, inputs }) => ({ from, to, current, sums: sumAmounts(inputs) })),
    year: yearSums,
    average,
    best,
  };
}

// ---------- Prüfen beim Import ----------

// Saubere Kopie der Einheiten oder null, wenn etwas nicht stimmt
function cleanMeasures(measures) {
  if (!Array.isArray(measures)) return null;
  const clean = [];
  for (const measure of measures) {
    if (typeof measure !== 'object' || measure === null || typeof measure.id !== 'string' || measure.id === ''
      || typeof measure.unit !== 'string' || measure.unit.trim() === '' || measure.unit.length > MAX_UNIT_LENGTH
      || clean.some((other) => other.id === measure.id)) return null;
    clean.push(measure.removed === true ? { id: measure.id, unit: measure.unit, removed: true }
      : { id: measure.id, unit: measure.unit });
  }
  return activeMeasures({ measures: clean }).length > MAX_MEASURES ? null : clean;
}

// Saubere Kopie der Mengen eines Tages oder null. habit = zugehörige Gewohnheit
function cleanAmounts(amounts, habit) {
  if (!Array.isArray(amounts) || amounts.length < 1 || amounts.length > MAX_AMOUNTS_PER_DAY) return null;
  const units = new Map(((habit && habit.measures) || []).map(({ id, unit }) => [id, unit]));
  const clean = [];
  for (const input of amounts) {
    if (typeof input !== 'object' || input === null || typeof input.values !== 'object' || input.values === null
      || Array.isArray(input.values) || (input.option !== undefined && (typeof input.option !== 'string' || !input.option))) return null;
    const values = Object.entries(input.values);
    if (values.length === 0 || !values.every(([id, value]) => units.has(id) && typeof value === 'number'
      && checkAmount(value, units.get(id)).ok)) return null;
    clean.push(input.option ? { option: input.option, values: { ...input.values } } : { values: { ...input.values } });
  }
  return clean;
}

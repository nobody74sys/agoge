// counter.js
// Zähler (Etappe E3a): eine Gewohnheit mehrmals am Tag machen, z. B. Liegestütz.
// Jeder Tipp ist ein Satz. Es gibt kein Tagesziel: Schon der erste Satz macht den Tag
// "erledigt", deshalb rechnen Streak, Joker und Kampftage unverändert weiter.
//
// Reine Funktionen wie in manage.js: Sie ändern nur das übergebene data- bzw.
// habit-Objekt. Speichern macht der Aufrufer.
//
// Gespeichert wird:
//   an der Gewohnheit: counter: { reps: 20 }       ← Stückzahl für den nächsten Satz
//                                                     (null = nur Sätze zählen)
//                      dazu freiwillig unit: "Klimmzüge"  ← was gezählt wird (Etappe G2);
//                                                     fehlt es, gilt der Name der Gewohnheit
//   am Tag:            { done: true, sets: [40, 20, 20] }   ← Stückzahl je Satz (oder null)
// Ein Haken aus der Zeit vor dem Zähler hat kein "sets" und bleibt einfach erledigt.

const MAX_REPS = 999;  // Stück pro Satz
const MAX_SETS = 99;   // Sätze pro Tag

function isCounter(habit) {
  return Boolean(habit.counter);
}

// Zähler ein- oder ausschalten. Die Historie bleibt in beiden Fällen, wie sie ist.
function setCounter(habit, on) {
  if (on && !habit.counter) habit.counter = { reps: null };
  if (!on) delete habit.counter;
  return habit;
}

// Was wird gezählt? Eigene Bezeichnung, sonst der Name der Gewohnheit.
function unitOf(habit) {
  return (habit.counter && habit.counter.unit) || habit.name;
}

// Bezeichnung setzen; leer = wieder der Name der Gewohnheit.
// Ergebnis: { ok: true } oder { ok: false, error }
function setUnit(habit, raw) {
  const unit = String(raw).trim();
  if (unit.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Die Bezeichnung darf höchstens ${MAX_NAME_LENGTH} Zeichen lang sein.` };
  }
  if (unit === '') delete habit.counter.unit;
  else habit.counter.unit = unit;
  return { ok: true };
}

// Prüft eine eingegebene Stückzahl. Leer = keine Stückzahl (nur Sätze zählen).
// Ergebnis: { ok: true, reps } (Zahl oder null) oder { ok: false, error }
function checkReps(raw) {
  const text = String(raw === null || raw === undefined ? '' : raw).trim();
  if (text === '') return { ok: true, reps: null };
  const reps = Number(text);
  if (!Number.isInteger(reps) || reps < 1 || reps > MAX_REPS) {
    return { ok: false, error: `Bitte eine ganze Zahl von 1 bis ${MAX_REPS} eingeben.` };
  }
  return { ok: true, reps };
}

// Sätze an diesem Tag, z. B. [40, 20, 20] (leer, wenn keine gezählt wurden)
function setsOn(data, day, habitId) {
  const dayEntries = data.entries[day];
  return (dayEntries && dayEntries[habitId] && dayEntries[habitId].sets) || [];
}

// Einen Satz dazuzählen; der Tag ist damit erledigt.
function addSet(data, day, habitId, reps) {
  const sets = setsOn(data, day, habitId);
  if (sets.length >= MAX_SETS) return data;
  if (!data.entries[day]) data.entries[day] = {};
  data.entries[day][habitId] = { ...data.entries[day][habitId], done: true, sets: [...sets, reps] };
  return data;
}

// Den letzten Satz zurücknehmen. Ohne Satz ist der Tag wieder offen.
function removeSet(data, day, habitId) {
  const sets = setsOn(data, day, habitId);
  if (sets.length > 1) {
    data.entries[day][habitId].sets = sets.slice(0, -1);
  } else if (amountsOn(data, day, habitId).length > 0) {
    // Mengen aus der Zeit vor dem Umschalten bleiben gespeichert (amounts.js)
    delete data.entries[day][habitId].sets;
  } else if (isDone(data, day, habitId)) {
    toggleDone(data, day, habitId); // entfernt den ganzen Eintrag
  }
  return data;
}

// Stückzahl nachgetragen: Sätze dieses Tages, die noch keine Zahl haben, bekommen sie.
// Sätze mit Zahl bleiben, wie sie sind. reps = null (Feld geleert) ändert nichts.
function fillOpenSets(data, day, habitId, reps) {
  const sets = setsOn(data, day, habitId);
  if (reps !== null && sets.includes(null)) {
    data.entries[day][habitId].sets = sets.map((old) => (old === null ? reps : old));
  }
  return data;
}

// Summe der Stückzahlen; Sätze ohne Stückzahl zählen dabei nicht mit
function repsTotal(sets) {
  return sets.reduce((sum, reps) => sum + (reps || 0), 0);
}

// "3 Sätze · 60 Liegestütze", ohne Stückzahlen nur "3 Sätze", ohne Sätze "".
// Haben nur einige Sätze keine Zahl: "5 Sätze · 30 Liegestütze (2 ohne Zahl)"
// unit: was gezählt wird (siehe unitOf)
function setsText(sets, unit = 'Stück') {
  if (sets.length === 0) return '';
  const total = repsTotal(sets);
  const count = `${sets.length.toLocaleString('de-DE')} ${sets.length === 1 ? 'Satz' : 'Sätze'}`;
  if (total === 0) return count;
  const open = sets.filter((reps) => reps === null).length;
  return `${count} · ${total.toLocaleString('de-DE')} ${unit}${open > 0 ? ` (${open} ohne Zahl)` : ''}`;
}

// Auswertung (Etappe G2) für einen Monat "JJJJ-MM", gerechnet aus allen Sätzen bis heute.
// Ergebnis:
//   month: alle Sätze des Monats, z. B. [40, 20, 20]
//   weeks: Wochen Mo–So, die den Monat berühren und Sätze haben, neueste zuerst:
//          [{ from, to, current, sets }]. Sie zählen auch über den Monatswechsel voll.
//   best:  bester Tag überhaupt { day, sets } oder null. Es gewinnen die meisten Stück, ohne
//          jede Stückzahl die meisten Sätze, bei Gleichstand der frühere Tag.
function counterStats(data, habitId, month, today) {
  const days = Object.keys(data.entries)
    .filter((day) => day <= today && setsOn(data, day, habitId).length > 0)
    .sort();
  const monthSets = [];
  const weeks = new Map();
  let best = null;
  for (const day of days) {
    const sets = setsOn(data, day, habitId);
    if (day.startsWith(month)) monthSets.push(...sets);
    const from = weekStartOf(day); // streak.js
    const to = addDays(from, 6);
    if (from.slice(0, 7) <= month && to.slice(0, 7) >= month) {
      if (!weeks.has(from)) weeks.set(from, { from, to, current: from <= today && today <= to, sets: [] });
      weeks.get(from).sets.push(...sets);
    }
    const lead = best ? repsTotal(sets) - repsTotal(best.sets) : 1;
    const onlySets = best && repsTotal(sets) === 0 && repsTotal(best.sets) === 0;
    if (lead > 0 || (onlySets && sets.length > best.sets.length)) best = { day, sets };
  }
  return { month: monthSets, weeks: [...weeks.values()].reverse(), best };
}

// Sind das gültige Sätze? (für den Import)
function areValidSets(sets) {
  return Array.isArray(sets) && sets.length >= 1 && sets.length <= MAX_SETS
    && sets.every((reps) => reps === null || (typeof reps === 'number' && checkReps(reps).ok));
}

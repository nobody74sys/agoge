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
  } else if (isDone(data, day, habitId)) {
    toggleDone(data, day, habitId); // entfernt den ganzen Eintrag
  }
  return data;
}

// "3 Sätze · 60 Stück", ohne Stückzahlen nur "3 Sätze", ohne Sätze ""
function setsText(sets) {
  if (sets.length === 0) return '';
  const total = sets.reduce((sum, reps) => sum + (reps || 0), 0);
  const count = `${sets.length} ${sets.length === 1 ? 'Satz' : 'Sätze'}`;
  return total > 0 ? `${count} · ${total} Stück` : count;
}

// Sind das gültige Sätze? (für den Import)
function areValidSets(sets) {
  return Array.isArray(sets) && sets.length >= 1 && sets.length <= MAX_SETS
    && sets.every((reps) => reps === null || (typeof reps === 'number' && checkReps(reps).ok));
}

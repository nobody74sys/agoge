// steps.js
// Eigene Unterpunkte je Gewohnheit (Etappe E3b), z. B. die Übungen beim Morgensport.
// Abhaken ist freiwillig: Unterpunkte ändern nie den Haken der Gewohnheit.
//
// Reine Funktionen wie in manage.js: Sie ändern nur das übergebene data- bzw.
// habit-Objekt. Speichern macht der Aufrufer.
//
// Gespeichert wird:
//   an der Gewohnheit: steps: [ { id: "s-1", name: "Kniebeugen" }, … ]   ← Reihenfolge = Anzeige
//   getrennt von den Haken (wie die Notizen):
//     data.checks = { "2026-12-19": { "morgensport": ["s-1", "s-3"] } }
// Weil die Streak-Berechnung nur "entries" liest, kann ein Unterpunkt den Streak nie ändern.
// "steps" und "checks" fehlen, solange es nichts zu speichern gibt.
//
// Ein entfernter Punkt, der schon einmal abgehakt war, bleibt mit removed: true stehen.
// So zeigen vergangene Tage weiter, was damals gemacht wurde.

const MAX_STEPS = 20; // Unterpunkte je Gewohnheit

// Unterpunkte, die gerade benutzt werden (ohne entfernte)
function activeSteps(habit) {
  return (habit.steps || []).filter((step) => !step.removed);
}

// Prüft den Namen eines Unterpunkts. Ergebnis: { ok: true, name } oder Fehler
function checkStepName(habit, rawName, ownId = null) {
  const checked = checkName(rawName); // manage.js: nicht leer, höchstens 40 Zeichen
  if (!checked.ok) return checked;
  if (activeSteps(habit).some((step) => step.id !== ownId && step.name === checked.name)) {
    return failed(`„${checked.name}“ gibt es schon.`);
  }
  return checked;
}

// Neuen Unterpunkt ans Ende setzen. Gab es einen entfernten Punkt mit diesem Namen,
// wird er zurückgeholt (samt seinen früheren Häkchen).
function addStep(habit, rawName) {
  const checked = checkStepName(habit, rawName);
  if (!checked.ok) return checked;
  if (activeSteps(habit).length >= MAX_STEPS) return failed(`Höchstens ${MAX_STEPS} Unterpunkte je Gewohnheit.`);
  const steps = habit.steps || [];
  const old = steps.find((step) => step.removed && step.name === checked.name);
  let n = steps.length + 1;
  while (steps.some((step) => step.id === `s-${n}`)) n += 1;
  const step = { id: old ? old.id : `s-${n}`, name: checked.name };
  habit.steps = [...steps.filter((other) => other !== old), step];
  return { ok: true, step };
}

function renameStep(habit, stepId, rawName) {
  const step = activeSteps(habit).find((s) => s.id === stepId);
  if (!step) return failed('Unterpunkt nicht gefunden.');
  const checked = checkStepName(habit, rawName, stepId);
  if (!checked.ok) return checked;
  step.name = checked.name;
  return { ok: true, step };
}

// Eine Stelle nach oben (-1) oder unten (+1); entfernte Punkte werden übersprungen
function moveStep(habit, stepId, direction) {
  const active = activeSteps(habit);
  const position = active.findIndex((step) => step.id === stepId);
  const neighbour = active[position + direction];
  if (position < 0 || !neighbour) return { ok: true, moved: false };
  const i = habit.steps.indexOf(active[position]);
  const j = habit.steps.indexOf(neighbour);
  [habit.steps[i], habit.steps[j]] = [habit.steps[j], habit.steps[i]];
  return { ok: true, moved: true };
}

// Unterpunkt entfernen. Frühere Häkchen bleiben gespeichert.
function removeStep(data, habitId, stepId) {
  const habit = findHabit(data, habitId);
  const step = activeSteps(habit).find((s) => s.id === stepId);
  if (!step) return failed('Unterpunkt nicht gefunden.');
  const wasUsed = Object.values(data.checks || {}).some((day) => (day[habitId] || []).includes(stepId));
  if (wasUsed) step.removed = true;
  else habit.steps = habit.steps.filter((s) => s !== step);
  if (habit.steps.length === 0) delete habit.steps;
  return { ok: true };
}

// ---------- Abhaken ----------

// Kennungen der an diesem Tag abgehakten Unterpunkte
function checkedSteps(data, day, habitId) {
  return (data.checks && data.checks[day] && data.checks[day][habitId]) || [];
}

// Einen Unterpunkt an diesem Tag abhaken bzw. das Häkchen entfernen
function toggleStep(data, day, habitId, stepId) {
  const checked = checkedSteps(data, day, habitId);
  const next = checked.includes(stepId) ? checked.filter((id) => id !== stepId) : [...checked, stepId];
  if (!data.checks) data.checks = {};
  if (!data.checks[day]) data.checks[day] = {};
  if (next.length > 0) data.checks[day][habitId] = next;
  else delete data.checks[day][habitId];
  // Nichts Leeres aufheben
  if (Object.keys(data.checks[day]).length === 0) delete data.checks[day];
  if (Object.keys(data.checks).length === 0) delete data.checks;
  return data;
}

// Alle Häkchen einer Gewohnheit löschen (beim endgültigen Löschen)
function deleteStepChecks(data, habitId) {
  for (const day of Object.keys(data.checks || {})) {
    delete data.checks[day][habitId];
    if (Object.keys(data.checks[day]).length === 0) delete data.checks[day];
  }
  if (data.checks && Object.keys(data.checks).length === 0) delete data.checks;
}

// Unterpunkte, wie sie an einem Tag angezeigt werden: alle aktuellen, an vergangenen
// Tagen dazu die inzwischen entfernten, die damals abgehakt waren.
// Ergebnis: [ { id, name, checked } ]
function stepsForDay(data, habit, day, today) {
  const checked = checkedSteps(data, day, habit.id);
  return (habit.steps || [])
    .filter((step) => !step.removed || (day < today && checked.includes(step.id)))
    .map(({ id, name }) => ({ id, name, checked: checked.includes(id) }));
}

// "2/5"
function stepsCount(steps) {
  return `${steps.filter((step) => step.checked).length}/${steps.length}`;
}

// ---------- Prüfen beim Import ----------

// Saubere Kopie der Unterpunkte oder null, wenn etwas nicht stimmt
function cleanSteps(steps) {
  if (!Array.isArray(steps)) return null;
  const clean = [];
  for (const step of steps) {
    if (typeof step !== 'object' || step === null || typeof step.id !== 'string' || step.id === ''
      || typeof step.name !== 'string' || !checkName(step.name).ok
      || clean.some((other) => other.id === step.id)) return null;
    clean.push(step.removed === true ? { id: step.id, name: step.name, removed: true } : { id: step.id, name: step.name });
  }
  return clean;
}

// Ist das eine gültige Liste abgehakter Unterpunkte?
function areValidChecks(list) {
  return Array.isArray(list) && list.length > 0 && new Set(list).size === list.length
    && list.every((id) => typeof id === 'string' && id !== '');
}

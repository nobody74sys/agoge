// swipe.js
// Zurück-Wischen vom linken Rand (Etappe K1). Oben die Regeln als reine Funktionen,
// unten die Fingererkennung. Wohin es zurückgeht, weiß allein nav.js.
// Alle Strecken in Bildschirmpunkten, Zeiten in Millisekunden.

const SWIPE_EDGE = 30;          // so nah am linken Rand muss der Wisch beginnen
const SWIPE_DECIDE = 8;         // ab dieser Strecke steht fest: wischen oder scrollen
const SWIPE_PART = 1 / 3;       // langsamer Wisch: ab diesem Teil der Bildschirmbreite zurück
const SWIPE_FLICK = 50;         // schneller Wisch: ab dieser Strecke ...
const SWIPE_FLICK_SPEED = 0.5;  // ... und diesem Tempo (Punkte je Millisekunde)
const SWIPE_SLIDE_MS = 160;     // Gleiten nach dem Loslassen

// Kann hier ein Zurück-Wisch beginnen? Nur mit einem Finger und nah am Rand.
function swipeCanStart(x, fingers) {
  return fingers === 1 && x <= SWIPE_EDGE;
}

// Was macht der Finger? 'open' = noch zu wenig bewegt, 'swipe' = nach rechts,
// 'other' = scrollen oder nach links
function swipeKind(dx, dy) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DECIDE) return 'open';
  return dx > Math.abs(dy) ? 'swipe' : 'other';
}

// Reicht der Wisch beim Loslassen für "zurück"?
function swipeGoesBack(dx, ms, width) {
  if (dx >= width * SWIPE_PART) return true;
  return dx >= SWIPE_FLICK && dx / Math.max(ms, 1) >= SWIPE_FLICK_SPEED;
}

// Beobachtet die Finger auf der ganzen Seite.
// getPage() liefert die Seite, die dem Finger folgt, oder null (= hier kein Zurück).
// goBack() wechselt die Seite.
function watchSwipeBack(getPage, goBack) {
  let swipe = null;    // laufender Wisch: { page, x, y, time, dx, moving }
  let sliding = false; // Seite gleitet gerade nach dem Loslassen
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function place(page, dx, ms = 0) {
    if (calm.matches) return; // "Bewegung reduzieren": die Seite bleibt stehen
    page.style.transition = ms ? `transform ${ms}ms ease-out` : 'none';
    page.style.transform = `translateX(${dx}px)`;
  }

  function clean(page) {
    page.style.transition = '';
    page.style.transform = '';
    document.documentElement.classList.remove('swiping');
  }

  // Seite zu Ende gleiten lassen, dann aufräumen und bei Bedarf zurückgehen
  function finish(back) {
    const { page, moving } = swipe;
    swipe = null;
    if (!moving) return;
    sliding = true;
    place(page, back ? window.innerWidth : 0, SWIPE_SLIDE_MS);
    setTimeout(() => {
      sliding = false;
      clean(page);
      // Inzwischen woanders hingetippt (z. B. auf die Leiste)? Dann gilt der Tipp.
      if (back && getPage() === page) goBack();
    }, calm.matches ? 0 : SWIPE_SLIDE_MS);
  }

  document.addEventListener('touchstart', (event) => {
    if (swipe) { // zweiter Finger: abbrechen
      finish(false);
      return;
    }
    const touch = event.touches[0];
    if (sliding || !swipeCanStart(touch.clientX, event.touches.length)) return;
    const page = getPage();
    if (page) swipe = { page, x: touch.clientX, y: touch.clientY, time: event.timeStamp, dx: 0, moving: false };
  }, { passive: true });

  // passive: false, weil ein erkannter Wisch das Scrollen und den Tipp auf einen Knopf unterbindet
  document.addEventListener('touchmove', (event) => {
    if (!swipe) return;
    const touch = event.touches[0];
    const dx = touch.clientX - swipe.x;
    if (!swipe.moving) {
      const kind = swipeKind(dx, touch.clientY - swipe.y);
      if (kind === 'open') return;
      if (kind === 'other' || !event.cancelable) { // die Seite scrollt schon
        swipe = null;
        return;
      }
      swipe.moving = true;
      document.documentElement.classList.add('swiping');
    }
    if (event.cancelable) event.preventDefault();
    swipe.dx = Math.max(0, dx);
    place(swipe.page, swipe.dx);
  }, { passive: false });

  document.addEventListener('touchend', (event) => {
    if (!swipe) return;
    finish(swipe.moving && swipeGoesBack(swipe.dx, event.timeStamp - swipe.time, window.innerWidth));
  });

  // Unterbrochen (Anruf, App-Wechsel): Seite wieder gerade rücken
  const abort = () => { if (swipe) finish(false); };
  document.addEventListener('touchcancel', abort);
  document.addEventListener('visibilitychange', () => { if (document.hidden) abort(); });
}

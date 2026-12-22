// sw.js – Service Worker: ein kleines Hintergrundprogramm im Browser,
// das die App-Dateien zwischenspeichert, damit die App auch ohne Internet startet.
//
// Strategie "Netz zuerst, sonst Zwischenspeicher":
//   - Mit Internet wird immer die neueste Datei geladen und nebenbei gespeichert.
//   - Ohne Internet (oder wenn das Netz länger als 4 Sekunden braucht)
//     kommt die zuletzt gespeicherte Datei.
// Deshalb muss nach einem Update nichts von Hand umgestellt werden.
//
// "Neueste Datei" heißt wirklich neu: Der Browser hat zusätzlich einen eigenen
// HTTP-Zwischenspeicher (GitHub Pages erlaubt 10 Minuten). Ohne Nachfrage beim Server
// könnten kurz nach einem Update alte und neue Dateien gemischt werden.
// Deshalb wird jede Datei mit cache: 'no-cache' geholt (= beim Server nachfragen).
//
// Wichtig: Gespeichert werden nur die App-Dateien. Deine Haken liegen im
// localStorage und werden vom Service Worker nie angefasst.

const CACHE_NAME = 'agoge-v28';
const NETWORK_TIMEOUT_MS = 4000;

const APP_FILES = [
  './',
  './index.html',
  './style.css',
  './habits.js',
  './storage.js',
  './streak.js',
  './rank.js',
  './overall.js',
  './avatar.js',
  './vorschau.html',
  './vorschau.js',
  './quotes.js',
  './rank-texts.js',
  './manage.js',
  './counter.js',
  './amounts.js',
  './steps.js',
  './today.js',
  './backup.js',
  './swipe.js',
  './nav.js',
  './calendar.js',
  './year.js',
  './overall-view.js',
  './data-view.js',
  './profile.js',
  './app.js',
  './manifest.json',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// Beim Installieren: alle App-Dateien einmal vorab speichern
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Beim Aktivieren: alte Zwischenspeicher (andere Versionsnamen) aufräumen
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

// Netzwerk mit Zeitlimit, damit schlechter Empfang die App nicht blockiert
function fetchWithTimeout(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Zeitlimit')), NETWORK_TIMEOUT_MS);
    // Neue Anfrage nur mit der Adresse, weil sich Seitenaufrufe (mode "navigate")
    // nicht mit geänderten Einstellungen kopieren lassen
    fetch(new Request(request.url, { cache: 'no-cache' })).then(
      (response) => { clearTimeout(timer); resolve(response); },
      (error) => { clearTimeout(timer); reject(error); }
    );
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  // Nur eigene Dateien, nur Lesezugriffe
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetchWithTimeout(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        // Offline: gespeicherte Datei nehmen (Adresszusätze wie ?heute=… ignorieren)
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      })
  );
});

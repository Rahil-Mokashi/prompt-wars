/**
 * Service worker: opens the app shell and the stored guidance with no signal.
 *
 * It answers only for files of this build. Everything else (Gemini, App Check, reCAPTCHA, and
 * anything a person typed, recorded or attached) passes straight through and is never cached.
 * `build/service-worker-plugin.ts` fills in the two constants.
 */
const VERSION = '__VERSION__';
const FILES = JSON.parse('__FILES__');

const PREFIX = 'sankat-setu-shell-';
const CACHE = PREFIX + VERSION;
/** On a very weak signal, stop waiting for the page and open the stored copy. */
const PAGE_TIMEOUT_MS = 3000;

self.addEventListener('install', (event) => {
  const requests = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(requests))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const removeOld = caches
    .keys()
    .then((names) => names.filter((name) => name.startsWith(PREFIX) && name !== CACHE))
    .then((old) => Promise.all(old.map((name) => caches.delete(name))));
  event.waitUntil(removeOld.then(() => self.clients.claim()));
});

async function fromCache(path) {
  const cache = await caches.open(CACHE);
  return cache.match(path);
}

/** Network first, so an online person always gets the newest page. */
async function openPage(request) {
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) });
    if (response.ok) return response;
  } catch {
    // No signal, or too slow: use the stored page below.
  }
  return (await fromCache('/')) ?? Response.error();
}

/** Cache first: a hashed file never changes under the same name. */
async function openFile(request, path) {
  return (await fromCache(path)) ?? fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(openPage(request));
  else if (FILES.includes(url.pathname)) event.respondWith(openFile(request, url.pathname));
});

// ===========================================================================
//  THE SERVICE WORKER
//  -------------------------------------------------------------------------
//  This small file is what turns a web page into something you can install.
//  It sits between the page and the internet and gets asked about every
//  request the page makes, so it can answer from a copy it saved earlier.
//
//  Two rules, and the difference between them matters:
//
//    the page itself  -> try the internet first, fall back to the saved copy
//    everything else  -> use the saved copy first, it never changes
//
//  Most tutorials save the page too, and then you push a change, reload, and
//  see the old version, and spend an hour wondering what you broke. Asking
//  the internet first about the page is what stops that happening.
// ===========================================================================

const VERSION = 'switchboard-v1';

// Enough to open and show something with no internet at all.
const SHELL = [
  './',
  'index.html',
  'bots.js',
  'manifest.webmanifest',
  'icon.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

// Throw away caches from older versions, or they pile up forever.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => n !== VERSION).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Anything on another website is a tool doing its job, or Google answering
  // a question. None of that should be saved. An old weather report is worse
  // than no weather report.
  if (url.origin !== self.location.origin) return;

  // The page: internet first.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          caches.open(VERSION).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
    );
    return;
  }

  // Our own files: saved copy first.
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
      return res;
    }))
  );
});

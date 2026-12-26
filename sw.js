// ===========================================================================
//  THE SERVICE WORKER
//  -------------------------------------------------------------------------
//  This small file is what turns a web page into something you can install.
//  It sits between the page and the internet and gets asked about every
//  request the page makes, so it can answer from a copy it saved earlier.
//
//  The old version saved our own files first and only asked the internet
//  about the HTML page. That meant a phone could keep yesterday's bots.js
//  after a push, and the only fix was uninstalling the app. Now every file
//  from this site is asked of the internet first, and the saved copy is only
//  used when there is no signal.
// ===========================================================================

const VERSION = 'switchboard-v2';

const SHELL = [
  './',
  'index.html',
  'styles.css',
  'app.js',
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

  // Anything on another website is a tool doing its job, or the model
  // answering. None of that should be saved. An old weather report is worse
  // than no weather report.
  if (url.origin !== self.location.origin) return;

  // Internet first, saved copy if the phone is offline.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});

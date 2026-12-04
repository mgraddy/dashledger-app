// Keeps a copy of the page on the phone, so the home screen app opens even when GitHub is slow to answer.
// Network first: a fresh copy when it comes within 3 seconds, else the saved one. Your numbers are not cached here:
// they come from the Apps Script, which is on another site and is left alone.
var CACHE = 'dashledger-shell-v13';
var SHELL = ['./index.html', './manifest.webmanifest', './rings-180.png', './rings-192.png', './rings-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  var page = req.mode === 'navigate';
  var key = page ? './index.html' : req;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    var cached = cache.match(key);
    var net = fetch(page ? './index.html' : req, page ? { cache: 'no-store' } : undefined).then(function (res) {
      if (res && res.ok) cache.put(key, res.clone());
      return res;
    });
    return new Promise(function (resolve, reject) {
      var done = false;
      function use(res) { if (!done && res) { done = true; resolve(res); return true; } return false; }
      var timer = setTimeout(function () { cached.then(use); }, 3000);
      net.then(function (res) { clearTimeout(timer); if (res.ok || !page) use(res); else cached.then(function (c) { use(c) || use(res); }); },
        function (err) { clearTimeout(timer); cached.then(function (c) { if (!use(c) && !done) { done = true; reject(err); } }); });
    });
  }));
});

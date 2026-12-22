// Keep the dashboard shell available offline. Sheet responses and credentials are not cached here.
var PREFIX = 'dashledger-shell-';
var CACHE = PREFIX + 'v24';
var SHELL = ['./index.html', './manifest.webmanifest', './tripsift-180.png', './tripsift-192.png', './tripsift-512.png'];
var ROOT = new URL('./', self.location.href);
var PAGE = new URL(SHELL[0], ROOT);
var ASSETS = SHELL.slice(1).map(function (name) { return new URL(name, ROOT).pathname; });

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (name) { return new Request(new URL(name, ROOT), { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf(PREFIX) === 0 && k !== CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== ROOT.origin) return;
  var page = req.mode === 'navigate' && (url.pathname === ROOT.pathname || url.pathname === PAGE.pathname);
  if (!page && ASSETS.indexOf(url.pathname) < 0) return;

  var key = page ? PAGE.href : new URL(url.pathname, ROOT).href;
  var cache = caches.open(CACHE).catch(function () { return null; });
  var cached = cache.then(function (c) { return c && c.match(key); }).catch(function () { return null; });
  // Forward the actual URL, including refresh queries. Do not let the HTTP cache mask a newer shell.
  var network = fetch(req, page ? { cache: 'no-store' } : undefined).then(function (res) {
    var copy = res.ok ? res.clone() : null;
    return { response: res, written: copy ? cache.then(function (c) { return c && c.put(key, copy); }) : null };
  });
  // When we show a saved copy after 3 seconds, still save a late success for the next launch.
  e.waitUntil(network.then(function (next) { return next.written; }).catch(function () {}));
  e.respondWith(new Promise(function (resolve, reject) {
    var done = false;
    function use(res) { if (!done && res) { done = true; clearTimeout(timer); resolve(res); } }
    var timer = setTimeout(function () { cached.then(use); }, 3000);
    network.then(function (next) {
      if (next.response.ok) return use(next.response);
      cached.then(function (old) { use(old || next.response); });
    }, function (err) {
      cached.then(function (old) {
        if (old) use(old);
        else if (!done) { done = true; clearTimeout(timer); reject(err); }
      });
    });
  }));
});

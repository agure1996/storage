/* nlsync.js: keeps this browser's storage in step with the nederlands-api backend, when it is running.
   - Every page: whenever a page saves a key, it is sent to PUT /api/sync/{key} (debounced).
   - The home page (top window): on open, sends everything up, then loads the merged result back.
   Without the backend (file:// or serve.py) this does nothing, and the pages work as before.
   Remove this file once the pages talk to the API directly. */
(function () {
  if (location.protocol === "file:") return;
  var NEVER = { "gesprek.key": 1 };          // the API key never leaves the browser
  var KEY_FORMAT = /^[a-z]+(\.[A-Za-z0-9-]+)+$/;
  var store = window.localStorage, proto = Storage.prototype, origSet = proto.setItem;
  function realSet(k, v) { origSet.call(store, k, v); }
  var online = null, waiting = {}, timers = {};

  function syncable(k) { return KEY_FORMAT.test(k) && !NEVER[k]; }
  function send(k) {
    var v = store.getItem(k); if (v == null) return Promise.resolve();
    return fetch("/api/sync/" + encodeURIComponent(k), { method: "PUT", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: v })
      .then(function (r) { if (!r.ok && r.status !== 400) throw 0; }).catch(function () { online = false; });
  }
  function schedule(k) {
    if (!syncable(k)) return;
    if (online === false) return;
    if (online === null) { waiting[k] = 1; return; }
    clearTimeout(timers[k]); timers[k] = setTimeout(function () { send(k); }, 800);
  }
  // Patch the prototype: assigning localStorage.setItem directly would store an item called "setItem".
  proto.setItem = function (k, v) { origSet.call(this, k, v); if (this === store) schedule(String(k)); };

  var check = fetch("/api/sync/snapshot", { method: "HEAD", cache: "no-store" })
    .then(function (r) { online = r.ok; }, function () { online = false; })
    .then(function () { if (online) Object.keys(waiting).forEach(schedule); waiting = {}; });

  window.NLSync = { ready: check, isOnline: function () { return online === true; } };

  // Home page only: push everything, then pull the merged copy (server merges words by newest, de-duplicates answers).
  if (window.top !== window) return;
  window.NLSync.ready = check.then(function () {
    if (!online) return false;
    var keys = []; for (var i = 0; i < store.length; i++) { var k = store.key(i); if (syncable(k)) keys.push(k); }
    return Promise.all(keys.map(send))
      .then(function () { return fetch("/api/sync/snapshot", { cache: "no-store" }); })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (snap) {
        if (!snap) return false;
        Object.keys(snap).forEach(function (k) { if (syncable(k) && typeof snap[k] === "string") realSet(k, snap[k]); });
        window.dispatchEvent(new Event("nlsync:loaded"));
        return true;
      })
      .catch(function () { return false; });
  });
})();

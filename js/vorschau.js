/* mutterle – Vorschau für die Zentrale
 * Nur aktiv mit ?vorschau=… in der Adresse. Dann arbeitet die Seite mit einer Kopie des Speichers im Arbeitsspeicher:
 * nichts wird auf dem Gerät gespeichert, nichts an den Server geschickt. Ohne den Zusatz passiert hier gar nichts.
 */
(function () {
  var q = null; try { q = new URLSearchParams(location.search).get('vorschau'); } catch (e) { }
  if (!q || !/^[a-z]{2,20}$/.test(q)) return;
  window.__vorschau = q;
  var m = {}, echt = null;
  try { echt = window.localStorage; } catch (e) { }
  try { if (q !== 'erstes' && echt) for (var i = 0; i < echt.length; i++) { var k = echt.key(i); if (k) m[k] = echt.getItem(k); } } catch (e) { }
  m['mut_reset'] = '2026-12-03h'; m['mut_testmodus'] = '1';
  if (q === 'erstes') { try { var z = echt && echt.getItem('mutz_k'); if (z) m['mutz_k'] = z; } catch (e) { } }
  var F = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem: function (k, v) { m[k] = String(v); },
    removeItem: function (k) { delete m[k]; },
    clear: function () { m = {}; },
    key: function (i) { var o = Object.keys(m); return i < o.length ? o[i] : null; }
  };
  var st = new Proxy({}, {
    get: function (t, p) { if (p === 'length') return Object.keys(m).length; if (F[p]) return F[p]; return Object.prototype.hasOwnProperty.call(m, p) ? m[p] : undefined; },
    set: function (t, p, v) { m[p] = String(v); return true; },
    has: function (t, p) { return Object.prototype.hasOwnProperty.call(m, p); },
    deleteProperty: function (t, p) { delete m[p]; return true; },
    ownKeys: function () { return Object.keys(m); },
    getOwnPropertyDescriptor: function (t, p) { return Object.prototype.hasOwnProperty.call(m, p) ? { value: m[p], enumerable: true, configurable: true, writable: true } : undefined; }
  });
  try { Object.defineProperty(window, 'localStorage', { value: st, configurable: true }); } catch (e) { }
  try { Object.defineProperty(window, 'sessionStorage', { value: st, configurable: true }); } catch (e) { }
  var f = window.fetch;
  window.fetch = function (u, o) {
    if (o && o.method && String(o.method).toUpperCase() !== 'GET') return Promise.resolve(new Response('{"ok":false,"vorschau":true}', { headers: { 'Content-Type': 'application/json' } }));
    return f.apply(this, arguments);
  };
  try { navigator.sendBeacon = function () { return true; }; } catch (e) { }
  try { navigator.vibrate = function () { return true; }; } catch (e) { }
  try { if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.reject(new Error('vorschau')); }; } catch (e) { }
})();

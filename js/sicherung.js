/* mutterle – Spielstand-Sicherung
 * Legt den Spielstand unter der Karten-Nummer auf dem Server ab und holt ihn auf einem leeren Gerät von selbst zurück.
 * Wird von paul.html (Spiel) und app.html (App) eingebunden. Keine Anzeige, kein Knopf.
 */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbzRHcOCiOaNsd4HxSnQcgHTMPQeF5cUkjLBkvf5NH3n-FIWAsnU1z8e75mYw9braGl5rg/exec';
  var NEUSTART = '2026-12-03h';            // muss zum Neustart-Wert (mut_reset) auf allen Seiten passen
  try { var zn = +((JSON.parse(localStorage.getItem('mutz_k') || '{}') || {}).neustart) || 0, ln = +localStorage.getItem('mut_neu_lokal') || 0; if (zn) NEUSTART += '|' + zn; if (ln) NEUSTART += '|' + ln; } catch (e) { }   // nach einem Neustart keine alten Stände zurückholen
  var AUS = /^mut_(reset|pass_id|geraet|testmodus|qual|app_|stempel_test|bar_|konto|stamm$)/;
  var ALLE = 90 * 1000;                     // so oft wird höchstens gesichert, wenn sich etwas geändert hat

  function lies(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function schreib(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function zahl(k) { return +lies(k) || 0; }
  function json(k, d) { try { var v = JSON.parse(lies(k)); return v == null ? d : v; } catch (e) { return d; } }
  function anzahl(k) { var v = json(k, []); return Array.isArray(v) ? v.length : 0; }
  function testmodus() { return lies('mut_testmodus') === '1'; }
  function geraet() { var g = lies('mut_geraet'); if (!g) { g = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); schreib('mut_geraet', g); } return g; }

  // Fortschritt: eine Zahl, die beim Spielen nur wächst. Der höhere Stand gewinnt.
  function fortschritt() {
    var t = json('mut_tage', {}), g = json('mut_garten3', {}), f = 0;
    f += (t && t.n || 0) * 100000;
    f += lies('mut_intro_fertig') ? 20000 : 0;
    f += lies('mut_garderobe') ? 4000 : 0;
    f += lies('mut_mal_offen') ? 4000 : 0;
    f += lies('mut_garten_offen') ? 2000 : 0;
    f += zahl('mut_schichten') * 300 + zahl('mut_barista') * 10 + zahl('mut_kaffee_n');
    f += ((g && g.ernte) || 0) * 5;
    f += (anzahl('mut_sorten') + anzahl('mut_bohnen') + anzahl('mut_kleider') + anzahl('mut_funde')) * 50 + anzahl('mut_flaschen') * 10;
    var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('mut_') === 0 && !AUS.test(k)) n++; } } catch (e) { }
    return f + n;
  }
  function sammeln() {
    var o = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('mut_') === 0 && !AUS.test(k)) o[k] = localStorage.getItem(k); } } catch (e) { }
    return o;
  }
  function packen(text) {
    if (!window.CompressionStream) return Promise.resolve('j:' + text);
    try {
      var s = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
      return new Response(s).arrayBuffer().then(function (buf) {
        var b = new Uint8Array(buf), bin = '', step = 0x8000;
        for (var i = 0; i < b.length; i += step) bin += String.fromCharCode.apply(null, b.subarray(i, i + step));
        return 'g:' + btoa(bin);
      }).catch(function () { return 'j:' + text; });
    } catch (e) { return Promise.resolve('j:' + text); }
  }
  function auspacken(x) {
    x = String(x || '');
    if (x.indexOf('j:') === 0) return Promise.resolve(x.slice(2));
    if (x.indexOf('g:') !== 0 || !window.DecompressionStream) return Promise.reject('format');
    var bin = atob(x.slice(2)), b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    var s = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(s).text();
  }
  function post(o, nebenbei) {
    var body = JSON.stringify(o), opt = { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow' };
    if (nebenbei && body.length < 60000) opt.keepalive = true;
    return fetch(API, opt).then(function (r) { return r.json(); });
  }
  function passId() {
    var id = lies('mut_pass_id');
    if (!id) { try { var m = location.hash.match(/k=([^&]+)/); if (m) { id = decodeURIComponent(m[1]); schreib('mut_pass_id', id); } } catch (e) { } }
    return id || '';
  }
  var _neu = null;
  function passSicher() {
    var id = passId(); if (id) return Promise.resolve(id);
    if (_neu) return _neu;
    _neu = post({ aktion: 'pass_neu', geraet: geraet() }).then(function (r) {
      if (r && r.ok && r.id) { if (!lies('mut_pass_id')) schreib('mut_pass_id', r.id); return lies('mut_pass_id'); }
      _neu = null; return '';
    }).catch(function () { _neu = null; return ''; });
    return _neu;
  }

  /* ---- Zurückholen ---- */
  var geprueft = false, serverKann = false;
  function pruefen() {
    if (testmodus()) { geprueft = true; return Promise.resolve(false); }
    var id = passId();
    if (!id) {
      return fetch(API + '?format=json&a=stand&id=000000000000000000', { credentials: 'omit', redirect: 'follow' }).then(function (r) { return r.json(); })
        .then(function (s) { if (s && s.ok && ('leer' in s || 'stand' in s)) serverKann = true; }).catch(function () { }).then(function () { geprueft = true; return false; });
    }
    var hier = fortschritt();
    return fetch(API + '?format=json&a=stand&id=' + encodeURIComponent(id), { credentials: 'omit', redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (s) {
        if (s && s.ok && ('leer' in s || 'stand' in s)) serverKann = true;   // erst sichern, wenn der Server die Sicherung kennt
        if (!s || !s.ok || s.leer || !s.stand || s.r !== NEUSTART || !(s.f > hier)) return false;
        return auspacken(s.stand).then(function (text) {
          var o = JSON.parse(text); if (!o || typeof o !== 'object') return false;
          try {
            var weg = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('mut_') === 0 && !AUS.test(k)) weg.push(k); }
            weg.forEach(function (k) { localStorage.removeItem(k); });
            Object.keys(o).forEach(function (k) { if (k.indexOf('mut_') === 0 && !AUS.test(k)) localStorage.setItem(k, o[k]); });
            if (s.id && s.id !== id) schreib('mut_pass_id', s.id);
          } catch (e) { return false; }
          letzterText = JSON.stringify(sammeln());
          return true;
        });
      })
      .catch(function () { return false; })
      .then(function (x) { geprueft = true; return x; });
  }

  /* ---- Sichern ---- */
  var letzterText = '', letzteZeit = 0, laeuft = false;
  function sichern(nebenbei) {
    if (!geprueft || !serverKann || laeuft || testmodus()) return Promise.resolve(false);
    var f = fortschritt(); if (f < 1000) return Promise.resolve(false);   // noch nichts Nennenswertes gespielt
    var text = JSON.stringify(sammeln());
    if (text === letzterText) return Promise.resolve(false);
    if (!nebenbei && Date.now() - letzteZeit < ALLE) return Promise.resolve(false);
    laeuft = true;
    return passSicher().then(function (id) {
      if (!id) return false;
      return packen(text).then(function (stand) {
        return post({ aktion: 'stand', pass: id, f: f, r: NEUSTART, stand: stand, geraet: geraet(), jetzt: nebenbei ? 1 : 0 }, nebenbei);
      }).then(function (r) {
        if (r && r.ok && !r.spaeter) { letzterText = text; letzteZeit = Date.now(); }
        return !!(r && r.ok);
      });
    }).catch(function () { return false; }).then(function (x) { laeuft = false; return x; });
  }

  var bereit = pruefen();
  window.mutSicherung = {
    bereit: bereit,                       // Promise: true, wenn ein Stand vom Server übernommen wurde
    jetzt: function () { return sichern(true); },
    fortschritt: fortschritt,
    passSicher: passSicher,
    neuPruefen: function () { letzterText = ''; letzteZeit = 0; return pruefen(); }   // nach Anmelden: Karte gewechselt
  };
  // Im Spiel regelmäßig sichern; in der App nur prüfen
  if (/paul\.html/.test(location.pathname) || window.MUT_SICHERN) {
    setInterval(function () { sichern(false); }, 30 * 1000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') sichern(true); });
    window.addEventListener('pagehide', function () { sichern(true); });
  }
})();

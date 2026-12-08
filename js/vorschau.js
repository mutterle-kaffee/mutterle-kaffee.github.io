/* mutterle – Vorschau für die Zentrale
 * Nur aktiv mit ?vorschau=… in der Adresse. Dann arbeitet die Seite mit einem Speicher im Arbeitsspeicher:
 * nichts wird auf dem Gerät gespeichert, nichts an den Server geschickt. Ohne den Zusatz passiert hier gar nichts.
 *   vorschau = welche Ansicht (z. B. karte, pinnwand, e_laden)
 *   wer      = du | neu | erstes | wieder | stamm | spielst | voll   (gespielter Gast; „du“ = eigener Stand)
 *   cafe     = echt (wie gerade eingestellt) | offen | pause | zu
 * Entwürfe aus der Zentrale kommen über window.parent.__vorschauK (gleiche Seite) und überschreiben die Einstellungen.
 */
(function () {
  var P = null; try { P = new URLSearchParams(location.search); } catch (e) { return; }
  var q = P.get('vorschau');
  if (!q || !/^[a-z_0-9]{2,24}$/.test(q)) return;
  var wer = P.get('wer') || 'du'; if (!/^(du|neu|erstes|wieder|stamm|spielst|voll)$/.test(wer)) wer = 'du';
  var cafe = P.get('cafe'); if (!/^(echt|offen|pause|zu)$/.test(cafe || '')) cafe = 'echt';
  window.__vorschau = q;
  // Die meisten Gäste kommen mit dem iPhone: die Vorschau tut so, als wäre es eins (z. B. für den App-Hinweis)
  try { Object.defineProperty(navigator, 'userAgent', { get: function () { return 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'; } }); } catch (e) { } window.__vwer = wer; window.__vcafe = cafe;
  var m = {}, echt = null;
  try { echt = window.localStorage; } catch (e) { }
  var ech = function (k) { try { return echt ? echt.getItem(k) : null; } catch (e) { return null; } };
  if (wer === 'du') { try { for (var i = 0; i < echt.length; i++) { var k = echt.key(i); if (k) m[k] = echt.getItem(k); } } catch (e) { } }
  var heute = (function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  var ddmm = function (n) { var d = new Date(Date.now() + n * 864e5); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.'; };
  var J = JSON.stringify;
  // Gespielte Gäste: so sieht der Speicher bei ihnen ungefähr aus
  var ERF = { mut_szene: '1', mut_paul_tour: '1', mut_schichten: '5', mut_garten_offen: '1', mut_garderobe: '1', mut_intro_fertig: '1', mut_mal_offen: '1', mut_vasen_tut: '1', mut_gard_intro: '1', mut_schicht_fertig: '3' };
  var setz = function (o) { for (var k in o) m[k] = o[k]; };
  if (wer !== 'du' && wer !== 'neu') { m.mut_pass_id = 'VORSCHAU'; m.mut_app_ohne = '1'; }
  if (wer === 'wieder' || wer === 'spielst') {
    setz(ERF); setz({ mut_willk: '1', mut_tage: J({ n: 6, d: heute, f: 3 }), mut_paul_beste: J([{ p: 14, h: 2, k: 3, d: '1.12.' }, { p: 11, h: 1, k: 0, d: '28.11.' }]), mut_taten: '4', mut_paul_name: 'Lena' });
  }
  if (wer === 'stamm' || wer === 'voll') {
    setz(ERF); setz({ mut_willk: '1', mut_tage: J({ n: 24, d: heute, f: 9 }), mut_paul_beste: J([{ p: 31, h: 6, k: 5, d: '5.12.' }, { p: 27, h: 4, k: 4, d: '2.12.' }]), mut_taten: '18', mut_paul_name: 'Kaffeeliebhaberin Charlotte', mut_profi: '1', mut_neu_ges: '[]' });
  }
  // Vorschau zeigt immer den Blick im Browser (nicht die installierte App), sonst fehlt z. B. der App-Hinweis
  try { var mm = window.matchMedia; window.matchMedia = function (qq) { if (/display-mode/.test(String(qq))) return { matches: false, media: qq, addListener: function () { }, removeListener: function () { }, addEventListener: function () { }, removeEventListener: function () { }, onchange: null }; return mm.call(window, qq); }; } catch (e) { }
  try { Object.defineProperty(navigator, 'standalone', { get: function () { return false; } }); } catch (e) { }
  delete m.mutz_msg;
  // Einstellungen: echter Stand + Entwurf aus der Zentrale + Café zu/offen
  var K = {}; try { K = JSON.parse(ech('mutz_k') || '{}') || {}; } catch (e) { K = {}; }
  var entwurf = null; try { entwurf = window.parent && window.parent !== window && window.parent.__vorschauK; } catch (e) { }
  var misch = function (k) { var o = {}, x; for (x in k) o[x] = k[x]; if (entwurf) for (x in entwurf) o[x] = entwurf[x]; if (q === 'a_nachricht') { var t = o.msg_text, ok = typeof t === 'string' && t.trim() && !(o.msg_bis && heute > o.msg_bis); if (!ok) { o.msg_text = 'Beispiel: So sieht eine Nachricht an alle aus'; o.msg_bis = ''; } o.msg_wo = 'beide'; } if (cafe === 'zu') { o.zu_bis = heute; if (!o.zu_text) o.zu_text = 'Heute geschlossen'; } else if (cafe === 'pause') { o.pause = true; o.zu_bis = ''; } else if (cafe === 'offen') { o.pause = false; o.zu_bis = ''; var tg = Array.isArray(o.tage) ? o.tage.slice() : [3, 4, 5, 6, 0], wd = new Date().getDay(); if (tg.indexOf(wd) < 0) tg.push(wd); o.tage = tg; } return o; };
  m.mutz_k = J(misch(K));
  // „Café offen“: liegt die echte Uhrzeit außerhalb der Öffnungszeit, tut die Vorschau so, als wäre es heute mitten am Tag
  if (cafe === 'offen') { try { var kk = JSON.parse(m.mutz_k), von = Math.min(14, Math.max(5, Number(kk.von) || 9)), bis = Math.max(von + 1, Math.min(23, Number(kk.bis) || 17)), D0 = Date, jetzt = new D0(), h = jetzt.getHours() + jetzt.getMinutes() / 60;
    if (h < von || h >= bis - 0.5) { var ziel = new D0(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate(), Math.min(bis - 1, von + 2), 15, 0), off = ziel.getTime() - jetzt.getTime();
      var DD = function () { var a = Array.prototype.slice.call(arguments); if (!(this instanceof DD)) return new D0(D0.now() + off).toString(); return a.length ? new (Function.prototype.bind.apply(D0, [null].concat(a)))() : new D0(D0.now() + off); };
      DD.prototype = D0.prototype; DD.now = function () { return D0.now() + off; }; DD.UTC = D0.UTC; DD.parse = D0.parse; window.Date = DD; } } catch (e) { } }
  m.mut_reset = '2026-12-03h'; m.mut_testmodus = '1';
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
  // Gespielte Karte (für alle außer „du“ und „neu“)
  var kz = function (k, d, lo, hi) { try { var v = Math.round(Number(JSON.parse(m.mutz_k)[k])); return v >= lo && v <= hi ? v : d; } catch (e) { return d; } };
  var pass = function () {
    var S = { erstes: [], wieder: ['kaffee', 'kaffee', 'schicht', 'kaffee'], spielst: ['kaffee', 'kaffee', 'kaffee'], stamm: ['kaffee', 'kaffee', 'schicht', 'kaffee', 'kaffee', 'geheimnis', 'kaffee', 'kaffee'], voll: ['kaffee', 'kaffee', 'schicht', 'kaffee', 'kaffee', 'geheimnis', 'kaffee', 'kaffee', 'kaffee', 'kaffee'] }[wer] || [];
    if (window.__vpass) S = window.__vpass;
    var off = wer === 'spielst' ? [{ art: 'schicht', bis: ddmm(6), tage: 6 }] : [];
    if (window.__voff) off = window.__voff;
    return { ok: true, id: 'VORSCHAU', code: 'MUT-7K2P', karte: window.__vkarte || 1, mail: wer === 'stamm' || wer === 'voll' ? 'ch***@web.de' : '', stempel: S, offen: off, voll: S.length >= 10, kaffeeHeute: false,
      spielAufKarte: S.filter(function (a) { return a !== 'kaffee'; }).length, felder: 10, spielMax: kz('st_max', 2, 1, 4), tage: kz('st_tage', 7, 1, 30), wege: { schicht: false, geheim: false }, zielHeute: 12, heuteZiel: false, heuteBonus: false, naechste: 0, offenMax: 2, wg: '', wgGeloest: false };
  };
  window.__vorschauPass = pass;
  var antwort = function (o) { return Promise.resolve(new Response(J(o), { headers: { 'Content-Type': 'application/json' } })); };
  var f = window.fetch;
  window.fetch = function (u, o) {
    if (o && o.method && String(o.method).toUpperCase() !== 'GET') {
      var d = {}; try { d = JSON.parse(o.body || '{}'); } catch (e) { }
      // „Meine Karte starten“ beim neuen Gast: tut so, als wäre eine Karte angelegt worden (leere Karte)
      if (d.aktion === 'pass_neu') { wer = 'erstes'; window.__vwer = wer; m.mut_pass_id = 'VORSCHAU'; return antwort({ ok: true, id: 'VORSCHAU' }); }
      return antwort({ ok: false, vorschau: true, fehler: 'Nur Vorschau – hier wird nichts gespeichert.' });
    }
    var url = String(u && u.url || u || '');
    if (/[?&]a=pass&/.test(url) && wer !== 'du') return wer === 'neu' ? antwort({ ok: false, fehler: 'Pass nicht gefunden.' }) : antwort(pass());
    if (/[?&]a=konfig\b/.test(url)) return f.apply(this, arguments).then(function (r) { return r.json(); }).then(function (j) { if (j && j.k) j.k = misch(j.k); return new Response(J(j), { headers: { 'Content-Type': 'application/json' } }); });
    if (/[?&]a=paul&/.test(url) && (wer === 'stamm' || wer === 'voll')) return f.apply(this, arguments).then(function (r) { return r.json(); }).then(function (j) {
      try { var n = 'Kaffeeliebhaberin Charlotte'; ['s', 'h'].forEach(function (t) { var x = j.rang && j.rang[t]; if (!x) return; var T = (x.top || []).filter(function (e) { return e.name !== n; }); var w = t === 's' ? 31 : 18; var e = { n: 3, name: n, w: w, k: t === 's' ? 5 : 0 }; T.splice(2, 0, e); T.forEach(function (a, i) { a.n = i + 1; }); x.top = T.slice(0, 10); x.platz = 3; x.w = w; x.k = e.k; x.bis = 2; }); } catch (e) { }
      return new Response(J(j), { headers: { 'Content-Type': 'application/json' } }); });
    return f.apply(this, arguments);
  };
  try { document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return; var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; } if (u.origin !== location.origin || !/\.html$/.test(u.pathname)) return; if (/zentrale\.html$/.test(u.pathname)) { e.preventDefault(); return; } u.searchParams.set('vorschau', 'frei'); u.searchParams.set('wer', wer); u.searchParams.set('cafe', cafe); e.preventDefault(); location.href = u.toString(); }, true); } catch (e) { }
  try { navigator.sendBeacon = function () { return true; }; } catch (e) { }
  try { navigator.vibrate = function () { return true; }; } catch (e) { }
  try { if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.reject(new Error('vorschau')); }; } catch (e) { }
  // Ton aus: in der Zentrale soll nichts dudeln
  try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) { var Z = function () { var c = new AC(); try { c.suspend(); } catch (e) { } c.resume = function () { return Promise.resolve(); }; return c; }; window.AudioContext = Z; window.webkitAudioContext = Z; } } catch (e) { }
})();

/* mutterle – Karte sichern / Anmelden mit E-Mail-Code (kein Passwort)
 * Wird von app.html und paul.html eingebunden. Braucht js/sicherung.js davor.
 *   mutKonto.oeffnen({ art: 'sichern' | 'anmelden', notfall: function () {} })
 *   mutKonto.mail()  → gesicherte Adresse (gekürzt) oder ''
 */
(function () {
  // AN: false = Sichern/Anmelden per E-Mail ist noch aus („bald“). Erst mit Google-Geschäftskonto auf true setzen.
  var AN = false;
  if (!AN) { try { localStorage.removeItem('mut_konto'); } catch (e) { } }   // alte Anzeige „Gesichert mit …“ aufräumen
  var API = 'https://script.google.com/macros/s/AKfycbzRHcOCiOaNsd4HxSnQcgHTMPQeF5cUkjLBkvf5NH3n-FIWAsnU1z8e75mYw9braGl5rg/exec';
  function lies(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function schreib(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function geraet() { var g = lies('mut_geraet'); if (!g) { g = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); schreib('mut_geraet', g); } return g; }
  function post(d) {
    d.geraet = geraet();
    return fetch(API, { method: 'POST', body: JSON.stringify(d), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow' }).then(function (r) { return r.json(); });
  }
  function passId() { return window.mutSicherung ? mutSicherung.passSicher() : Promise.resolve(lies('mut_pass_id')); }

  var CSS = '.mk-dim{position:fixed;inset:0;z-index:100000;background:rgba(29,29,27,.6);display:flex;align-items:center;justify-content:center;padding:16px;touch-action:auto;user-select:text;-webkit-user-select:text;font-family:Archivo,Arial,sans-serif;color:#1d1d1b}' +
    '.mk{width:100%;max-width:360px;background:#fbf1ea;border:3px solid #1d1d1b;border-radius:22px;box-shadow:0 6px 0 #1d1d1b;padding:18px 16px 14px;text-align:center;animation:mkrein .4s cubic-bezier(.3,1.5,.5,1) both}' +
    '@keyframes mkrein{from{transform:translateY(30px) scale(.95);opacity:0}}' +
    '.mk .ik{width:74px;height:74px;border-radius:20px;background:#f3cc3b;border:3px solid #1d1d1b;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:36px;box-shadow:0 0 0 7px rgba(243,204,59,.35)}' +
    '.mk b.t{display:block;font:900 21px/1.12 Archivo,Arial,sans-serif;margin-top:12px}' +
    '.mk p{font:700 13.5px/1.4 Archivo,Arial,sans-serif;color:#55534d;margin:7px 0 12px}' +
    '.mk input{display:block;width:100%;box-sizing:border-box;font:800 17px Archivo,Arial,sans-serif;padding:11px 12px;border:3px solid #1d1d1b;border-radius:13px;background:#fff;color:#1d1d1b;text-transform:none;margin:0;user-select:text;-webkit-user-select:text}' +
    '.mk input.code{font:900 30px Archivo,Arial,sans-serif;letter-spacing:.32em;text-align:center;padding:9px 0 9px .32em}' +
    '.mk .vt{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:10px 0 2px}.mk .vt span{font:800 12px Archivo,Arial,sans-serif;background:#e4f1e7;color:#235c37;border-radius:99px;padding:4px 10px}' +
    '.mk .f{color:#c93327;font:800 13px Archivo,Arial,sans-serif;min-height:18px;margin:8px 2px 2px}' +
    '.mk .b{display:block;width:100%;background:#f3cc3b;border:3px solid #1d1d1b;border-radius:16px;box-shadow:0 5px 0 #1d1d1b;padding:12px;font:900 18px Archivo,Arial,sans-serif;color:#1d1d1b;margin:6px 0 10px;cursor:pointer}' +
    '.mk .b:disabled{opacity:.6}' +
    '.mk .l{display:block;margin:4px auto 0;border:0;background:none;font:800 13px Archivo,Arial,sans-serif;color:#4a65b5;text-decoration:underline;cursor:pointer;padding:4px}' +
    '.mk .l.grau{color:#6b6257}.mk .l:disabled{color:#a9a196;text-decoration:none}' +
    '.mk small.h{display:block;font:700 12px/1.35 Archivo,Arial,sans-serif;color:#6b6257;margin-top:2px}';


  // In der App (nicht im Spiel): iPhone-Stil mit mutterle-Formen
  var IOS = !!document.getElementById('spielrahmen');
  var CSS_IOS = '.mk-dim.ios{background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);align-items:flex-end;padding:0}' +
    '.ios .mk{max-width:460px;background:#fff;border:0;border-radius:28px 28px 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.18);padding:10px 20px calc(16px + env(safe-area-inset-bottom));animation:mkhoch .38s cubic-bezier(.2,.9,.3,1) both}' +
    '@keyframes mkhoch{from{transform:translateY(100%)}}' +
    '.ios .mk:before{content:"";display:block;width:38px;height:5px;border-radius:3px;background:#d1d1d6;margin:0 auto 16px}' +
    '.ios .mk .ik{width:62px;height:62px;border-radius:18px;background:#eeebe3;border:0;box-shadow:none;font-size:29px}' +
    '.ios .mk b.t{font:800 23px/1.15 Archivo,Arial,sans-serif;margin-top:13px;letter-spacing:-.2px}' +
    '.ios .mk b.t .fm{width:.5em;height:.5em;margin-left:.22em;vertical-align:.06em}' +
    '.ios .mk p{font:500 15px/1.42 Archivo,Arial,sans-serif;color:#6c6c70;margin:7px 4px 16px}' +
    '.ios .mk p b{color:#1d1d1b!important}' +
    '.ios .mk input{border:0;background:#eeebe3;border-radius:14px;font:600 17px Archivo,Arial,sans-serif;padding:15px 14px}' +
    '.ios .mk input:focus{outline:none;box-shadow:0 0 0 2px #a0bccf}' +
    '.ios .mk input.code{font:800 30px Archivo,Arial,sans-serif;letter-spacing:.32em;padding:12px 0 12px .32em}' +
    '.ios .mk .vt span{background:#e3f8e8;color:#11612a;font:600 12.5px Archivo,Arial,sans-serif}' +
    '.ios .mk .b{background:#f3cc3b;border:0;box-shadow:none;border-radius:99px;font:700 17px Archivo,Arial,sans-serif;padding:15px;margin:8px 0 6px}' +
    '.ios .mk .l{text-decoration:none;color:#0a6cff;font:600 15px Archivo,Arial,sans-serif;padding:9px 4px}' +
    '.ios .mk .l.grau{color:#8a8a8e}.ios .mk .l:disabled{color:#c7c7cc}' +
    '.ios .mk small.h{font:500 13px/1.35 Archivo,Arial,sans-serif;color:#8a8a8e}' +
    '.ios .mk .nc{display:flex;align-items:center;gap:10px;background:#eeebe3;border-radius:16px;padding:12px 12px 12px 16px;text-align:left;margin:0 0 6px}' +
    '.ios .mk .nc small{display:block;font:600 11px Archivo,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#8a8a8e}' +
    '.ios .mk .nc b{display:block;font:800 26px Archivo,Arial,sans-serif;letter-spacing:.06em}' +
    '.ios .mk .nc button{margin-left:auto;border:0;background:#fff;border-radius:99px;padding:9px 14px;font:700 14px Archivo,Arial,sans-serif;color:#0a6cff;cursor:pointer}';
  var FORM = '<svg class="fm" viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="10" width="36" height="20" fill="#a0bccf"/></svg>';
  function titel(t) { return '<b class="t">' + t + (IOS ? FORM : '') + '</b>'; }
  var dim = null, art = 'sichern', mail = '', opt = {}, uhr = 0;
  function zu() { clearInterval(uhr); if (dim) { dim.remove(); dim = null; } }
  function rahmen(html) {
    if (!document.getElementById('mkcss')) { var st = document.createElement('style'); st.id = 'mkcss'; st.textContent = CSS + CSS_IOS; document.head.appendChild(st); }
    if (!dim) {
      dim = document.createElement('div'); dim.className = 'mk-dim' + (IOS ? ' ios' : '');
      ['keydown', 'keyup', 'pointerdown', 'touchstart', 'touchmove', 'wheel'].forEach(function (t) { dim.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      dim.addEventListener('click', function (e) { if (e.target === dim) zu(); });
      document.body.appendChild(dim);
    }
    dim.innerHTML = '<div class="mk" role="dialog" aria-modal="true">' + html + '</div>';
    return function (s) { return dim.querySelector(s); };
  }

  function schritt1() {
    var s = art === 'sichern';
    var q = rahmen('<div class="ik">' + (s ? '🔒' : '👋') + '</div>' +
      titel(s ? 'Karte sichern' : 'Anmelden') +
      '<p>' + (s ? 'Mit deiner E-Mail sind Stempel und Spielstand sicher – auch bei einem neuen Handy.' : 'Gib die E-Mail ein, mit der du deine Karte gesichert hast. Wir schicken dir einen Code.') + '</p>' +
      '<input type="email" id="mkm" placeholder="deine@email.de" autocomplete="email" inputmode="email" value="' + esc(mail) + '">' +
      '<div class="vt"><span>✓ Kein Passwort</span><span>✓ Keine Werbung</span></div>' +
      '<div class="f" id="mkf"></div>' +
      '<button class="b" id="mkok">Code schicken</button>' +
      '<button class="l" id="mkart">' + (s ? 'Schon eine Karte? Anmelden' : 'Noch keine gesicherte Karte? Karte sichern') + '</button>' +
      (!s && opt.notfall ? '<button class="l grau" id="mknot">Mit Notfall-Code holen</button>' : '') +
      '<button class="l grau" id="mkzu">' + (s ? 'Später' : 'Abbrechen') + '</button>');
    var ein = q('#mkm');
    q('#mkart').onclick = function () { mail = ein.value.trim(); art = s ? 'anmelden' : 'sichern'; schritt1(); };
    q('#mkzu').onclick = zu;
    if (q('#mknot')) q('#mknot').onclick = function () { zu(); opt.notfall(); };
    var los = function () {
      var m = ein.value.trim().toLowerCase(), f = q('#mkf'), b = q('#mkok');
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(m)) { f.textContent = 'Bitte eine gültige E-Mail-Adresse.'; return; }
      f.textContent = ''; b.disabled = true; b.textContent = 'Einen Moment …';
      post({ aktion: 'konto_code', mail: m }).then(function (r) {
        if (!r || !r.ok) throw (r && r.fehler) || 'Hat nicht geklappt – bitte nochmal.';
        mail = m; schritt2();
      }).catch(function (e) { f.textContent = typeof e === 'string' ? e : 'Keine Verbindung – bitte nochmal.'; b.disabled = false; b.textContent = 'Code schicken'; });
    };
    q('#mkok').onclick = los;
    ein.onkeydown = function (e) { if (e.key === 'Enter') los(); };
    setTimeout(function () { try { ein.focus(); } catch (e) { } }, 250);
  }

  function schritt2() {
    var q = rahmen('<div class="ik">📬</div>' +
      titel('Schau in dein Postfach') +
      '<p>Wir haben dir einen 6-stelligen Code an <b style="color:#1d1d1b">' + esc(mail) + '</b> geschickt.</p>' +
      '<input class="code" id="mkc" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······">' +
      '<div class="f" id="mkf"></div>' +
      '<button class="b" id="mkok">Bestätigen</button>' +
      '<small class="h">Keine Mail da? Schau auch im Spam-Ordner.</small>' +
      '<button class="l" id="mkneu" disabled>Nochmal schicken</button>' +
      '<button class="l grau" id="mkand">Andere Adresse</button>');
    var ein = q('#mkc'), neu = q('#mkneu'), warte = 40;
    clearInterval(uhr);
    var tick = function () { if (!dim) return clearInterval(uhr); warte--; if (warte > 0) { neu.disabled = true; neu.textContent = 'Nochmal schicken (' + warte + ' s)'; } else { clearInterval(uhr); neu.disabled = false; neu.textContent = 'Nochmal schicken'; } };
    uhr = setInterval(tick, 1000); tick();
    neu.onclick = function () {
      neu.disabled = true; q('#mkf').textContent = '';
      post({ aktion: 'konto_code', mail: mail }).then(function (r) { if (!r || !r.ok) throw (r && r.fehler) || 'Hat nicht geklappt.'; q('#mkf').style.color = '#235c37'; q('#mkf').textContent = 'Neuer Code ist unterwegs.'; warte = 41; uhr = setInterval(tick, 1000); tick(); })
        .catch(function (e) { q('#mkf').style.color = ''; q('#mkf').textContent = typeof e === 'string' ? e : 'Keine Verbindung.'; neu.disabled = false; });
    };
    q('#mkand').onclick = function () { clearInterval(uhr); schritt1(); };
    var laeuft = false;
    var los = function () {
      var c = ein.value.replace(/\D/g, ''), f = q('#mkf'), b = q('#mkok');
      if (c.length !== 6) { f.style.color = ''; f.textContent = 'Bitte die 6 Ziffern aus der Mail eingeben.'; return; }
      if (laeuft) return; laeuft = true; f.textContent = ''; b.disabled = true; b.textContent = 'Prüfe …';
      passId().then(function (id) { return post({ aktion: 'konto_ok', mail: mail, code: c, pass: id || '' }); }).then(function (r) {
        if (!r || !r.ok) throw (r && r.fehler) || 'Hat nicht geklappt – bitte nochmal.';
        fertig(r);
      }).catch(function (e) { laeuft = false; f.style.color = ''; f.textContent = typeof e === 'string' ? e : 'Keine Verbindung – bitte nochmal.'; b.disabled = false; b.textContent = 'Bestätigen'; });
    };
    q('#mkok').onclick = los;
    ein.oninput = function () { ein.value = ein.value.replace(/\D/g, '').slice(0, 6); if (ein.value.length === 6) los(); };
    ein.onkeydown = function (e) { if (e.key === 'Enter') los(); };
    setTimeout(function () { try { ein.focus(); } catch (e) { } }, 250);
  }

  function fertig(r) {
    clearInterval(uhr);
    var alt = lies('mut_pass_id'), wechsel = r.id && r.id !== alt;
    if (r.id) schreib('mut_pass_id', r.id);
    schreib('mut_konto', r.mail || '');
    var t, p;
    if (r.art === 'zurueck') { t = 'Willkommen zurück! 👋'; p = 'Deine Karte und dein Spielstand sind wieder da.'; }
    else if (r.art === 'schon') { t = 'Alles da ✓'; p = 'Diese Karte ist schon mit <b style="color:#1d1d1b">' + esc(r.mail) + '</b> gesichert.'; }
    else { t = 'Gesichert! ✓'; p = 'Deine Karte hängt jetzt an <b style="color:#1d1d1b">' + esc(r.mail) + '</b>. Neues Handy? Einfach dort anmelden – fertig.'; }
    var q = rahmen('<div class="ik">' + (r.art === 'zurueck' ? '🎉' : '✅') + '</div>' + titel(t) + '<p>' + p + '</p><button class="b" id="mkok">Weiter</button>');
    // Spielstand: höherer Stand gewinnt (Server oder dieses Gerät)
    var sync = window.mutSicherung && mutSicherung.neuPruefen ? mutSicherung.neuPruefen() : Promise.resolve(false);
    q('#mkok').onclick = function () {
      var b = q('#mkok'); b.disabled = true; b.textContent = 'Einen Moment …';
      sync.then(function (neu) {
        return (neu || !window.mutSicherung ? Promise.resolve() : mutSicherung.jetzt()).then(function () {
          zu();
          if (neu || wechsel) { location.reload(); return; }
          if (opt.fertig) opt.fertig(r);
        });
      });
    };
  }

  // Solange AUS: freundlicher Hinweis mit dem Notfall-Code statt E-Mail-Eingabe
  function bald() {
    var q = rahmen('<div class="ik"' + (IOS ? '' : ' style="background:#fffdf6"') + '>🔒</div>' + titel('Kommt bald') +
      '<p>Bald sicherst du deine Karte mit deiner E-Mail – ganz ohne Passwort. Bis dahin liegt sie hier auf deinem Handy. Für den Notfall:</p>' +
      (IOS ? '<div class="nc"><span><small>Dein Notfall-Code</small><b id="mknc">…</b></span><button id="mkcp" type="button">Kopieren</button></div><small class="h">Merk ihn dir oder schick ihn dir selbst.</small>'
        : '<div style="background:#fff;border:2.5px dashed #1d1d1b;border-radius:14px;padding:10px;margin:0 0 6px"><small class="h" style="font:800 11px Archivo,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;margin:0">Dein Notfall-Code</small><b id="mknc" style="font:900 26px Archivo,Arial,sans-serif;letter-spacing:.06em">…</b></div><small class="h">Mach am besten einen Screenshot.</small>') +
      '<button class="b" id="mkok" style="margin-top:12px">Alles klar</button>' +
      (opt.notfall ? '<button class="l" id="mknot">Karte von einem anderen Handy holen</button>' : ''));
    if (q('#mkcp')) q('#mkcp').onclick = function () { var c = (q('#mknc') || {}).textContent || '', b = q('#mkcp'); if (!/^MUT-/.test(c)) return; var ok = function () { b.textContent = 'Kopiert ✓'; setTimeout(function () { if (b.isConnected) b.textContent = 'Kopieren'; }, 1800); }; try { navigator.clipboard.writeText(c).then(ok, function () { }); } catch (e) { } };
    q('#mkok').onclick = zu;
    if (q('#mknot')) q('#mknot').onclick = function () { zu(); opt.notfall(); };
    passId().then(function (id) {
      if (!id) throw 0;
      return fetch(API + '?format=json&a=pass&id=' + encodeURIComponent(id), { credentials: 'omit', redirect: 'follow' }).then(function (r) { return r.json(); });
    }).then(function (s) { var e = dim && dim.querySelector('#mknc'); if (e) e.textContent = s && s.code ? s.code : '–'; })
      .catch(function () { var e = dim && dim.querySelector('#mknc'); if (e) e.textContent = 'gerade nicht erreichbar'; });
  }
  window.mutKonto = {
    an: AN,
    oeffnen: function (o) { opt = o || {}; if (!AN) { bald(); return; } art = opt.art === 'anmelden' ? 'anmelden' : 'sichern'; schritt1(); },
    mail: function () { return AN ? lies('mut_konto') : ''; }
  };
})();

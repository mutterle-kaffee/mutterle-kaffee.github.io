/* ===== Neue Story „Paul allein im Café“ – Gerüst (12.12.2026) =====
   Wird NUR geladen auf paul-test.html, nachdem man paul-test.html?story=1 aufgerufen hat.
   Ohne das läuft das Spiel exakt wie bisher (Schalter STORY_NEU im Spiel ist dann aus).

   Spielstand: Beim Einschalten wird der normale Spielstand gesichert (wie bei ?spielstand=neu),
   die Story startet frisch. Fortschritt der Story liegt in eigenen Schlüsseln (mut_story_*).
   Zurück: paul-test.html?story=0 (oder der Knopf unten) – holt den gesicherten Spielstand zurück.

   Andockstellen im Spiel (nur aktiv, wenn STORY_NEU an ist):
   - gartenOffen(), gardOffen(), malOffen()            → MUT_STORY.offen('garten'|'garderobe'|'gestalten')
   - Backstube, Kuhweide, Rösterei, Veranstaltungsraum: im Code an wie auf der normalen Testseite,
     gesperrt nur über Nebel + Sperre (wie in der Demo)  → MUT_STORY.zu(DEMO_ZU), live frei über zuFrei
   - kreisPflicht() (Kuchen aus der Backstube) und Postbote (Eier/Milch) richten sich nach der Story
   - hausTick                                          → MUT_STORY.tick(dt)
   - alte Story-Hinweise auf der Endkarte              → MUT_STORY.chip()
*/
(function(){
  'use strict';
  var K_KAP = 'mut_story_kapitel';   // Index des aktuellen Kapitels (0 = nichts freigeschaltet)
  var K_LOG = 'mut_story_log';       // gesehene Szenen / erledigte Schritte

  function lies(k, d){ try{ var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) }catch(e){ return d } }
  function schreib(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)) }catch(e){} }

  /* Bereiche, die freigeschaltet werden können.
     zu: Index in DEMO_ZU im Spiel (Nebel + Sperre), null = kein eigener Bereich (Funktion statt Raum) */
  var BEREICHE = {
    garten:         { name: 'Terrasse & Garten',   zu: 0 },
    giesskanne:     { name: 'Gießkanne',            zu: null },  // noch keine Andockstelle im Spiel
    garderobe:      { name: 'Garderobe',            zu: 2 },
    backstube:      { name: 'Backstube',            zu: 3 },
    gestalten:      { name: 'Café gestalten',       zu: null },
    kuhweide:       { name: 'Kuhweide',             zu: 4 },
    roesterei:      { name: 'Rösterei',             zu: 5 },
    veranstaltung:  { name: 'Veranstaltungsraum',   zu: 1 }      // bleibt vorerst geschlossen (Paul 12.12.2026)
  };

  /* Kapitel in Pauls Reihenfolge. Jedes Kapitel:
     - oeffnet: was nach dem Kapitel frei ist
     - bedingung(spiel): wann es losgeht (Fortschritt im letzten Raum) – noch leer, kommt Kapitel für Kapitel
     - szene: die Szene mit der Blumenoma (heimlicher Schutzengel) – noch leer
     Nach dem letzten Kapitel: keine Story mehr – freies Spiel (Farming, Leveln, Sammeln,
     Entdecken, Stempel sammeln). Die Story macht dann nichts mehr. */
  var KAPITEL = [
    { id: 'garten',     oeffnet: ['garten'],                 bedingung: gartenBereit, szene: gartenSzene, live: true },
    { id: 'giesskanne', oeffnet: ['giesskanne'],             bedingung: kanneBereit, szene: kanneSzene, live: true },
    { id: 'garderobe',  oeffnet: ['garderobe'],              bedingung: gardBereit, szene: gardSzene, live: true },
    { id: 'backstube',  oeffnet: ['backstube', 'gestalten'], bedingung: backBereit, szene: backSzene, live: true },
    { id: 'kuhweide',   oeffnet: ['kuhweide'],               bedingung: weideBereit, szene: weideSzene, live: true },
    { id: 'roesterei',  oeffnet: ['roesterei'],              bedingung: roestBereit, szene: roestSzene, live: true }
  ];

  function kapitel(){ var n = +lies(K_KAP, 0) || 0; return Math.max(0, Math.min(KAPITEL.length, n)) }

  function offen(id){
    var n = kapitel();
    for (var i = 0; i < n; i++) if (KAPITEL[i].oeffnet.indexOf(id) >= 0) return true;
    return false;
  }

  /* Liste der noch verschlossenen Rechtecke für Nebel + Sperre */
  function zu(alleZu){
    var r = [];
    Object.keys(BEREICHE).forEach(function(id){
      var b = BEREICHE[id];
      if (b.zu != null && !offen(id) && alleZu[b.zu]) r.push(alleZu[b.zu]);
    });
    return r;
  }

  /* Kapitel abschließen → nächstes Kapitel. Räume mit live:true werden im laufenden Spiel geöffnet,
     alle anderen werden beim Laden gebaut – dann lädt die Seite kurz neu. */
  function weiter(){
    var n = kapitel();
    if (n >= KAPITEL.length) return false;
    schreib(K_KAP, n + 1);
    try { schreib('mut_story_sch', _sp && _sp.schichtenFertig ? _sp.schichtenFertig() : 0) } catch(e) {}
    var L = lies(K_LOG, []); if (!Array.isArray(L)) L = [];
    L.push({ k: KAPITEL[n].id, t: Date.now() }); schreib(K_LOG, L);
    try { KAPITEL[n].oeffnet.forEach(function(id){ var b = BEREICHE[id]; if (b && b.zu != null && _sp && _sp.zuFrei) _sp.zuFrei(_sp.ZU_ALLE[b.zu]) }) } catch(e) {}
    if (!KAPITEL[n].live) wechsel(KAPITEL[n].id);
    else if (typeof KAPITEL[n].danach === 'function') { var k_ = KAPITEL[n]; setTimeout(function(){ try { k_.danach(_sp) } catch(e) {} }, 300) }
    return true;
  }

  /* Szenenwechsel für Räume, die nur beim Laden gebaut werden: Bildschirm wird beige,
     „Am nächsten Morgen …“, Seite lädt dahinter neu und blendet wieder auf. */
  var WK = 'mut_story_wechsel';
  function vorhang(){
    var d = document.getElementById('storyvorhang');
    if (!d) {
      d = document.createElement('div'); d.id = 'storyvorhang';
      d.style.cssText = 'position:fixed;inset:0;z-index:90;background:#eeebe3;display:flex;align-items:center;justify-content:center;'
        + 'font:900 22px Archivo,sans-serif;color:#1d1d1b;opacity:0;transition:opacity .9s;pointer-events:none';
      d.textContent = 'Am nächsten Morgen …';
      document.body.appendChild(d);
    }
    return d;
  }
  function wechsel(id){
    try { sessionStorage.setItem(WK, id) } catch(e) {}
    var d = vorhang(); d.style.pointerEvents = 'auto';
    requestAnimationFrame(function(){ d.style.opacity = 1 });
    setTimeout(function(){ try { location.reload() } catch(e) {} }, 1700);
  }
  var _nachWechsel = null;
  try { _nachWechsel = sessionStorage.getItem(WK); if (_nachWechsel) { sessionStorage.removeItem(WK); document.addEventListener('DOMContentLoaded', function(){ var d = vorhang(); d.style.transition = 'none'; d.style.opacity = 1 }) } } catch(e) {}
  function nachWechselTick(sp){
    if (!_nachWechsel) return; var id = _nachWechsel; _nachWechsel = null;
    var d = vorhang(); d.style.transition = 'opacity 1.4s'; setTimeout(function(){ d.style.opacity = 0; d.style.pointerEvents = 'none' }, 400);
    var k = KAPITEL.filter(function(x){ return x.id === id })[0];
    if (k && typeof k.danach === 'function') setTimeout(function(){ try { k.danach(sp) } catch(e) {} }, 900);
  }
  // Falls das Spiel noch im Intro steht, nicht ewig beige bleiben
  setTimeout(function(){ if (_nachWechsel) { var d = document.getElementById('storyvorhang'); if (d) { d.style.transition = 'opacity 1.4s'; d.style.opacity = 0; d.style.pointerEvents = 'none' } } }, 2500);

  /* Läuft jede Spielrunde mit. Prüft die Bedingung des nächsten Kapitels – solange keine
     Bedingungen eingetragen sind, passiert hier nichts. */
  var _t = 0, laufend = null, _sp = null;
  function tick(dt, spiel){
    spiel = spiel || {}; window.MUT_STORY._sp = spiel; _sp = spiel;   // nur zum Nachsehen in der Konsole
    try { dauerhaft(spiel) } catch(e) {}
    try { nachWechselTick(spiel) } catch(e) {}
    try { besuchTick(spiel, dt) } catch(e) {}
    if (laufend) {   // Szene läuft
      try { if (laufend(dt, spiel) === true) laufend = null } catch(e) { window.MUT_STORY._fehler = String(e && e.stack || e) }
      return;
    }
    _t -= dt || 0.016; if (_t > 0) return; _t = 1;
    var n = kapitel(); if (n >= KAPITEL.length) return;   // alles offen → freies Spiel
    var k = KAPITEL[n];
    if (typeof k.bedingung === 'function' && k.bedingung(spiel)) {
      if (typeof k.szene === 'function') laufend = k.szene(spiel, weiter); else weiter();
    }
  }

  /* ---------- Hilfen für Szenen ---------- */
  function ruhig(sp){ var S = sp.S; return !!(S && S.vorOffen && S.laeuft && !S.dialog && !S.szene && !S._fin && !(sp.introLaeuft && sp.introLaeuft())) }
  function abst(S, p){ return Math.hypot(S.px - p[0], S.pz - p[1]) }
  function mat(sp, c){ return new sp.THREE.MeshLambertMaterial({ color: c }) }

  /* Blumenkränzchen – das Zeichen der Blumenoma, bleibt nach dem Kapitel an der Tür hängen */
  function kraenzchen(sp){
    var T = sp.THREE, g = new T.Group();
    var ring = new T.Mesh(new T.TorusGeometry(7, 1.6, 8, 28), mat(sp, '#5a9a4a')); g.add(ring);
    ['#e9a3bb', '#ffd23a', '#e0533d', '#f4f1ea', '#9b7fd6', '#e9a3bb', '#ffd23a', '#f4f1ea'].forEach(function(c, i){
      var a = i / 8 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(2, 8, 6), mat(sp, c));
      b.position.set(Math.cos(a) * 7, Math.sin(a) * 7, 1.2); g.add(b);
    });
    var sch = new T.Mesh(new T.BoxGeometry(3.6, 4.4, .8), mat(sp, '#e0533d')); sch.position.set(0, -8, 1.2); g.add(sch);
    g.rotation.x = -1.15;   // liegt schräg nach oben – von oben gut zu sehen
    return g;
  }

  /* ---------- Kapitel 1: Terrasse + Garten ----------
     Wann: erster Tag geschafft + mindestens eine Schicht, am nächsten Morgen (vor dem Aufmachen).
     Szene (ohne Worte): Spur aus Blütenblättern zur Terrassentür, die Blumenoma steht kurz dahinter
     und geht weg, sobald Paul näher kommt. An der Tür hängt ihr Kränzchen. Läuft Paul hin,
     geht die Tür auf, der Nebel über dem Garten zieht ab. Der hintere Obstgarten bleibt wie bisher
     an die Gartenstufe gebunden. */
  var TUER = [222, -119];          // Terrassentür (Schild „Terrasse“)
  var KR_POS = [TUER[0] + 10, 30, TUER[1]];   // Kränzchen über der Tür, Café-Seite
  function gartenBereit(sp){
    if (!ruhig(sp)) return false;
    var t1 = sp.gLS && sp.gLS('mut_t1', '') === 'fertig';
    var sch = sp.schichtenFertig ? sp.schichtenFertig() >= 1 : false;
    return t1 && sch;
  }
  function gartenSzene(sp, fertig){
    var T = sp.THREE, sc = sp.sc, teile = [], oma = null, phase = 'warten', zeit = 0;
    // Kränzchen an der Tür
    var kr = kraenzchen(sp); kr.position.set(KR_POS[0], KR_POS[1], KR_POS[2]); sc.add(kr); teile.push(kr);
    // Blütenblätter auf dem Boden: von der Tür ins Café hinein
    var farben = ['#e9a3bb', '#f4f1ea', '#e0533d', '#ffd23a'];
    for (var i = 0; i < 14; i++) {
      var b = new T.Mesh(new T.CircleGeometry(1.4 + Math.random() * .8, 10),
        new T.MeshBasicMaterial({ color: farben[i % 4], transparent: true, opacity: 0 }));
      b.rotation.x = -Math.PI / 2; b.rotation.z = Math.random() * 6;
      b.position.set(TUER[0] + 8 + i * 4.2 + Math.random() * 2, .6, TUER[1] + (Math.random() - .5) * 10);
      b.userData.v = i * .12; sc.add(b); teile.push(b);
    }
    // Blumenoma hinter der Tür, mit dem Rücken zum Café
    try { oma = sp.storyOma(); oma.position.set(TUER[0] - 16, 0, TUER[1] + 3); oma.rotation.y = -Math.PI / 2; sc.add(oma) } catch(e) { oma = null }
    try { sp.ton(1175, .5, 'sine', .04); setTimeout(function(){ sp.ton(1568, .6, 'sine', .035) }, 220) } catch(e) {}

    function aufraeumen(alles){
      teile.forEach(function(m){ if (alles || m !== kr) m.parent && m.parent.remove(m) });
      if (!alles) _kr = kr;   // Kränzchen bleibt an der Tür
      if (oma && oma.parent) oma.parent.remove(oma);
    }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (!S.vorOffen) { aufraeumen(true); return true }   // Café aufgemacht, bevor Paul hinging → nächsten Morgen wieder
      // Blätter erscheinen nacheinander
      teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = Math.min(.9, Math.max(0, (zeit - m.userData.v) * 2)) });
      kr.rotation.z = Math.sin(zeit * 1.6) * .1;
      var d = abst(S, TUER);
      if (phase === 'warten' && d < 70) phase = 'oma_geht';
      if (phase === 'oma_geht' && oma) {
        var ziel = [TUER[0] - 90, TUER[1] - 55], dx = ziel[0] - oma.position.x, dz = ziel[1] - oma.position.z, dd = Math.hypot(dx, dz);
        if (dd < 2) { oma.parent && oma.parent.remove(oma); oma = null }
        else { var s = Math.min(dd, 34 * dt); oma.position.x += dx / dd * s; oma.position.z += dz / dd * s; oma.rotation.y = Math.atan2(dx, dz); try { sp2.animiere(oma, true, dt) } catch(e) {} }
      }
      if (phase !== 'auf' && d < 16) {
        phase = 'auf'; zeit = 0;
        if (oma && oma.parent) { oma.parent.remove(oma); oma = null }
        fertig();                                           // Kapitel 1 gespeichert → gartenOffen() ist jetzt wahr
        try { sp2.zuFrei(sp2.ZU_ALLE[0]) } catch(e) {}      // Nebel + Sperre über dem Garten weg
        try { [784, 988, 1175, 1568].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .2, 'triangle', .05) }, i * 110) }) } catch(e) {}
        try { for (var j = 0; j < 6; j++) sp2.schweben(TUER[0] - 10 - Math.random() * 40, TUER[1] + (Math.random() - .5) * 40, ['🌷', '🌸', '🌼'][j % 3], 20 + Math.random() * 15) } catch(e) {}
      }
      if (phase === 'auf') {
        teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = Math.max(0, .9 - zeit * .6) });
        if (zeit > 2) { aufraeumen(false); return true }
      }
      return false;
    };
  }

  /* Was nach einem Kapitel dauerhaft in der Welt bleibt (nach dem Neuladen wieder aufbauen) */
  var _kr = null;
  function dauerhaft(sp){
    if (_kr || !sp.sc || !sp.THREE || kapitel() < 1 || laufend) return;
    _kr = kraenzchen(sp); _kr.position.set(KR_POS[0], KR_POS[1], KR_POS[2]); sp.sc.add(_kr);
  }

  /* ---------- Kapitel 2: Gießkanne ----------
     Wann: drei Blumen stehen in Vasen (Fortschritt im Garten), am Morgen vor dem Aufmachen.
     Szene (ohne Worte): Die Gießkanne im Garten fängt an zu leuchten und zu hüpfen, Blütenblätter
     liegen im Kreis um sie. Hinter dem Beet huscht die Blumenoma davon. Läuft Paul zur Kanne,
     gibt es einen hellen Glockenton und Tropfen steigen auf – die Kanne gehört jetzt ihm,
     das Beet will gegossen werden. */
  function kanneBereit(sp){
    if (!ruhig(sp) || !offen('garten')) return false;
    var sm = null; try { sm = sp.schmuck() } catch(e) {}
    return !!sm && (sm.ges || 0) >= 3;
  }
  function kanneSzene(sp, fertig){
    var T = sp.THREE, sc = sp.sc, K = sp.WZ.kanne, teile = [], oma = null, phase = 'warten', zeit = 0;
    var km = null; try { km = sp.WZMESH().kanne } catch(e) {}
    var y0 = km ? km.position.y : 0, s0 = km ? km.scale.x : 1;
    // Lichtschein unter der Kanne
    var glanz = new T.Mesh(new T.CircleGeometry(11, 28), new T.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0, depthWrite: false }));
    glanz.rotation.x = -Math.PI / 2; glanz.position.set(K[0], .7, K[1]); sc.add(glanz); teile.push(glanz);
    // Blütenblätter im Kreis
    var farben = ['#e9a3bb', '#f4f1ea', '#e0533d', '#ffd23a'];
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2, b = new T.Mesh(new T.CircleGeometry(1.4 + Math.random() * .7, 10),
        new T.MeshBasicMaterial({ color: farben[i % 4], transparent: true, opacity: 0 }));
      b.rotation.x = -Math.PI / 2; b.rotation.z = Math.random() * 6;
      b.position.set(K[0] + Math.cos(a) * 16, .65, K[1] + Math.sin(a) * 16);
      b.userData.v = i * .1; sc.add(b); teile.push(b);
    }
    try { oma = sp.storyOma(); oma.position.set(K[0] - 26, 0, K[1] - 22); oma.rotation.y = Math.PI; sc.add(oma) } catch(e) { oma = null }
    try { sp.ton(1319, .5, 'sine', .04); setTimeout(function(){ sp.ton(1760, .6, 'sine', .03) }, 240) } catch(e) {}

    function kanneRuhig(){ if (km) { km.position.y = y0; km.rotation.z = 0; km.scale.setScalar(s0) } }
    function aufraeumen(){
      teile.forEach(function(m){ m.parent && m.parent.remove(m) });
      if (oma && oma.parent) oma.parent.remove(oma);
      kanneRuhig();
    }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (!S.vorOffen) { aufraeumen(); return true }   // aufgemacht → nächsten Morgen wieder
      var d = abst(S, K);
      if (phase !== 'auf') {
        teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = Math.min(.9, Math.max(0, (zeit - m.userData.v) * 2)) });
        glanz.material.opacity = .35 + .2 * Math.sin(zeit * 3);
        if (km) {   // Kanne hüpft und wackelt
          var ph = zeit % 1.8;
          km.position.y = y0 + (ph < .5 ? Math.sin(ph / .5 * Math.PI) * 4 : 0);
          km.rotation.z = ph < .5 ? 0 : Math.sin((ph - .5) * 9) * .12 * Math.max(0, 1 - (ph - .5));
        }
      }
      if (phase === 'warten' && d < 80) phase = 'oma_geht';
      if (phase === 'oma_geht' && oma) {
        var ziel = [K[0] - 95, K[1] - 45], dx = ziel[0] - oma.position.x, dz = ziel[1] - oma.position.z, dd = Math.hypot(dx, dz);
        if (dd < 2) { oma.parent && oma.parent.remove(oma); oma = null }
        else { var st = Math.min(dd, 34 * dt); oma.position.x += dx / dd * st; oma.position.z += dz / dd * st; oma.rotation.y = Math.atan2(dx, dz); try { sp2.animiere(oma, true, dt) } catch(e) {} }
      }
      if (phase !== 'auf' && d < 18) {
        phase = 'auf'; zeit = 0;
        if (oma && oma.parent) { oma.parent.remove(oma); oma = null }
        kanneRuhig();
        fertig();                                     // Kapitel 2 gespeichert → kanneFrei() ist jetzt wahr
        try { sp2.kanneLos() } catch(e) {}             // Beet ist trocken → will gegossen werden
        try { [988, 1319, 1568, 1976].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .2, 'triangle', .05) }, i * 110) }) } catch(e) {}
        try { for (var j = 0; j < 5; j++) sp2.schweben(K[0] + (Math.random() - .5) * 30, K[1] + (Math.random() - .5) * 20, '💧', 18 + Math.random() * 14) } catch(e) {}
      }
      if (phase === 'auf') {
        teile.forEach(function(m){ m.material.opacity = Math.max(0, (m === glanz ? .5 : .9) - zeit * .6) });
        if (zeit > 2) { aufraeumen(); return true }
      }
      return false;
    };
  }

  /* Hinweis für die Endkarte (ersetzt die alten Story-Hinweise im Story-Modus) */
  function chip(){ return '' }

  window.MUT_STORY = {
    BEREICHE: BEREICHE, KAPITEL: KAPITEL,
    kapitel: kapitel, offen: offen, zu: zu, weiter: weiter, tick: tick, chip: chip,
    /* zum Ausprobieren in der Konsole: MUT_STORY.setzen(3) → Kapitel 3, Seite lädt neu */
    setzen: function(n){ schreib(K_KAP, Math.max(0, Math.min(KAPITEL.length, +n || 0))); location.reload() }
  };

  /* ---------- Kapitel 3: Garderobe ----------
     Wann: Das Beet wurde zum ersten Mal gegossen, am Morgen vor dem Aufmachen.
     Szene (ohne Worte, diesmal ohne Oma zu sehen): Aus der Vase an der Bar schaut ein goldener
     Schlüssel heraus und funkelt. Paul läuft hin und nimmt ihn – den Rest macht das Spiel wie bisher:
     Schlüssel in der Hand, Funkeln an der Garderobentür, hinlaufen → Tür geht auf.
     Hat Paul den Schlüssel schon (z. B. nach dem Neuladen), geht es direkt bei der Tür weiter. */
  function hatSchluessel(sp){ try { return !!sp.gLS('mut_schluessel', 0) } catch(e) { return false } }
  function gardBereit(sp){
    if (hatSchluessel(sp)) return true;
    if (!ruhig(sp)) return false;
    var G = null; try { G = sp.garten() } catch(e) {}
    return !!G && (G.nass || 0) > 0;
  }
  function gardSzene(sp, fertig){
    var T = sp.THREE, sc = sp.sc, B = sp.BAR, V = sp.DEKO_BAR, teile = [], zeit = 0, funkT = 0;
    var phase = hatSchluessel(sp) ? 'tuer' : 'vase', key = null;
    if (phase === 'vase') {
      try { key = sp.schluesselMesh() } catch(e) {}
      if (!key) {   // Ersatz, falls es das Schlüssel-Modell nicht gibt
        key = new T.Group();
        var gold = mat(sp, '#f2c230');
        var ring = new T.Mesh(new T.TorusGeometry(2.2, .7, 6, 16), gold); ring.position.y = 3; key.add(ring);
        var st = new T.Mesh(new T.BoxGeometry(.9, 6, .9), gold); key.add(st);
      }
      key.scale.setScalar(2.4); key.position.set(V[0], 40, V[1]); sc.add(key); teile.push(key);
      var glanz = new T.Mesh(new T.CircleGeometry(9, 24), new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .35, depthWrite: false }));
      glanz.rotation.x = -Math.PI / 2; glanz.position.set(B[0], .7, B[1]); sc.add(glanz); teile.push(glanz);
      try { sp.ton(1568, .4, 'sine', .035); setTimeout(function(){ sp.ton(2093, .5, 'sine', .03) }, 200) } catch(e) {}
    }
    function aufraeumen(){ teile.forEach(function(m){ m.parent && m.parent.remove(m) }); teile = [] }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (phase === 'vase') {
        if (!S.vorOffen) { aufraeumen(); return true }   // aufgemacht → nächsten Morgen wieder
        key.position.y = 40 + Math.sin(zeit * 2.4) * 3; key.rotation.y += dt * 1.8;
        if (teile[1]) teile[1].material.opacity = .25 + .15 * Math.sin(zeit * 3);
        funkT -= dt; if (funkT <= 0) { funkT = .7; try { sp2.ploppen(V[0] + (Math.random() - .5) * 10, 30, V[1] + (Math.random() - .5) * 8, true) } catch(e) {} }
        if (abst(S, B) < 22) {
          aufraeumen();
          try { sp2.gSet('mut_schluessel', 1) } catch(e) {}   // ab hier übernimmt das Spiel: Schlüssel in der Hand, Funkeln an der Tür
          try { [784, 988, 1175, 1568].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .16, 'triangle', .05) }, i * 90) }) } catch(e) {}
          try { for (var i = 0; i < 8; i++) sp2.ploppen(S.px + (Math.random() - .5) * 16, 36, S.pz + (Math.random() - .5) * 16, true) } catch(e) {}
          phase = 'tuer';
        }
        return false;
      }
      // phase 'tuer': das Spiel schließt auf, sobald Paul mit dem Schlüssel an der Tür ist
      var auf = false; try { auf = localStorage.getItem('mut_garderobe') === '1' } catch(e) {}
      if (auf) {
        fertig();                                       // Kapitel 3 gespeichert → gardOffen() ist jetzt wahr
        try { sp2.zuFrei(sp2.ZU_ALLE[2]) } catch(e) {}  // Nebel + Sperre über der Garderobe weg
        return true;
      }
      return false;
    };
  }

  /* ---------- Kapitel 4: Backstube + Café gestalten ----------
     Wann: Paul war in der Garderobe, und seit Kapitel 3 ist mindestens eine Schicht vorbei.
     Szene (ohne Worte): Eine Spur aus Mehl führt durchs Café zur Backstubentür. Davor liegt ein
     Rezeptkärtchen mit rotem Herz – die Handschrift der Blumenoma. Paul hebt es auf → der Nebel über
     der Backstube zieht ab. Die Backstube ist offen, die Staffelei frei
     (erste Farbe Kirschrot, wie bisher) und an der Backstubentür steigen Funken auf. */
  var BS_TUER = [334, 328];
  function backBereit(sp){
    if (!ruhig(sp)) return false;
    var war = false; try { war = localStorage.getItem('mut_gard_intro') === '1' } catch(e) {}
    var seit = +lies('mut_story_sch', 0) || 0, jetzt = 0;
    try { jetzt = sp.schichtenFertig() } catch(e) {}
    return war && jetzt > seit;
  }
  function karte(sp){
    var T = sp.THREE, g = new T.Group();
    var p = new T.Mesh(new T.BoxGeometry(12, .6, 8), mat(sp, '#f4f1ea')); g.add(p);
    [-1.6, 0, 1.6].forEach(function(z){ var l = new T.Mesh(new T.BoxGeometry(7, .2, .4), mat(sp, '#8a6a4a')); l.position.set(-1, .4, z); g.add(l) });
    var h1 = new T.Mesh(new T.SphereGeometry(1, 8, 6), mat(sp, '#e0533d')); h1.position.set(4, .6, -.5); h1.scale.y = .4; g.add(h1);
    var h2 = h1.clone(); h2.position.set(4.9, .6, .4); g.add(h2);
    return g;
  }
  function backSzene(sp, fertig){
    var T = sp.THREE, sc = sp.sc, teile = [], zeit = 0, fertigT = -1;
    var K = [BS_TUER[0] - 18, BS_TUER[1] - 6];
    var kt = karte(sp); kt.position.set(K[0], 2, K[1]); kt.rotation.y = .4; sc.add(kt); teile.push(kt);
    // Mehlspur: von der Mitte des Cafés zur Karte
    var von = [220, 250];
    for (var i = 0; i < 16; i++) {
      var q = i / 15, m = new T.Mesh(new T.CircleGeometry(1.6 + Math.random() * 1, 9),
        new T.MeshBasicMaterial({ color: '#d9c7a3', transparent: true, opacity: 0 }));   // Mehl, etwas dunkler als der helle Boden
      m.rotation.x = -Math.PI / 2;
      m.position.set(von[0] + (K[0] - von[0]) * q + (Math.random() - .5) * 4, .62, von[1] + (K[1] - von[1]) * q + Math.sin(q * 9) * 4);
      m.userData.v = i * .1; sc.add(m); teile.push(m);
    }
    try { sp.ton(1047, .5, 'sine', .04); setTimeout(function(){ sp.ton(1397, .6, 'sine', .03) }, 230) } catch(e) {}
    function aufraeumen(){ teile.forEach(function(m){ m.parent && m.parent.remove(m) }); teile = [] }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (fertigT >= 0) { fertigT += dt; return fertigT > 1 }
      if (!S.vorOffen) { aufraeumen(); return true }
      teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = Math.min(.85, Math.max(0, (zeit - m.userData.v) * 2)) });
      kt.position.y = 2 + Math.abs(Math.sin(zeit * 2.2)) * 1.5;
      if (abst(S, K) < 16) {
        aufraeumen(); fertigT = 0;
        try { sp2.malLos() } catch(e) {}
        try { [659, 784, 1047, 1319].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .22, 'triangle', .05) }, i * 120) }) } catch(e) {}
        try { for (var j = 0; j < 8; j++) sp2.ploppen(S.px + (Math.random() - .5) * 14, 32, S.pz + (Math.random() - .5) * 14, true) } catch(e) {}
        setTimeout(fertig, 600);          // Kapitel 4 gespeichert → Szenenwechsel + Neuladen
      }
      return false;
    };
  }
  KAPITEL[3].danach = function(sp){   // nach dem Neuladen: Funken an der Backstubentür
    try { [784, 1047, 1319, 1568].forEach(function(f, i){ setTimeout(function(){ sp.ton(f, .2, 'triangle', .05) }, i * 110) }) } catch(e) {}
    try { for (var i = 0; i < 12; i++) (function(i){ setTimeout(function(){ sp.ploppen(BS_TUER[0] + (Math.random() - .5) * 16, 30, BS_TUER[1] + (Math.random() - .5) * 16, true) }, i * 70) })(i) } catch(e) {}
  };

  /* ---------- Gemeinsames für Kapitel 5 + 6 ---------- */
  // Merkt sich, ob Paul schon in einem freigeschalteten Raum war (mut_story_war_<raum>)
  var _bt = 0;
  function besuchTick(sp, dt){
    var S = sp.S; if (!S || !sp.ZU_ALLE) return;
    _bt -= dt || .016; if (_bt > 0) return; _bt = .5;
    ['backstube', 'kuhweide', 'roesterei'].forEach(function(id){
      var r = sp.ZU_ALLE[BEREICHE[id].zu];
      if (offen(id) && r && S.px > r[0] && S.px < r[2] && S.pz > r[1] && S.pz < r[3] && !lies('mut_story_war_' + id, 0)) schreib('mut_story_war_' + id, 1);
    });
  }
  function warIn(id){ return !!lies('mut_story_war_' + id, 0) }
  function schichtSeither(sp){ var j = 0; try { j = sp.schichtenFertig() } catch(e) {} return j > (+lies('mut_story_sch', 0) || 0) }
  // nächster begehbarer Punkt um ein Ziel herum
  function platz(sp, z){
    if (!sp.frei || sp.frei(z[0], z[1])) return z;
    for (var r = 4; r <= 70; r += 4) for (var a = 0; a < 16; a++) {
      var x = z[0] + Math.cos(a / 16 * Math.PI * 2) * r, y = z[1] + Math.sin(a / 16 * Math.PI * 2) * r;
      if (sp.frei(x, y)) return [x, y];
    }
    return z;
  }
  // Ein Fundstück, das hüpft und funkelt; aufheben → Szenenwechsel
  function fundSzene(sp, fertig, ding, ziel, tonFolge){
    var T = sp.THREE, sc = sp.sc, P = platz(sp, ziel), zeit = 0, fertigT = -1, funkT = 0;
    ding.position.set(P[0], 2, P[1]); sc.add(ding); window.MUT_STORY._fund = P;   // Fundort, zum Nachsehen in der Konsole
    var glanz = new T.Mesh(new T.CircleGeometry(10, 24), new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .3, depthWrite: false }));
    glanz.rotation.x = -Math.PI / 2; glanz.position.set(P[0], .7, P[1]); sc.add(glanz);
    try { (tonFolge || [1047, 1397]).forEach(function(f, i){ setTimeout(function(){ sp.ton(f, .5, 'sine', .035) }, i * 230) }) } catch(e) {}
    function weg(){ [ding, glanz].forEach(function(m){ m.parent && m.parent.remove(m) }) }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (fertigT >= 0) { fertigT += dt; return fertigT > 1 }
      if (!S.vorOffen) { weg(); return true }      // aufgemacht → nächsten Morgen wieder
      ding.position.y = 2 + Math.abs(Math.sin(zeit * 2.2)) * 2.5; ding.rotation.y += dt * .8;
      glanz.material.opacity = .22 + .14 * Math.sin(zeit * 3);
      funkT -= dt; if (funkT <= 0) { funkT = .8; try { sp2.ploppen(P[0] + (Math.random() - .5) * 10, 18, P[1] + (Math.random() - .5) * 10, true) } catch(e) {} }
      if (abst(S, P) < 16) {
        weg(); fertigT = 0;
        try { [659, 784, 1047, 1319].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .22, 'triangle', .05) }, i * 120) }) } catch(e) {}
        try { for (var j = 0; j < 8; j++) sp2.ploppen(S.px + (Math.random() - .5) * 14, 32, S.pz + (Math.random() - .5) * 14, true) } catch(e) {}
        setTimeout(fertig, 600);
      }
      return false;
    };
  }
  function funkenBei(sp, x, z, n){
    try { for (var i = 0; i < (n || 12); i++) (function(i){ setTimeout(function(){ sp.ploppen(x + (Math.random() - .5) * 20, 30, z + (Math.random() - .5) * 20, true) }, i * 70) })(i) } catch(e) {}
  }

  /* ---------- Kapitel 5: Kuhweide ----------
     Wann: Paul war in der Backstube, und seit Kapitel 4 ist mindestens eine Schicht vorbei.
     Szene: Hinten in der Backstube liegt eine kleine Kuhglocke mit rotem Band und einem
     Gänseblümchen. Paul hebt sie auf → der Nebel zieht ab, die Kuhweide ist offen,
     es muht, Funken über der Weide. */
  function weideBereit(sp){ return ruhig(sp) && warIn('backstube') && schichtSeither(sp) }
  function glocke(sp){
    var T = sp.THREE, g = new T.Group();
    var gl = new T.Mesh(new T.CylinderGeometry(2.2, 4, 6, 14, 1, true), mat(sp, '#d8a92c')); gl.position.y = 4; gl.material.side = T.DoubleSide; g.add(gl);
    var kp = new T.Mesh(new T.SphereGeometry(2.2, 10, 8), mat(sp, '#d8a92c')); kp.position.y = 7; kp.scale.y = .5; g.add(kp);
    var bd = new T.Mesh(new T.TorusGeometry(2.6, .6, 6, 18), mat(sp, '#e0533d')); bd.position.y = 8.6; g.add(bd);
    var bl = new T.Mesh(new T.SphereGeometry(1.1, 8, 6), mat(sp, '#ffd23a')); bl.position.set(2.4, 9.2, 1); g.add(bl);
    for (var i = 0; i < 6; i++) { var p = new T.Mesh(new T.SphereGeometry(.8, 6, 5), mat(sp, '#f4f1ea')); var a = i / 6 * Math.PI * 2; p.position.set(2.4 + Math.cos(a) * 1.4, 9.2 + Math.sin(a) * 1.4, 1); g.add(p) }
    g.scale.setScalar(1.3); return g;
  }
  function weideSzene(sp, fertig){
    var r = sp.ZU_ALLE[3];   // Backstube – Glocke hinten unten, Richtung Weide
    return fundSzene(sp, fertig, glocke(sp), [(r[0] + r[2]) / 2, r[3] - 22], [880, 1175]);
  }
  KAPITEL[4].danach = function(sp){
    try { sp.ton(140, .5, 'sawtooth', .04); setTimeout(function(){ sp.ton(110, .6, 'sawtooth', .035) }, 300) } catch(e) {}
    var r = sp.ZU_ALLE[4]; funkenBei(sp, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 14);
  };

  /* ---------- Kapitel 6: Rösterei ----------
     Wann: Paul war auf der Kuhweide und hat einmal gemolken, seit Kapitel 5 mindestens eine Schicht.
     Szene: Am Rand der Weide, Richtung Rösterei, steht ein kleiner Jutesack mit grünen Bohnen und
     rotem Herz-Anhänger. Paul hebt ihn auf → der Nebel zieht ab, die Rösterei ist offen.
     Danach: Konfetti – alle Räume sind offen, ab hier Kreislauf (kommt später). */
  function roestBereit(sp){
    var gemolken = false; try { var L = JSON.parse(localStorage.getItem('mut_kuhmilch') || '{}'); gemolken = L && Object.keys(L).length > 0 } catch(e) {}
    return ruhig(sp) && warIn('kuhweide') && gemolken && schichtSeither(sp);
  }
  function sack(sp){
    var T = sp.THREE, g = new T.Group();
    var s_ = new T.Mesh(new T.CylinderGeometry(4, 4.8, 8, 12), mat(sp, '#b08a5a')); s_.position.y = 4; g.add(s_);
    var z = new T.Mesh(new T.SphereGeometry(4.1, 12, 8), mat(sp, '#b08a5a')); z.position.y = 8; z.scale.y = .35; g.add(z);
    for (var i = 0; i < 7; i++) { var b = new T.Mesh(new T.SphereGeometry(.9, 6, 5), mat(sp, '#8fb36a')); var a = i / 7 * Math.PI * 2; b.position.set(Math.cos(a) * 2, 9, Math.sin(a) * 2); b.scale.set(1, .6, 1.3); g.add(b) }
    var h = new T.Mesh(new T.BoxGeometry(2.6, 2.6, .5), mat(sp, '#e0533d')); h.position.set(4.6, 6, 0); h.rotation.z = Math.PI / 4; g.add(h);
    return g;
  }
  function roestSzene(sp, fertig){
    var w = sp.ZU_ALLE[4], r = sp.ZU_ALLE[5];   // auf der Weide, so nah wie möglich an der Rösterei
    return fundSzene(sp, fertig, sack(sp), [w[2] - 40, Math.max(w[1], r[1]) + 50], [784, 988, 1319]);
  }
  KAPITEL[5].danach = function(sp){
    var r = sp.ZU_ALLE[5]; funkenBei(sp, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 16);
    try { setTimeout(function(){ sp.konfetti() }, 600) } catch(e) {}
    try { [523, 659, 784, 1047, 1319].forEach(function(f, i){ setTimeout(function(){ sp.ton(f, .25, 'triangle', .05) }, 600 + i * 130) }) } catch(e) {}
  };
})();

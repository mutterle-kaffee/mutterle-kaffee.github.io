/* ===== Neue Story „Paul allein im Café“ – Gerüst (12.12.2026) =====
   Wird NUR geladen auf paul-test.html, nachdem man paul-test.html?story=1 aufgerufen hat.
   Ohne das läuft das Spiel exakt wie bisher (Schalter STORY_NEU im Spiel ist dann aus).

   Spielstand: Beim Einschalten wird der normale Spielstand gesichert (wie bei ?spielstand=neu),
   die Story startet frisch. Fortschritt der Story liegt in eigenen Schlüsseln (mut_story_*).
   Zurück: paul-test.html?story=0 (oder der Knopf unten) – holt den gesicherten Spielstand zurück.

   Andockstellen im Spiel (nur aktiv, wenn STORY_NEU an ist):
   - gartenOffen(), gardOffen(), malOffen()            → MUT_STORY.offen('garten'|'garderobe'|'gestalten')
   - BACKSTUBE_OFFEN, KUHWEIDE_OFFEN, ROESTEREI_OFFEN,
     VERANSTALTUNG_OFFEN                               → MUT_STORY.offen(...)  (beim Laden ausgewertet)
   - Nebel/Sperre der verschlossenen Räume             → MUT_STORY.zu(DEMO_ZU)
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
    veranstaltung:  { name: 'Veranstaltungsraum',   zu: 1 }      // noch nicht in der Reihenfolge – bleibt vorerst zu
  };

  /* Kapitel in Pauls Reihenfolge. Jedes Kapitel:
     - oeffnet: was nach dem Kapitel frei ist
     - bedingung(spiel): wann es losgeht (Fortschritt im letzten Raum) – noch leer, kommt Kapitel für Kapitel
     - szene: die Szene mit der Blumenoma (heimlicher Schutzengel) – noch leer
     Nach dem letzten Kapitel: Kreislauf. */
  var KAPITEL = [
    { id: 'garten',     oeffnet: ['garten'],                 bedingung: gartenBereit, szene: gartenSzene, live: true },
    { id: 'giesskanne', oeffnet: ['giesskanne'],             bedingung: null, szene: null },
    { id: 'garderobe',  oeffnet: ['garderobe'],              bedingung: null, szene: null },
    { id: 'backstube',  oeffnet: ['backstube', 'gestalten'], bedingung: null, szene: null },
    { id: 'kuhweide',   oeffnet: ['kuhweide'],               bedingung: null, szene: null },
    { id: 'roesterei',  oeffnet: ['roesterei'],              bedingung: null, szene: null }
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
    var L = lies(K_LOG, []); if (!Array.isArray(L)) L = [];
    L.push({ k: KAPITEL[n].id, t: Date.now() }); schreib(K_LOG, L);
    if (!KAPITEL[n].live) try { setTimeout(function(){ location.reload() }, 600) } catch(e) {}
    return true;
  }

  /* Läuft jede Spielrunde mit. Prüft die Bedingung des nächsten Kapitels – solange keine
     Bedingungen eingetragen sind, passiert hier nichts. */
  var _t = 0, laufend = null;
  function tick(dt, spiel){
    spiel = spiel || {}; window.MUT_STORY._sp = spiel;   // nur zum Nachsehen in der Konsole
    try { dauerhaft(spiel) } catch(e) {}
    if (laufend) {   // Szene läuft
      try { if (laufend(dt, spiel) === true) laufend = null } catch(e) { window.MUT_STORY._fehler = String(e && e.stack || e) }
      return;
    }
    _t -= dt || 0.016; if (_t > 0) return; _t = 1;
    var n = kapitel(); if (n >= KAPITEL.length) return;   // Kreislauf – später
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
    var ring = new T.Mesh(new T.TorusGeometry(5, 1.1, 8, 24), mat(sp, '#5a9a4a')); g.add(ring);
    ['#e9a3bb', '#ffd23a', '#e0533d', '#f4f1ea', '#9b7fd6', '#e9a3bb', '#ffd23a', '#f4f1ea'].forEach(function(c, i){
      var a = i / 8 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(1.3, 8, 6), mat(sp, c));
      b.position.set(Math.cos(a) * 5, Math.sin(a) * 5, 1); g.add(b);
    });
    var sch = new T.Mesh(new T.BoxGeometry(2.4, 3.2, .6), mat(sp, '#e0533d')); sch.position.set(0, -5.6, 1); g.add(sch);
    g.rotation.y = -Math.PI / 2;   // zeigt ins Café
    return g;
  }

  /* ---------- Kapitel 1: Terrasse + Garten ----------
     Wann: erster Tag geschafft + mindestens eine Schicht, am nächsten Morgen (vor dem Aufmachen).
     Szene (ohne Worte): Spur aus Blütenblättern zur Terrassentür, die Blumenoma steht kurz dahinter
     und geht weg, sobald Paul näher kommt. An der Tür hängt ihr Kränzchen. Läuft Paul hin,
     geht die Tür auf, der Nebel über dem Garten zieht ab. Der hintere Obstgarten bleibt wie bisher
     an die Gartenstufe gebunden. */
  var TUER = [222, -119];          // Terrassentür (Schild „Terrasse“)
  function gartenBereit(sp){
    if (!ruhig(sp)) return false;
    var t1 = sp.gLS && sp.gLS('mut_t1', '') === 'fertig';
    var sch = sp.schichtenFertig ? sp.schichtenFertig() >= 1 : false;
    return t1 && sch;
  }
  function gartenSzene(sp, fertig){
    var T = sp.THREE, sc = sp.sc, teile = [], oma = null, phase = 'warten', zeit = 0;
    // Kränzchen an der Tür
    var kr = kraenzchen(sp); kr.position.set(TUER[0] + 2, 22, TUER[1]); sc.add(kr); teile.push(kr);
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
      kr.rotation.z = Math.sin(zeit * 1.6) * .08;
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
    _kr = kraenzchen(sp); _kr.position.set(TUER[0] + 2, 22, TUER[1]); sp.sc.add(_kr);
  }

  /* Hinweis für die Endkarte (ersetzt die alten Story-Hinweise im Story-Modus) */
  function chip(){ return '' }

  window.MUT_STORY = {
    BEREICHE: BEREICHE, KAPITEL: KAPITEL,
    kapitel: kapitel, offen: offen, zu: zu, weiter: weiter, tick: tick, chip: chip,
    /* zum Ausprobieren in der Konsole: MUT_STORY.setzen(3) → Kapitel 3, Seite lädt neu */
    setzen: function(n){ schreib(K_KAP, Math.max(0, Math.min(KAPITEL.length, +n || 0))); location.reload() }
  };
})();

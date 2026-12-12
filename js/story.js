/* ===== Neue Story „Paul allein im Café“ (12.12.2026) =====
   Ablauf (am Stück spielbar, zwischen zwei Kapiteln liegt immer eine Schicht):
   1 Garten (erster Tag geschafft) → 2 Gießkanne (3 Blumen in Vasen) → 3 Garderobe (einmal gegossen)
   → 4 Backstube + Gestalten (einmal umgezogen) → 5 Kuhweide (erster Kuchen gebacken)
   → 6 Rösterei (nach dem Melken einen Kuchen gebacken) → Finale (Blumenoma winkt) → freies Spiel.
   Jede Szene beginnt mit einem kurzen Kameraschwenk, bricht beim Aufmachen nicht ab, und jedes
   Fundstück landet als Andenken im Erinnerungsregal.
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
    hintergarten:   { name: 'Hinterer Garten',      zu: null },  // Rosenbogen: Obstgarten + Mischtopf (Spiel: mut_hg_auf)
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
    /* 13.12.2026 (Paul): neue Reihenfolge – Garten (gleich mit Gießkanne) → hinterer Garten (erst nur Farbe mischen)
       → Backstube (ab jetzt Obst ernten) → Kuhweide → Garderobe → Rösterei → Café gestalten → Finale */
    { id: 'garten',       oeffnet: ['garten'],        bedingung: gartenBereit, szene: gartenSzene, live: true },
    { id: 'giesskanne',   oeffnet: ['giesskanne'],    bedingung: kanneBereit,  szene: kanneSzene,  live: true },
    { id: 'hintergarten', oeffnet: ['hintergarten'],  bedingung: hgKapBereit,  szene: null,        live: true },
    { id: 'backstube',    oeffnet: ['backstube'],     bedingung: backBereit,   szene: backSzene,   live: true },
    { id: 'kuhweide',     oeffnet: ['kuhweide'],      bedingung: weideBereit,  szene: weideSzene,  live: true },
    { id: 'garderobe',    oeffnet: ['garderobe'],     bedingung: gardBereit,   szene: gardSzene,   live: true },
    { id: 'roesterei',    oeffnet: ['roesterei'],     bedingung: roestBereit,  szene: roestSzene,  live: true },
    { id: 'gestalten',    oeffnet: ['gestalten'],     bedingung: gestaltBereit, szene: gestaltSzene, live: true },
    { id: 'finale',       oeffnet: [],                bedingung: finaleBereit, szene: finaleSzene, live: true }
  ];

  /* Andenken im Erinnerungsregal – eins pro Kapitel */
  var ANDENKEN = [
    ['garten',     '💐', 'Blumenkränzchen', 'hing an der Terrassentür'],
    ['giesskanne', '🌸', 'Blütenblatt',     'lag um die Gießkanne'],
    ['hintergarten','🌹', 'Rosenblüte',     'vom Rosenbogen'],
    ['backstube',  '📜', 'Rezeptkärtchen',  'mit rotem Herz'],
    ['kuhweide',   '🔔', 'Kuhglocke',       'vom ausgebüxten Kälbchen'],
    ['garderobe',  '🗝️', 'Goldener Schlüssel', 'steckte in der Bar-Vase'],
    ['roesterei',  '🫘', 'Jutesäckchen',    'am Ende der Kaffeeduft-Spur'],
    ['gestalten',  '🖌️', 'Farbrolle',       'lehnte an der Staffelei'],
    ['finale',     '🌷', 'Letztes Kränzchen', 'von der Blumenoma']
  ];
  function regalHTML(){
    var n = kapitel();
    var k = ANDENKEN.map(function(a, i){
      var an = i < n;
      return '<div style="border:2.5px solid ' + (an ? '#1d1d1b' : '#c9bfae') + ';border-radius:12px;padding:7px 6px;text-align:center;background:' + (an ? '#fff' : '#efe7da') + ';min-width:0">'
        + '<div style="font-size:24px;line-height:1.1;' + (an ? '' : 'filter:grayscale(1);opacity:.35') + '">' + (an ? a[1] : '❔') + '</div>'
        + '<div style="font:800 11.5px/1.15 Archivo,sans-serif;color:' + (an ? '#1d1d1b' : '#9a8f80') + ';margin-top:3px">' + (an ? a[2] : '???') + '</div>'
        + '<div style="font:600 10px/1.15 Archivo,sans-serif;color:#7a6a58">' + (an ? a[3] : 'noch nicht gefunden') + '</div></div>';
    }).join('');
    return '<div style="font:900 10.5px Archivo,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#1d1d1b;text-align:left;margin:0 0 6px">🌸 Von der Blumenoma · ' + Math.min(n, ANDENKEN.length) + '/' + ANDENKEN.length + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px">' + k + '</div>';
  }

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
    if (KAPITEL[n].id === 'garderobe') schreib('mut_story_outfit0', outfitJetzt());
    try { KAPITEL[n].oeffnet.forEach(function(id){ var b = BEREICHE[id]; if (b && b.zu != null && _sp && _sp.zuFrei) _sp.zuFrei(_sp.ZU_ALLE[b.zu]) }) } catch(e) {}
    if (typeof KAPITEL[n].danach === 'function') { var k_ = KAPITEL[n]; setTimeout(function(){ try { k_.danach(_sp) } catch(e) {} }, 300) }
    return true;
  }

  /* Läuft jede Spielrunde mit. Prüft die Bedingung des nächsten Kapitels – solange keine
     Bedingungen eingetragen sind, passiert hier nichts. */
  var _t = 0, laufend = null, _sp = null;
  function tick(dt, spiel){
    spiel = spiel || {}; window.MUT_STORY._sp = spiel; _sp = spiel;   // nur zum Nachsehen in der Konsole
    try { dauerhaft(spiel) } catch(e) {}
    try { besuchTick(spiel, dt) } catch(e) {}
    try { omaWartet(spiel, dt) } catch(e) {}
    window.MUT_STORY._lauf = laufend ? (laufend._id || 'ja') : null;   // zum Nachsehen in der Konsole
    if (laufend) {   // Szene läuft
      try { if (laufend(dt, spiel) === true) laufend = null } catch(e) { window.MUT_STORY._fehler = String(e && e.stack || e) }
      return;
    }
    _t -= dt || 0.016; if (_t > 0) return; _t = 1;
    var n = kapitel(); if (n >= KAPITEL.length) return;   // alles offen → freies Spiel
    var k = KAPITEL[n];
    if (typeof k.bedingung === 'function' && k.bedingung(spiel)) {
      if (typeof k.szene === 'function') { laufend = k.szene(spiel, weiter); if (laufend) laufend._id = k.id } else weiter();
    }
  }

  /* ---------- Hilfen für Szenen ---------- */
  function ruhig(sp){ var S = sp.S; return !!(S && S.vorOffen && S.laeuft && !S.dialog && !S.szene && !S._fin && !(sp.introLaeuft && sp.introLaeuft())) }
  function abst(S, p){ return Math.hypot(S.px - p[0], S.pz - p[1]) }
  function mat(sp, c){ return new sp.THREE.MeshLambertMaterial({ color: c }) }
  // Kurzer Kameraschwenk zum Ort der Szene und zurück – das Zeichen ohne Worte, dass etwas passiert ist
  function schwenk(sp, P){
    var S = sp.S; if (!S || !P) return;
    var z = [P[0], P[1]]; S._kamZiel = z; S.stopp = Math.max(S.stopp || 0, 2.4);
    setTimeout(function(){ try { if (sp.S && sp.S._kamZiel === z) sp.S._kamZiel = null } catch(e) {} }, 2300);
  }
  function endeVon(id){ var L = lies(K_LOG, []), t = 0; if (Array.isArray(L)) L.forEach(function(x){ if (x && x.k === id) t = x.t || 0 }); return t }
  function outfitJetzt(){ try { var o = JSON.parse(localStorage.getItem('mut_outfit') || '{}') || {}; delete o._shirt26; return JSON.stringify(Object.keys(o).sort().map(function(k){ return [k, o[k]] })) } catch(e) { return '' } }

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
    schwenk(sp, TUER);

    function aufraeumen(alles){
      teile.forEach(function(m){ if (alles || m !== kr) m.parent && m.parent.remove(m) });
      if (!alles) _kr = kr;   // Kränzchen bleibt an der Tür
      if (oma && oma.parent) oma.parent.remove(oma);
    }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      // Blätter erscheinen nacheinander
      teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = Math.min(.9, Math.max(0, (zeit - m.userData.v) * 2)) });
      kr.rotation.z = Math.sin(zeit * 1.6) * .1;
      var d = abst(S, TUER);
      if (phase === 'warten' && d < 70) phase = 'oma_geht';
      /* 12.12.2026 (Paul): die Oma zieht quer durch den Garten zum verschlossenen Rosenbogentor (hinterer Obstgarten) und verschwindet dort im Nebel */
      if ((phase === 'oma_geht' || phase === 'auf') && oma) {
        if (!oma.userData._weg) oma.userData._weg = [[TUER[0] - 60, TUER[1] + 20], [130, -66], [-14, -66], [-18, -173], [-40, -173]];
        var W_ = oma.userData._weg, ziel = W_[0], dx = ziel[0] - oma.position.x, dz = ziel[1] - oma.position.z, dd = Math.hypot(dx, dz);
        if (dd < 2) { W_.shift(); if (!W_.length) { try { for (var q = 0; q < 8; q++) (sp2.funkeln || sp2.ploppen)(oma.position.x + (Math.random() - .5) * 10, 8 + Math.random() * 14, oma.position.z + (Math.random() - .5) * 10) } catch(e) {} oma.parent && oma.parent.remove(oma); oma = null } }
        else { var s = Math.min(dd, (phase === 'auf' ? 46 : 34) * dt); oma.position.x += dx / dd * s; oma.position.z += dz / dd * s; oma.rotation.y = Math.atan2(dx, dz); try { sp2.animiere(oma, true, dt) } catch(e) {} if (W_.length === 1) oma.scale.setScalar(Math.min(1, Math.max(.05, dd / 22))) }
        if (phase === 'auf' && oma) { S._kamZiel = [oma.position.x, oma.position.z]; S.stopp = Math.max(S.stopp || 0, .5) }
      }
      if (phase !== 'auf' && d < 16) {
        phase = 'auf'; zeit = 0;
        fertig();                                           // Kapitel 1 gespeichert → gartenOffen() ist jetzt wahr
        try { sp2.zuFrei(sp2.ZU_ALLE[0]) } catch(e) {}      // Nebel + Sperre über dem Garten weg
        try { [784, 988, 1175, 1568].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .2, 'triangle', .05) }, i * 110) }) } catch(e) {}
        try { for (var j = 0; j < 6; j++) sp2.schweben(TUER[0] - 10 - Math.random() * 40, TUER[1] + (Math.random() - .5) * 40, ['🌷', '🌸', '🌼'][j % 3], 20 + Math.random() * 15) } catch(e) {}
      }
      if (phase === 'auf') {
        teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = Math.max(0, .9 - zeit * .6) });
        if (zeit > 2 && !oma) { S._kamZiel = null; aufraeumen(false); return true }
        if (zeit > 16) { S._kamZiel = null; aufraeumen(false); return true }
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
  function kanneBereit(sp){ return ruhig(sp) && offen('garten') }   // 13.12.2026 (Paul): gleich wenn der Garten offen ist
  /* Hinterer Garten: das Spiel spielt die Rosenbogen-Szene, sobald die Story es erlaubt (hgDarf) – Kapitel fertig, wenn das Tor offen ist */
  function hgDarf(){ var sp = _sp; return !!(sp && sp.S && kapitel() === 2 && schichtSeither(sp) && gartenTagSchritt(sp) == null) }
  function hgKapBereit(sp){ try { return !!sp.gLS('mut_hg_auf', 0) } catch(e) { return false } }
  /* 12.12.2026 (Paul): der Garten-Tag ist gefüllt – erste 10 Blumen pflücken, 3 Vasen, die große Vase für die Bewohner (ohne Text, nur Symbole), dann die Oma an der Staffelei */
  function gartenTagSchritt(sp){
    var G = null, sm = null; try { G = sp.garten(); sm = sp.schmuck() } catch(e) {}
    var e = (G && G.ernte) || 0, v = sm ? (sm.alle || sm.ges || 0) : 0;
    if (!((G && G.nass) > 0)) return ['💧', 'Als Nächstes: Gieß das Beet im Garten'];
    if (e < 10) return ['🌼', 'Als Nächstes: Pflück die ersten Blumen im Garten (' + Math.min(10, e) + '/10)'];
    if (v < 3) return ['💐', 'Als Nächstes: Stell Blumen in Vasen (' + Math.min(3, v) + '/3)'];
    var bvAn = true; try { bvAn = sp.bvAn() } catch(x) {}
    if (bvAn && !sp.gLS('mut_story_bv', 0)) return ['🏥', ''];
    if (bvAn && !sp.gLS('mut_story_sto', 0)) return ['🎨', ''];
    return null;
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
    schwenk(sp, K);

    function kanneRuhig(){ if (km) { km.position.y = y0; km.rotation.z = 0; km.scale.setScalar(s0) } }
    function aufraeumen(){
      teile.forEach(function(m){ m.parent && m.parent.remove(m) });
      if (oma && oma.parent) oma.parent.remove(oma);
      kanneRuhig();
    }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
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

  /* Nach dem ersten Tag: die Oma wartet am Aufsteller, bis Paul aufmacht – dann ist sie die erste Kundin.
     Nach dem Neuladen steht sie wieder dort. */
  function omaWartet(sp, dt){
    if (!lies('mut_story_omaW', 0) || !sp.S || !sp.omaWarteMesh) return;
    var S = sp.S, m = sp.omaWarteMesh();
    if (!S.vorOffen) {                       // Schicht gestartet → sie kommt als erste Kundin rein
      if (m && m.parent) m.parent.remove(m);
      sp.omaWarteMesh(null); schreib('mut_story_omaW', 0);
      try { sp.ersteKundin() } catch(e) {}
      return;
    }
    if (S._fin) return;
    if (!m) { try { m = sp.storyOma(); m.position.set(sp.AUF_IN[0] + 12, 0, sp.AUF_IN[1] - 16); sp.sc.add(m); sp.omaWarteMesh(m) } catch(e) { return } }
    m.rotation.y = Math.atan2(S.px - m.position.x, S.pz - m.position.z);   // schaut Paul hinterher
    try { sp.animiere(m, false, dt) } catch(e) {}
  }

  /* „Als Nächstes“ für die Heute-Liste: sagt immer genau den nächsten Schritt der Story.
     Erst die Aufgabe im letzten Raum, dann „Mach auf – eine Schicht“, dann wartet am Morgen die Szene. */
  function naechstes(){
    var sp = _sp; if (!sp || !sp.S) return null;
    var n = kapitel(); if (n >= KAPITEL.length) return null;          // alles offen → freies Spiel
    if (laufend && laufend._id === 'backstube') return ['🫧', 'Als Nächstes: Spül das Geschirr in der Küche'];   // 12.12.2026 (Paul): an der Spüle findet Paul das Rezeptkärtchen
    if (laufend) return ['✨', 'Da ist etwas passiert – schau dich um'];
    var aufgabe = null;
    try {
      if (n === 0) { if (sp.gLS('mut_t1', '') !== 'fertig') return null }
      else if (n === 1) { aufgabe = ['🌱', 'Als Nächstes: Schau dich im Garten um'] }
      else if (n === 2) { aufgabe = gartenTagSchritt(sp); if (!aufgabe && schichtSeither(sp)) aufgabe = ['🌹', 'Als Nächstes: Schau mal zum Rosenbogen'] }
      else if (n === 3) { aufgabe = backTagSchritt(sp) }
      else if (n === 4) { if (!((+lies('mut_story_backT', 0) || 0) > endeVon('backstube'))) aufgabe = ['🍰', 'Als Nächstes: Back in der Backstube einen Kuchen'] }
      else if (n === 5) { if (hatSchluessel(sp)) aufgabe = ['🗝️', 'Als Nächstes: Der Schlüssel passt zur Garderobe']; else { var mk = +lies('mut_story_melkT', 0) || 0; if (!mk) aufgabe = ['🐄', 'Als Nächstes: Melk eine Kuh auf der Weide']; else if (!((+lies('mut_story_backT', 0) || 0) > mk)) aufgabe = ['🍰', 'Als Nächstes: Back einen Kuchen mit frischer Milch'] } }
      else if (n === 6) { var alt = lies('mut_story_outfit0', null), sm3 = sp.schmuck(), G3 = sp.garten(); if (alt == null || outfitJetzt() === alt) aufgabe = ['👕', 'Als Nächstes: Zieh dich in der Garderobe um']; else if ((sm3.alle || sm3.ges || 0) < 5) aufgabe = ['💐', 'Als Nächstes: Stell Blumen in Vasen (' + Math.min(5, sm3.alle || sm3.ges || 0) + '/5)']; else if ((G3.ernte || 0) < 50) aufgabe = ['🌼', 'Als Nächstes: Pflück Blumen – Garten-Stufe 3 (' + Math.min(50, G3.ernte || 0) + '/50)'] }
    } catch(e) {}
    if (aufgabe) return aufgabe;
    if (n === 0 && lies('mut_story_omaW', 0)) return ['☕', 'Als Nächstes: Mach auf – die Oma wartet'];
    if (n === 0 ? !((sp.schichtenFertig && sp.schichtenFertig()) >= 1) : !schichtSeither(sp)) return ['☕', n === 0 ? 'Als Nächstes: Mach auf – schaff deine erste Schicht' : 'Als Nächstes: Mach auf – schaff eine Schicht'];
    return ['🌙', 'Morgen früh wartet eine Überraschung'];
  }
  /* Hinweis für die Endkarte nach der Schicht */
  function chip(){ var x = naechstes(); return x && x[0] !== '✨' ? x[0] + ' ' + x[1].replace(/^Als Nächstes: /, '') : '' }

  window.MUT_STORY = {
    BEREICHE: BEREICHE, KAPITEL: KAPITEL,
    kapitel: kapitel, offen: offen, hgDarf: hgDarf, zu: zu, weiter: weiter, tick: tick, chip: chip, regalHTML: regalHTML, naechstes: naechstes,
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
  /* 12.12.2026 (Paul): der Tag mit der Gießkanne ist gefüllt – gießen, Garten auf Stufe 2 (15 Blumen), der Haltestellen-Oma drei Blumen bringen; erst dann wieder eine Schicht */
  function kanneTagFertig(sp){
    var G = null; try { G = sp.garten() } catch(e) {}
    if (!G || !((G.nass || 0) > 0)) return false;
    if ((G.ernte || 0) < 15) return false;
    var h = 0; try { h = sp.gLS('mut_halt_erst', 0) } catch(e) {}
    return !!h;
  }
  function gardBereit(sp){
    if (hatSchluessel(sp)) return true;
    var melk = +lies('mut_story_melkT', 0) || 0;
    return ruhig(sp) && schichtSeither(sp) && melk > 0 && (+lies('mut_story_backT', 0) || 0) > melk;   // 13.12.2026: nach der Kuhweide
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
      /* 12.12.2026 (Paul): schöner – goldener Lichtstrahl aus der Vase, Funkeln kreist um den Schlüssel (keine grünen Smileys) */
      var strahl = new T.Mesh(new T.CylinderGeometry(3.2, 5.5, 70, 20, 1, true), new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }));
      strahl.position.set(V[0], 35 + 18, V[1]); sc.add(strahl); teile.push(strahl);
      try { sp.ton(1568, .4, 'sine', .035); setTimeout(function(){ sp.ton(2093, .5, 'sine', .03) }, 200) } catch(e) {}
      schwenk(sp, B);
    }
    function aufraeumen(){ teile.forEach(function(m){ m.parent && m.parent.remove(m) }); teile = [] }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (phase === 'vase') {
        key.position.y = 40 + Math.sin(zeit * 2.4) * 3; key.rotation.y += dt * 1.8;
        if (teile[1]) teile[1].material.opacity = .25 + .15 * Math.sin(zeit * 3);
        if (teile[2]) { teile[2].material.opacity = .1 + .08 * Math.sin(zeit * 2.2); teile[2].rotation.y += dt * .6 }
        key.scale.setScalar(2.4 * (1 + .06 * Math.sin(zeit * 4)));
        funkT -= dt; if (funkT <= 0) { funkT = .13; try { var a_ = zeit * 3.1, r_ = 7 + Math.sin(zeit * 1.7) * 2; (sp2.funkeln || sp2.ploppen)(V[0] + Math.cos(a_) * r_, key.position.y - 2 + Math.sin(zeit * 5) * 3, V[1] + Math.sin(a_) * r_) } catch(e) {} }
        if (abst(S, B) < 22) {
          aufraeumen();
          try { sp2.gSet('mut_schluessel', 1) } catch(e) {}   // ab hier übernimmt das Spiel: Schlüssel in der Hand, Funkeln an der Tür
          try { [784, 988, 1175, 1568].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .16, 'triangle', .05) }, i * 90) }) } catch(e) {}
          try { for (var i = 0; i < 18; i++) { var w_ = i / 18 * 6.283; (sp2.funkeln || sp2.ploppen)(S.px + Math.cos(w_) * (6 + (i % 3) * 4), 30 + (i % 4) * 3, S.pz + Math.sin(w_) * (6 + (i % 3) * 4)) } } catch(e) {}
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
     Wann: Paul hat sich in der Garderobe einmal umgezogen, und seit Kapitel 3 ist eine Schicht vorbei.
     Szene (ohne Worte): Eine Spur aus Mehl führt durchs Café zur Backstubentür. Davor liegt ein
     Rezeptkärtchen mit rotem Herz – die Handschrift der Blumenoma. Paul hebt es auf → der Nebel über
     der Backstube zieht ab. Die Backstube ist offen, die Staffelei frei
     (erste Farbe Kirschrot, wie bisher) und an der Backstubentür steigen Funken auf. */
  var BS_TUER = [334, 328];
  function backBereit(sp){ return ruhig(sp) && schichtSeither(sp) && backTagSchritt(sp) == null }
  /* 13.12.2026 (Paul): Tag nach dem Rosenbogen – erste Farbe mischen, Garten auf Stufe 2, an der Haltestelle vorbeischauen */
  function backTagSchritt(sp){
    var G = null, F = 0; try { G = sp.garten(); F = sp.flaschenN() } catch(e) {}
    if (!F && !sp.gLS('mut_faerb_erst', 0)) return ['🧪', 'Als Nächstes: Misch deine erste Farbe im Mischtopf'];
    if (((G && G.ernte) || 0) < 15) return ['🌼', 'Als Nächstes: Pflück Blumen – der Garten wächst (' + Math.min(15, (G && G.ernte) || 0) + '/15)'];
    if (!sp.gLS('mut_halt_erst', 0)) return ['🚏', 'Als Nächstes: Schau mal an der Haltestelle vorbei'];
    return null;
  }
  /* 12.12.2026 (Paul): der Tag der Garderobe ist gefüllt – umziehen, fünf Blumen in Vasen, Garten auf Stufe 3 (50 Blumen) */
  function gardTagFertig(sp){
    var sm = null, G = null; try { sm = sp.schmuck(); G = sp.garten() } catch(e) {}
    return !!sm && (sm.alle || sm.ges || 0) >= 5 && !!G && (G.ernte || 0) >= 50;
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
    schwenk(sp, K);
    function aufraeumen(){ teile.forEach(function(m){ m.parent && m.parent.remove(m) }); teile = [] }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (fertigT >= 0) { fertigT += dt; if (fertigT > .6 && fertig) { var f_ = fertig; fertig = null; f_() } return fertigT > 1 && !fertig }   /* 13.12.2026: Kapitel genau einmal speichern (Spielzeit statt setTimeout – sonst konnte die Szene neu starten und mehrere Kapitel überspringen) */
      teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = Math.min(.85, Math.max(0, (zeit - m.userData.v) * 2)) });
      kt.position.y = 2 + Math.abs(Math.sin(zeit * 2.2)) * 1.5;
      if (abst(S, K) < 16 || abst(S, [331, 308]) < 22) {   // auch wer nur zum Spülen kommt, findet das Kärtchen
        aufraeumen(); fertigT = 0;
        try { [659, 784, 1047, 1319].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .22, 'triangle', .05) }, i * 120) }) } catch(e) {}
        try { for (var j = 0; j < 8; j++) sp2.ploppen(S.px + (Math.random() - .5) * 14, 32, S.pz + (Math.random() - .5) * 14, true) } catch(e) {}
      }
      return false;
    };
  }
  KAPITEL[3].danach = function(sp){   // Funken an der Backstubentür
    try { [784, 1047, 1319, 1568].forEach(function(f, i){ setTimeout(function(){ sp.ton(f, .2, 'triangle', .05) }, i * 110) }) } catch(e) {}
    try { for (var i = 0; i < 12; i++) (function(i){ setTimeout(function(){ sp.ploppen(BS_TUER[0] + (Math.random() - .5) * 16, 30, BS_TUER[1] + (Math.random() - .5) * 16, true) }, i * 70) })(i) } catch(e) {}
  };

  /* ---------- Gemeinsames für Kapitel 5 + 6 ---------- */
  // Merkt sich, ob Paul schon in einem freigeschalteten Raum war (mut_story_war_<raum>)
  var _bt = 0;
  function besuchTick(sp, dt){
    var S = sp.S; if (!S || !sp.ZU_ALLE) return;
    _bt -= dt || .016; if (_bt > 0) return; _bt = .5;
    // erster/letzter gebackener Kuchen (Kuchenstapel) und erstes Melken
    try { var KV = JSON.parse(localStorage.getItem('mut_kvorrat') || '[]'), mx = +lies('mut_story_backT', 0) || 0;
      if (Array.isArray(KV)) KV.forEach(function(x){ if (x && x.t > mx) mx = x.t }); if (mx > (+lies('mut_story_backT', 0) || 0)) schreib('mut_story_backT', mx) } catch(e) {}
    try { if (!lies('mut_story_melkT', 0)) { var ML = JSON.parse(localStorage.getItem('mut_kuhmilch') || '{}'); if (ML && Object.keys(ML).length) schreib('mut_story_melkT', Date.now()) } } catch(e) {}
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
  // Ein Fundstück, das hüpft und funkelt; aufheben → Kapitel fertig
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
      if (fertigT >= 0) { fertigT += dt; if (fertigT > .6 && fertig) { var f_ = fertig; fertig = null; f_() } return fertigT > 1 && !fertig }   /* 13.12.2026: Kapitel genau einmal speichern (Spielzeit statt setTimeout – sonst konnte die Szene neu starten und mehrere Kapitel überspringen) */
      ding.position.y = 2 + Math.abs(Math.sin(zeit * 2.2)) * 2.5; ding.rotation.y += dt * .8;
      glanz.material.opacity = .22 + .14 * Math.sin(zeit * 3);
      funkT -= dt; if (funkT <= 0) { funkT = .8; try { sp2.ploppen(P[0] + (Math.random() - .5) * 10, 18, P[1] + (Math.random() - .5) * 10, true) } catch(e) {} }
      if (abst(S, P) < 16) {
        weg(); fertigT = 0;
        try { [659, 784, 1047, 1319].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .22, 'triangle', .05) }, i * 120) }) } catch(e) {}
        try { for (var j = 0; j < 8; j++) sp2.ploppen(S.px + (Math.random() - .5) * 14, 32, S.pz + (Math.random() - .5) * 14, true) } catch(e) {}
      }
      return false;
    };
  }
  function funkenBei(sp, x, z, n){
    try { for (var i = 0; i < (n || 12); i++) (function(i){ setTimeout(function(){ sp.ploppen(x + (Math.random() - .5) * 20, 30, z + (Math.random() - .5) * 20, true) }, i * 70) })(i) } catch(e) {}
  }

  /* ---------- Kapitel 5: Kuhweide ----------
     Wann: Der erste Kuchen ist gebacken, und seit Kapitel 4 ist eine Schicht vorbei.
     Szene: Ein Kälbchen ist aus dem Nebel in die Backstube gebüxt. Es bimmelt und läuft immer ein
     Stück voraus, sobald Paul näher kommt – nach hinten Richtung Weide. Dort verschwindet es im Nebel
     und verliert seine Kuhglocke. Paul hebt sie auf → der Nebel zieht ab, die Kuhweide ist offen. */
  function weideBereit(sp){ return ruhig(sp) && schichtSeither(sp) && (+lies('mut_story_backT', 0) || 0) > endeVon('backstube') }
  function glocke(sp){
    var T = sp.THREE, g = new T.Group();
    var gl = new T.Mesh(new T.CylinderGeometry(2.2, 4, 6, 14, 1, true), mat(sp, '#d8a92c')); gl.position.y = 4; gl.material.side = T.DoubleSide; g.add(gl);
    var kp = new T.Mesh(new T.SphereGeometry(2.2, 10, 8), mat(sp, '#d8a92c')); kp.position.y = 7; kp.scale.y = .5; g.add(kp);
    var bd = new T.Mesh(new T.TorusGeometry(2.6, .6, 6, 18), mat(sp, '#e0533d')); bd.position.y = 8.6; g.add(bd);
    var bl = new T.Mesh(new T.SphereGeometry(1.1, 8, 6), mat(sp, '#ffd23a')); bl.position.set(2.4, 9.2, 1); g.add(bl);
    for (var i = 0; i < 6; i++) { var p = new T.Mesh(new T.SphereGeometry(.8, 6, 5), mat(sp, '#f4f1ea')); var a = i / 6 * Math.PI * 2; p.position.set(2.4 + Math.cos(a) * 1.4, 9.2 + Math.sin(a) * 1.4, 1); g.add(p) }
    g.scale.setScalar(1.3); return g;
  }
  function kaelbchen(sp){
    var K = null; try { K = sp.kuehe() } catch(e) {}
    var vorl = null; if (K && K.length) { vorl = K.filter(function(k){ return (k.s || 1) < .8 })[0] || K[0] }
    var g = null;
    if (vorl && vorl.g) { g = vorl.g.clone(true); g.scale.setScalar(.6); g.rotation.set(0, 0, 0) }
    else {   // Ersatz: einfaches Kälbchen aus Kugeln
      var T = sp.THREE; g = new T.Group();
      var k = new T.Mesh(new T.SphereGeometry(5, 12, 8), mat(sp, '#fffaf2')); k.scale.set(1.5, 1, 1); k.position.y = 7; g.add(k);
      var f = new T.Mesh(new T.SphereGeometry(2, 8, 6), mat(sp, '#3b2f2a')); f.position.set(-2, 10, 3); g.add(f);
      var h = new T.Mesh(new T.SphereGeometry(3, 10, 8), mat(sp, '#fffaf2')); h.position.set(8, 9, 0); g.add(h);
    }
    return g;
  }
  function weideSzene(sp, fertig){
    var r = sp.ZU_ALLE[3], mx = (r[0] + r[2]) / 2;
    var weg = [platz(sp, [mx - 20, r[1] + 70]), platz(sp, [mx, r[1] + 120]), platz(sp, [mx, r[3] - 22]), [mx, r[3] + 30]];
    var kalb = kaelbchen(sp), sc = sp.sc, i = 0, zeit = 0, bimT = 0, fund = null;
    kalb.position.set(weg[0][0], 0, weg[0][1]); sc.add(kalb); i = 1;
    try { sp.ton(140, .4, 'sawtooth', .035) } catch(e) {}
    schwenk(sp, weg[0]);
    return function(dt, sp2){
      if (fund) return fund(dt, sp2);
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      var p = kalb.position, z = weg[i], dx = z[0] - p.x, dz = z[1] - p.z, d = Math.hypot(dx, dz);
      var paulNah = Math.hypot(S.px - p.x, S.pz - p.z) < 50;
      if (d > 1.5 && (paulNah || i === weg.length - 1)) {      // läuft voraus, wenn Paul kommt
        var st = Math.min(d, 46 * dt); p.x += dx / d * st; p.z += dz / d * st;
        kalb.rotation.y = Math.atan2(dx, dz) - Math.PI / 2; p.y = Math.abs(Math.sin(zeit * 12)) * 1.4;
        bimT -= dt; if (bimT <= 0) { bimT = .45; try { sp2.ton(1760 + Math.random() * 200, .08, 'triangle', .03) } catch(e) {} }
      } else { p.y = 0; if (d <= 1.5 && i < weg.length - 1) i++ }
      if (!paulNah && d <= 1.5 && Math.random() < dt * .4) { try { sp2.ton(150, .35, 'sawtooth', .03) } catch(e) {} }   // muht, wenn Paul trödelt
      if (i === weg.length - 1 && d <= 1.5) {    // im Nebel verschwunden → Glocke bleibt liegen
        kalb.parent && kalb.parent.remove(kalb);
        fund = fundSzene(sp2, fertig, glocke(sp2), weg[2], [1760, 1568]);
      }
      return false;
    };
  }
  KAPITEL[4].danach = function(sp){
    try { sp.ton(140, .5, 'sawtooth', .04); setTimeout(function(){ sp.ton(110, .6, 'sawtooth', .035) }, 300) } catch(e) {}
    var r = sp.ZU_ALLE[4]; funkenBei(sp, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 14);
  };

  /* ---------- Kapitel 6: Rösterei ----------
     Wann: Paul hat gemolken und danach einen Kuchen gebacken, seit Kapitel 5 eine Schicht.
     Szene: Kaffeeduft zieht durchs Café – kleine Duftwölkchen, eins nach dem anderen, immer wenn
     Paul beim letzten ankommt. Die Spur führt über die Weide zu einem Jutesäckchen mit grünen Bohnen
     und rotem Herz. Paul hebt es auf → der Nebel zieht ab, die Rösterei ist offen. */
  function roestBereit(sp){
    if (!ruhig(sp) || !schichtSeither(sp)) return false;
    var alt = lies('mut_story_outfit0', null);
    if (alt == null) { schreib('mut_story_outfit0', outfitJetzt()); return false }
    return outfitJetzt() !== alt && gardTagFertig(sp);   // 13.12.2026: nach der Garderobe
  }
  /* 13.12.2026 (Paul): Café gestalten als eigenes Kapitel nach der Rösterei – an der Staffelei lehnt eine Farbrolle */
  function gestaltBereit(sp){ return ruhig(sp) && schichtSeither(sp) }
  function rolle(sp){
    var T = sp.THREE, g = new T.Group();
    var w = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 8, 14), mat(sp, '#e0533d')); w.rotation.z = Math.PI / 2; w.position.y = 2.4; g.add(w);
    var b = new T.Mesh(new T.BoxGeometry(.7, 7, .7), mat(sp, '#8a5a35')); b.position.set(0, 7, 0); g.add(b);
    var h = new T.Mesh(new T.CylinderGeometry(.9, .9, 4, 10), mat(sp, '#1d1d1b')); h.position.set(0, 11.5, 0); g.add(h);
    return g;
  }
  function gestaltSzene(sp, fertig){
    return fundSzene(sp, function(){ try { sp.malLos() } catch(e) {} fertig() }, rolle(sp), [84, 166], [784, 1047, 1319]);
  }
  function sack(sp){
    var T = sp.THREE, g = new T.Group();
    var s_ = new T.Mesh(new T.CylinderGeometry(4, 4.8, 8, 12), mat(sp, '#b08a5a')); s_.position.y = 4; g.add(s_);
    var z = new T.Mesh(new T.SphereGeometry(4.1, 12, 8), mat(sp, '#b08a5a')); z.position.y = 8; z.scale.y = .35; g.add(z);
    for (var i = 0; i < 7; i++) { var b = new T.Mesh(new T.SphereGeometry(.9, 6, 5), mat(sp, '#8fb36a')); var a = i / 7 * Math.PI * 2; b.position.set(Math.cos(a) * 2, 9, Math.sin(a) * 2); b.scale.set(1, .6, 1.3); g.add(b) }
    var h = new T.Mesh(new T.BoxGeometry(2.6, 2.6, .5), mat(sp, '#e0533d')); h.position.set(4.6, 6, 0); h.rotation.z = Math.PI / 4; g.add(h);
    return g;
  }
  function duft(sp){
    var T = sp.THREE, g = new T.Group();
    for (var i = 0; i < 3; i++) {
      var m = new T.Mesh(new T.SphereGeometry(2.6 - i * .5, 10, 8), new T.MeshBasicMaterial({ color: i ? '#c9a36a' : '#9a6a3c', transparent: true, opacity: .5, depthWrite: false }));
      m.userData.ph = i * 2.1; g.add(m);
    }
    return g;
  }
  function roestSzene(sp, fertig){
    var b = sp.ZU_ALLE[3], w = sp.ZU_ALLE[4], r = sp.ZU_ALLE[5], bx = (b[0] + b[2]) / 2;
    var ende = platz(sp, [w[2] - 40, Math.max(w[1], r[1]) + 50]);
    var spur = [[262, 300], [BS_TUER[0], BS_TUER[1] + 6], [bx, b[1] + 120], [bx, b[3] - 22], [ende[0], w[1] + 20]].map(function(p){ return platz(sp, p) });
    var sc = sp.sc, wolken = [], i = 0, zeit = 0, fund = null;
    function zeig(k){ var d = duft(sp); d.position.set(spur[k][0], 8, spur[k][1]); sc.add(d); wolken.push(d); try { sp.ton(880 + k * 90, .25, 'sine', .03) } catch(e) {} }
    zeig(0); schwenk(sp, spur[0]);
    return function(dt, sp2){
      if (fund) return fund(dt, sp2);
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      wolken.forEach(function(d){ d.children.forEach(function(m){ var q = ((zeit + m.userData.ph) % 3) / 3; m.position.set(Math.sin((zeit + m.userData.ph) * 2) * 2, q * 18, 0); m.material.opacity = .5 * (1 - q) }) });
      if (Math.hypot(S.px - spur[i][0], S.pz - spur[i][1]) < 28) {
        i++;
        if (i < spur.length) zeig(i);
        else {   // Ende der Spur → Säckchen
          wolken.forEach(function(d){ d.parent && d.parent.remove(d) }); wolken = [];
          fund = fundSzene(sp2, fertig, sack(sp2), ende, [784, 988, 1319]);
        }
      }
      return false;
    };
  }
  KAPITEL.filter(function(k){ return k.id === 'roesterei' })[0].danach = function(sp){
    var r = sp.ZU_ALLE[5]; funkenBei(sp, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 16);
  };

  /* ---------- Finale ----------
     Wann: Die Rösterei ist offen, und seitdem ist eine Schicht vorbei.
     Szene: Die Blumenoma steht auf der Terrasse – diesmal bleibt sie. Kommt Paul näher, winkt sie,
     dreht sich um und geht durch den Garten davon. Wo sie stand, liegt ein letztes Kränzchen.
     Paul hebt es auf → Konfetti, kleine Melodie. Ab hier freies Spiel. */
  function finaleBereit(sp){ return ruhig(sp) && schichtSeither(sp) }
  function finaleSzene(sp, fertig){
    var sc = sp.sc, P = platz(sp, [TUER[0] - 32, TUER[1] - 14]), oma = null, phase = 'warten', zeit = 0, fund = null;
    try { oma = sp.storyOma(); oma.position.set(P[0], 0, P[1]); oma.rotation.y = Math.PI / 2; sc.add(oma) } catch(e) {}
    try { [659, 880].forEach(function(f, i){ setTimeout(function(){ sp.ton(f, .6, 'sine', .035) }, i * 260) }) } catch(e) {}
    schwenk(sp, P);
    return function(dt, sp2){
      if (fund) return fund(dt, sp2);
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (!oma) { fund = finaleFund(sp2, fertig, P); return false }
      var arm = null; try { arm = oma.userData.arme[1] } catch(e) {}
      if (phase === 'warten') {
        oma.rotation.y = Math.atan2(S.px - oma.position.x, S.pz - oma.position.z);   // schaut zu Paul
        if (Math.hypot(S.px - P[0], S.pz - P[1]) < 60) { phase = 'winkt'; zeit = 0; try { sp2.ton(1047, .3, 'triangle', .04) } catch(e) {} }
      } else if (phase === 'winkt') {
        if (arm) arm.rotation.z = -2.4 + Math.sin(zeit * 9) * .35;
        if (zeit > 2.6) { phase = 'geht'; if (arm) arm.rotation.z = 0 }
      } else {
        var ziel = [P[0] - 110, P[1] - 110], dx = ziel[0] - oma.position.x, dz = ziel[1] - oma.position.z, dd = Math.hypot(dx, dz);
        if (dd < 2) { oma.parent && oma.parent.remove(oma); oma = null }
        else { var st = Math.min(dd, 30 * dt); oma.position.x += dx / dd * st; oma.position.z += dz / dd * st; oma.rotation.y = Math.atan2(dx, dz); try { sp2.animiere(oma, true, dt) } catch(e) {} }
      }
      return false;
    };
  }
  function finaleFund(sp, fertig, P){
    var kr = kraenzchen(sp); kr.rotation.set(-Math.PI / 2, 0, 0); kr.scale.setScalar(.8);
    var f = fundSzene(sp, function(){
      fertig();
      try { sp.konfetti() } catch(e) {}
      try { [523, 659, 784, 1047, 1319, 1568].forEach(function(x, i){ setTimeout(function(){ sp.ton(x, .25, 'triangle', .05) }, 300 + i * 130) }) } catch(e) {}
    }, kr, P, [1319, 1568]);
    return f;
  }
})();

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
    /* 13.12.2026 (Paul, Test): Garten-Szene (mit Gießkanne) → Garderobe (Omas Schlüssel in der Tür) → hinterer Garten
       → Backstube → Kuhweide → Rösterei → Café gestalten → Finale. Vor dem Garten: Sie an der Kuhweide. */
    { id: 'garten',       oeffnet: ['garten'],        bedingung: gartenBereit, szene: gartenSzene, live: true },
    { id: 'giesskanne',   oeffnet: ['giesskanne'],    bedingung: kanneBereit,  szene: null,        live: true },
    { id: 'garderobe',    oeffnet: ['garderobe'],     bedingung: gardBereit,   szene: gardSzene,   live: true },
    { id: 'hintergarten', oeffnet: ['hintergarten'],  bedingung: hgKapBereit,  szene: null,        live: true },
    { id: 'backstube',    oeffnet: ['backstube'],     bedingung: backBereit,   szene: backSzene,   live: true },
    { id: 'kuhweide',     oeffnet: ['kuhweide'],      bedingung: weideBereit,  szene: weideSzene,  live: true },
    { id: 'roesterei',    oeffnet: ['roesterei'],     bedingung: roestBereit,  szene: roestSzene,  live: true },
    { id: 'gestalten',    oeffnet: ['gestalten'],     bedingung: gestaltBereit, szene: gestaltSzene, live: true },
    { id: 'finale',       oeffnet: [],                bedingung: finaleBereit, szene: finaleSzene, live: true }
  ];
  /* 13.12.2026: Fortschritt als Liste erledigter Kapitel (statt Nummer) – so kann die Reihenfolge sich ändern, ohne Spielstände kaputt zu machen */
  var K_FERTIG = 'mut_story_fertig', ALT_REIHE = ['garten','giesskanne','hintergarten','backstube','kuhweide','garderobe','roesterei','gestalten','finale'];
  function fertigL(){ var d = lies(K_FERTIG, null); if (!Array.isArray(d)) { var n = +lies(K_KAP, 0) || 0; d = ALT_REIHE.slice(0, Math.max(0, Math.min(ALT_REIHE.length, n))); schreib(K_FERTIG, d) } return d }
  function istFertig(id){ return fertigL().indexOf(id) >= 0 }
  /* 13.12.2026 (Paul): Wie weit die Story geht, stellt die Kommandozentrale ein („Story bis …“, Schlüssel story_bis).
     Live ohne Einstellung: bis einschließlich Garderobe. Testseite: ganze Story – oder ?bis=garderobe zum Ausprobieren (bleibt gemerkt, ?bis=alles zurück). */
  function grenzeId(){
    var q = (location.search.match(/[?&]bis=([a-z]+)/) || [])[1];
    var test = location.pathname.indexOf('paul-test') >= 0;
    if (test) { if (q) { if (q === 'alles') { try { localStorage.removeItem('mut_story_bis_test') } catch(e) {} } else schreib('mut_story_bis_test', q) } var t = lies('mut_story_bis_test', null); return t || 'finale' }
    var z = lies('mutz_k', {}) || {}; return z.story_bis || 'garderobe';
  }
  try { grenzeId() } catch(e) {}   // ?bis=… gleich beim Laden merken
  function grenzeIdx(){ var id = grenzeId(); if (id === 'garten') id = 'giesskanne'; for (var i = 0; i < KAPITEL.length; i++) if (KAPITEL[i].id === id) return i; return KAPITEL.length - 1 }
  function hinterGrenze(n){ return n > grenzeIdx() && n < KAPITEL.length }   // Story pausiert hier (Fortsetzung folgt)
  function naechsteId(){ var n = kapitel(); return n < KAPITEL.length && !hinterGrenze(n) ? KAPITEL[n].id : null }

  /* Andenken im Erinnerungsregal – eins pro Kapitel */
  var ANDENKEN = [
    ['garten',     '💐', 'Blumenkränzchen', 'hing an der Terrassentür'],
    ['giesskanne', '🌸', 'Blütenblatt',     'lag um die Gießkanne'],
    ['hintergarten','🌹', 'Rosenblüte',     'vom Rosenbogen'],
    ['backstube',  '📜', 'Rezeptkärtchen',  'mit rotem Herz'],
    ['kuhweide',   '🔔', 'Kuhglocke',       'vom ausgebüxten Kälbchen'],
    ['garderobe',  '🗝️', 'Omas Schlüssel',  'steckte in der Garderobentür'],
    ['roesterei',  '🫘', 'Jutesäckchen',    'am Ende der Kaffeeduft-Spur'],
    ['gestalten',  '🖌️', 'Farbrolle',       'lehnte an der Staffelei'],
    ['finale',     '🌷', 'Letztes Kränzchen', 'von der Blumenoma']
  ];
  function regalHTML(){
    var n = fertigL().length;
    var k = ANDENKEN.map(function(a, i){
      var an = istFertig(a[0]);
      return '<div style="border:2.5px solid ' + (an ? '#1d1d1b' : '#c9bfae') + ';border-radius:12px;padding:7px 6px;text-align:center;background:' + (an ? '#fff' : '#efe7da') + ';min-width:0">'
        + '<div style="font-size:24px;line-height:1.1;' + (an ? '' : 'filter:grayscale(1);opacity:.35') + '">' + (an ? a[1] : '❔') + '</div>'
        + '<div style="font:800 11.5px/1.15 Archivo,sans-serif;color:' + (an ? '#1d1d1b' : '#9a8f80') + ';margin-top:3px">' + (an ? a[2] : '???') + '</div>'
        + '<div style="font:600 10px/1.15 Archivo,sans-serif;color:#7a6a58">' + (an ? a[3] : 'noch nicht gefunden') + '</div></div>';
    }).join('');
    return '<div style="font:900 10.5px Archivo,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#1d1d1b;text-align:left;margin:0 0 6px">🌸 Von der Blumenoma · ' + Math.min(n, ANDENKEN.length) + '/' + ANDENKEN.length + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px">' + k + '</div>';
  }

  function kapitel(){ var d = fertigL(); for (var i = 0; i < KAPITEL.length; i++) if (d.indexOf(KAPITEL[i].id) < 0) return i; return KAPITEL.length }

  function offen(id){
    var d = fertigL();
    for (var i = 0; i < KAPITEL.length; i++) if (d.indexOf(KAPITEL[i].id) >= 0 && KAPITEL[i].oeffnet.indexOf(id) >= 0) return true;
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
    var d_ = fertigL().slice(); if (d_.indexOf(KAPITEL[n].id) < 0) d_.push(KAPITEL[n].id); schreib(K_FERTIG, d_); schreib(K_KAP, d_.length);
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
    try { if (!laufend) { hundRuf(spiel); skizze2Tick(spiel, dt) } } catch(e) {}
    window.MUT_STORY._lauf = laufend ? (laufend._id || 'ja') : null;   // zum Nachsehen in der Konsole
    if (laufend) {   // Szene läuft
      try { if (laufend(dt, spiel) === true) laufend = null } catch(e) { window.MUT_STORY._fehler = String(e && e.stack || e) }
      return;
    }
    _t -= dt || 0.016; if (_t > 0) return; _t = 1;
    var n = kapitel(); if (n >= KAPITEL.length) return;   // alles offen → freies Spiel
    if (hinterGrenze(n)) { if (lies('mut_story_schluss', '') !== grenzeId() && schlussBereit(spiel)) { laufend = schlussSzene(spiel); if (laufend) laufend._id = 'schluss' } return }   // Story bis hier – Schlussmoment, dann freies Spiel
    var k = KAPITEL[n];
    if (spiel.S && spiel.S._fin) return;   // 16.12.2026 (Paul): eine Oma, ein Ort – während des Aufsteller-Moments startet keine Story-Szene
    if (typeof k.bedingung === 'function' && k.bedingung(spiel)) {
      if (typeof k.szene === 'function') { laufend = k.szene(spiel, weiter); if (laufend) laufend._id = k.id } else weiter();
    }
  }

  /* ---------- Hilfen für Szenen ---------- */
  function ruhig(sp){ var S = sp.S; return !!(S && S.vorOffen && S.laeuft && !S.dialog && !S.szene && !S._fin && !(sp.introLaeuft && sp.introLaeuft())) }
  function abst(S, p){ return Math.hypot(S.px - p[0], S.pz - p[1]) }
  function mat(sp, c){ return new sp.THREE.MeshLambertMaterial({ color: c }) }
  /* 13.12.2026 abends (Paul): kein Kameraschwenk mehr – statt dessen fliegen alle 5 Symbole zum Ort (Key-Moment), einer als Begleiter vor Paul.
     Nur der Schwenk zu Ihr auf der Parkbank in der Garten-Szene bleibt (läuft in der Szene selbst). */
  function schwenk(sp, P){
    var S = sp.S; if (!S || !P) return;
    S._keyZiel = [P[0], P[1], Date.now()];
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
  /* 15.12.2026 (Paul): nach der Probeschicht ging der Garten schon auf, während die Oma noch am Aufsteller wartete.
     Der Garten kommt erst, wenn die Schicht mit der Oma als erster Kundin geschafft ist. */
  function omaSchichtDurch(sp){                               // die Schicht zählt schon beim Aufmachen – sobald sie mit der Oma läuft, ist danach der Garten dran
    /* 16.12.2026 (Paul): erst wenn der Aufsteller-Moment ganz durch ist (Pulli da, Oma nicht mehr wartend, nichts mehr fällig) */
    return !lies('mut_story_omaW', 0) && !lies('mut_story_omaFaellig', 0) && !!(sp.gLS && sp.gLS('mut_legende', 0)) && !(sp.S && sp.S._fin);
  }
  function gartenBereit(sp){
    if (!ruhig(sp)) return false;
    var t1 = sp.gLS && sp.gLS('mut_t1', '') === 'fertig';
    var sch = sp.schichtenFertig ? sp.schichtenFertig() >= 1 : false;
    return t1 && sch && omaSchichtDurch(sp);   // 13.12.2026 abends (Paul): Sie an der Kuhweide ist nur Nebenentdeckung – nach der ersten Schicht ist der Garten das Ziel
  }
  /* 13.12.2026 (Paul): neue Garten-Szene. Die Oma wartet an der Terrassentür, Paul bleibt stehen.
     „Und? Wie hat den Leut dein Kuchen gschmeckt?“ – „Komm, mir pflücket a paar Blumen für deine Tisch. Dann sieht’s glei hübsch aus.“
     Tür auf, beide gehen ins Beet, Paul pflückt eine Blume und steckt sie ihr in den Dutt. Sie lacht, tätschelt seine Wange,
     gibt ihm die Gießkanne („Und gieß se, sonst lasset se d’Köpf hänge.“). Schwenk: oben im Park sitzt Sie auf der Bank und zeichnet.
     Dann geht die Oma – und steht kurz vor dem Spiegel in der Garderobe: im Spiegel schwebt nur die Blume. */
  /* 13.12.2026 (Paul): Omas besondere Blume – gibt es sonst nirgends: groß, fünf breite Blätter in mutterle-Blau, goldene Mitte, schimmert leise */
  function blume(sp){
    var T = sp.THREE, g = new T.Group();
    var st = new T.Mesh(new T.CylinderGeometry(.2, .22, 4.4, 5), mat(sp, '#4f8a3c')); st.position.y = -2.2; g.add(st);
    var kopf = new T.Group(); kopf.rotation.x = .35; g.add(kopf);
    for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283, pg = new T.Group(); pg.rotation.y = a; kopf.add(pg);
      var b = new T.Mesh(new T.SphereGeometry(1, 10, 7), mat(sp, '#4a65b5')); b.scale.set(1.3, .34, .95); b.position.set(1.25, 0, 0); pg.add(b);
      var b2 = new T.Mesh(new T.SphereGeometry(.62, 8, 6), mat(sp, '#7f9be6')); b2.scale.set(1.2, .3, .8); b2.position.set(1.6, .14, 0); pg.add(b2) }
    var m = new T.Mesh(new T.SphereGeometry(.62, 8, 6), new T.MeshLambertMaterial({ color: '#f3cc3b', emissive: '#7a5a00', emissiveIntensity: .35 })); m.scale.y = .7; m.position.y = .2; kopf.add(m);
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var c = cv.getContext('2d'), q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(200,220,255,.85)'); q.addColorStop(1, 'rgba(160,190,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64);
    var gl = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); gl.scale.set(7, 7, 1); gl.renderOrder = -1; g.add(gl);
    return g;
  }
  function gartenSzene(sp, fertig){
    var T = sp.THREE, sc = sp.sc, teile = [], oma = null, sie = null, bl = null, bl2 = null, omaS = null, phase = 'warten', zeit = 0, gesagt = {};
    var O = [TUER[0] - 14, TUER[1] + 4];   // 13.12.2026 (Paul): die Oma steht draußen vor der Terrassentür im Nebel
    var bx = 120; try { bx = sp.beetX() } catch(e) {}
    /* 13.12.2026 (Paul): beim Moment mit der Blume stehen beide mit Abstand, die Blume dazwischen und zur Kamera hin */var PF = [128, -112], OF = [170, -112], BP = [149, -99], z0 = null;   // freie Wiese zwischen Beet und Terrassentür
    var BANK = [60, -324];
    var farben = ['#e9a3bb', '#f4f1ea', '#e0533d', '#ffd23a'];
    for (var i = 0; i < 14; i++) {
      var b = new T.Mesh(new T.CircleGeometry(1.4 + Math.random() * .8, 10),
        new T.MeshBasicMaterial({ color: farben[i % 4], transparent: true, opacity: 0 }));
      b.rotation.x = -Math.PI / 2; b.rotation.z = Math.random() * 6;
      b.position.set(TUER[0] + 8 + i * 4.2 + Math.random() * 2, .6, TUER[1] + 4 + (Math.random() - .5) * 10);
      b.userData.v = i * .12; sc.add(b); teile.push(b);
    }
    try { oma = sp.storyOma(); oma.userData.szene = 1; oma.position.set(O[0], 0, O[1]); oma.rotation.y = Math.PI / 2; sc.add(oma); if (oma.userData.roll) oma.userData.roll.visible = false } catch(e) { oma = null }
    try { sp.ton(1175, .5, 'sine', .04); setTimeout(function(){ sp.ton(1568, .6, 'sine', .035) }, 220) } catch(e) {}
    schwenk(sp, O);
    var pose = { kn: 0, arm: 0 };
    window.STORY_POSE = function(){ try { var pu = sp.paul.userData; if (pose.kn > 0) pu.koerper.position.y = -3.2 * pose.kn; if (pose.arm > 0) { pu.arme[1].rotation.x = -2.3 * pose.arm; pu.arme[1].rotation.z = -.25 * pose.arm } } catch(e) {} };
    function sag(t, d){ try { var bx_ = oma.position.x; if (!istFertig('garten')) bx_ = Math.max(bx_, TUER[0] + 8); sp.sprechen(bx_, oma.position.z, t, d) } catch(e) {} }   // im Nebel: Blase knapp diesseits der Tür, sonst unsichtbar
    function hin(m, Z, v, dt){ var dx = Z[0] - m.position.x, dz = Z[1] - m.position.z, dd = Math.hypot(dx, dz); if (dd < 1.5) return true; var st = Math.min(dd, v * dt); m.position.x += dx / dd * st; m.position.z += dz / dd * st; m.rotation.y = Math.atan2(dx, dz); try { sp.animiere(m, true, dt) } catch(e) {} return false }
    function paulHin(S, Z, v, dt){ var dx = Z[0] - S.px, dz = Z[1] - S.pz, dd = Math.hypot(dx, dz); if (dd < 1.5) return true; var st = Math.min(dd, v * dt); S.px += dx / dd * st; S.pz += dz / dd * st; try { sp.paul.position.set(S.px, 0, S.pz); sp.paul.rotation.y = Math.atan2(dx, dz); sp.animiere(sp.paul, true, dt) } catch(e) {} return false }
    function schau(m, P){ m.rotation.y = Math.atan2(P[0] - m.position.x, P[1] - m.position.z) }
    function aufraeumen(){
      teile.forEach(function(m){ m.parent && m.parent.remove(m) }); teile = [];
      [oma, sie, omaS, bl2].forEach(function(m){ if (m && m.parent) m.parent.remove(m) });
      if (bl && bl.parent && (!oma || bl.parent !== oma.userData.kopf)) bl.parent.remove(bl);
      window.STORY_POSE = null;
      try { var pu = sp.paul.userData; pu.koerper.position.y = 0; pu.arme[1].rotation.x = 0; pu.arme[1].rotation.z = 0 } catch(e) {}
    }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt * .8;   // 13.12.2026 abends (Paul): ruhiger – alles etwas langsamer
      teile.forEach(function(m){ if (m.userData.v != null) m.material.opacity = phase === 'warten' ? Math.min(.9, Math.max(0, (zeit - m.userData.v) * 2)) : Math.max(0, m.material.opacity - dt) });
      if (phase !== 'warten') S.stopp = Math.max(S.stopp || 0, .3);
      if (phase === 'warten') {
        if (oma) schau(oma, [S.px, S.pz]);
        if (oma && abst(S, TUER) < 34) { phase = 'rede'; zeit = 0; S._keyZiel = null; try { sp2.paul.rotation.y = Math.atan2(O[0] - S.px, O[1] - S.pz) } catch(e) {} }
        return false;
      }
      if (phase === 'rede') {
        S._kamZiel = [(S.px + O[0]) / 2, (S.pz + O[1]) / 2];
        if (!gesagt.a) { gesagt.a = 1; sag('Und? Wie hat den Leut dein Kuchen gschmeckt?', 3.4) }
        if (zeit > 3.6 && !gesagt.b) { gesagt.b = 1; sag('Komm, mir pflücket a paar Blumen für deine Tisch. Dann sieht’s glei hübsch aus.', 4.4) }
        if (zeit > 8.2) {
          phase = 'gehen'; zeit = 0;
          fertig();                                           // Garten gespeichert → gartenOffen()
          try { sp2.zuFrei(sp2.ZU_ALLE[0]) } catch(e) {}
          try { [784, 988, 1175, 1568].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .2, 'triangle', .05) }, i * 110) }) } catch(e) {}
          try { for (var j = 0; j < 6; j++) sp2.funkeln(TUER[0] - 10 - Math.random() * 30, 10 + Math.random() * 14, TUER[1] + (Math.random() - .5) * 30) } catch(e) {}
        }
        return false;
      }
      if (phase === 'gehen') {
        var a1 = hin(oma, OF, 24, dt), a2 = paulHin(S, PF, 26, dt);
        S._kamZiel = [(S.px + oma.position.x) / 2, (S.pz + oma.position.z) / 2];
        if ((a1 && a2) || zeit > 9) { S.px = PF[0]; S.pz = PF[1]; oma.position.set(OF[0], 0, OF[1]); phase = 'zeig'; zeit = 0; schau(oma, BP); try { if (z0 == null) { z0 = sp2.zoom() } } catch(e) {} try { sp2.paul.rotation.y = Math.atan2(BP[0] - S.px, BP[1] - S.pz) } catch(e) {} bl = blume(sp2); bl.scale.setScalar(.01); bl.position.set(BP[0], 4, BP[1]); sc.add(bl) }
        return false;
      }
      if (phase === 'zeig') {
        /* zwischen den anderen geht eine einzelne blaue Blume auf – die Oma zeigt drauf */
        S._kamZiel = [BP[0], BP[1] - 6];
        var gq = Math.min(1, zeit / 1.2), ge = gq * gq * (3 - 2 * gq); bl.scale.setScalar(Math.max(.01, 2.3 * ge * (1 + .12 * Math.sin(zeit * 6) * (1 - gq)))); bl.position.y = 2 + 4 * ge; bl.rotation.y += dt * .6;
        if (zeit > .2 && !gesagt.z0) { gesagt.z0 = 1; try { sp2.ton(1319, .3, 'sine', .04); setTimeout(function(){ sp2.ton(1760, .4, 'sine', .035) }, 160) } catch(e) {} }
        if ((gesagt.zf = (gesagt.zf || 0) - dt) <= 0) { gesagt.zf = .25; try { sp2.funkeln(bl.position.x + (Math.random() - .5) * 6, bl.position.y + Math.random() * 5, bl.position.z + (Math.random() - .5) * 4) } catch(e) {} }
        try { var oz = oma.userData.arme[0]; oz.rotation.x = zeit > .6 ? -1.6 : -.75 } catch(e) {}
        if (zeit > .8 && !gesagt.z) { gesagt.z = 1; sag('Die da. Die erschte isch immer die schönste.', 3.2) }
        if (zeit > 3.8) { phase = 'pflueck'; zeit = 0; try { oma.userData.arme[0].rotation.x = -.75 } catch(e) {} }
        return false;
      }
      if (phase === 'pflueck') {
        S._kamZiel = [(S.px + OF[0]) / 2, BP[1] - 6];
        var PB = [BP[0] - 6, BP[1] - 5];
        if (zeit < 1.2) { paulHin(S, PB, 20, dt); return false }
        var zk = zeit - 1.2;
        pose.kn = Math.min(1, zk / .3) * (zk < 1.5 ? 1 : Math.max(0, 1 - (zk - 1.5) / .3));
        try { sp2.paul.position.set(S.px, 0, S.pz); sp2.paul.rotation.y = Math.atan2(BP[0] - S.px, BP[1] - S.pz) } catch(e) {}
        if (zk > .9 && bl && bl.parent === sc) { try { sc.remove(bl); sp2.paul.userData.arme[1].add(bl); bl.position.set(0, -9, 1.5); bl.rotation.set(0, 0, 0); bl.scale.setScalar(1.1) } catch(e) {} try { sp2.ton(1319, .15, 'triangle', .05) } catch(e) {} }
        if (zk > 1.9) { phase = 'dutt'; zeit = -1.1; try { sp2.paul.rotation.y = Math.atan2(OF[0] - S.px, OF[1] - S.pz) } catch(e) {} }
        return false;
      }
      if (phase === 'dutt') {
        S._kamZiel = [(S.px + OF[0]) / 2, OF[1] - 2];
        if (zeit < 0) { paulHin(S, [OF[0] - 10, OF[1] + 1], 20, dt); return false }
        try { sp2.paul.position.set(S.px, 0, S.pz); sp2.paul.rotation.y = Math.atan2(OF[0] - S.px, OF[1] - S.pz) } catch(e) {}
        pose.arm = zeit < 1.1 ? Math.min(1, zeit / .6) : Math.max(0, 1 - (zeit - 1.1) / .4);
        if (zeit > 1.0 && bl && oma && bl.parent !== oma.userData.kopf) {   // Blume wandert in ihren Dutt
          try { oma.userData.kopf.add(bl); bl.position.set(4.6, 4.8, .6); bl.rotation.set(0, 0, -.9); bl.scale.setScalar(.95) } catch(e) {}   // hinters Ohr
          try { sp2.ton(1568, .2, 'sine', .05); for (var q = 0; q < 6; q++) sp2.funkeln(oma.position.x + (Math.random() - .5) * 6, 26 + Math.random() * 6, oma.position.z + (Math.random() - .5) * 6) } catch(e) {}
        }
        // sie lacht (kleiner Hüpfer) und tätschelt seine Wange
        if (zeit > 1.2 && zeit < 1.8) oma.position.y = Math.abs(Math.sin((zeit - 1.2) / .6 * Math.PI * 2)) * 1.2; else oma.position.y = 0;
        try { var oa = oma.userData.arme[0]; if (zeit > 1.9 && zeit < 2.9) { oa.rotation.x = -1.9; oa.rotation.z = .2 + Math.sin(zeit * 16) * .12 } else { oa.rotation.x = -.75; oa.rotation.z = 0 } } catch(e) {}
        if (zeit > 3.1 && !gesagt.c) {
          gesagt.c = 1; sag('Und gieß se, sonst lasset se d’Köpf hänge.', 3.4);
          try { if (naechsteId() === 'giesskanne') weiter(); sp2.kanneLos() } catch(e) {}
          try { [988, 1319, 1568].forEach(function(f, i){ setTimeout(function(){ sp2.ton(f, .18, 'triangle', .045) }, i * 110) }) } catch(e) {}
          try { for (var j = 0; j < 4; j++) sp2.schweben(S.px + (Math.random() - .5) * 20, S.pz + (Math.random() - .5) * 14, '💧', 16 + Math.random() * 10) } catch(e) {}
        }
        if (zeit > 6.4) { phase = 'raus'; zeit = 0; try { oma.userData.arme[0].rotation.x = -.75 } catch(e) {} }
        return false;
      }
      if (phase === 'raus') {
        /* 13.12.2026 (Paul): die Oma läuft einfach rechts aus dem Bild – kein Zaubern */
        S._kamZiel = [S.px + 10, S.pz];
        if (oma && oma.parent) { hin(oma, [TUER[0] + 4, TUER[1] + 2], 30, dt); if (oma.position.x > TUER[0] - 2 || zeit > 4.5) { oma.parent.remove(oma) } }
        if (zeit > 3.2) {
          phase = 'bank'; zeit = 0;
          try { sie = sp2.sieMesh(); sie.position.set(BANK[0], -3.4, BANK[1] + 1); sie.rotation.y = 0; sc.add(sie); var su = sie.userData; (su.beine || []).forEach(function(bn){ bn.rotation.x = -1.35 }); su.arme[1].rotation.x = -1.1; su.arme[0].rotation.x = -.9; su.kopf.rotation.x = .4 } catch(e) { sie = null }
          bl2 = new T.Mesh(new T.PlaneGeometry(4.5, 5.4), new T.MeshBasicMaterial({ color: '#fbf7ee', side: T.DoubleSide }));
          if (sie) { bl2.position.set(BANK[0] + .5, 11, BANK[1] + 6); bl2.rotation.x = -1.1; sc.add(bl2) }
        }
        return false;
      }
      if (phase === 'bank') {
        if (z0 == null) { try { z0 = sp2.zoom(); sp2.zoom(3.2) } catch(e) {} }
        S._kamZiel = [BANK[0], BANK[1] + 12];
        if (sie) { var su2 = sie.userData; try { su2.arme[1].rotation.z = Math.sin(zeit * 9) * .15; if (zeit > 1.8) { su2.kopf.rotation.x += (-.12 - su2.kopf.rotation.x) * Math.min(1, dt * 6) } } catch(e) {} }
        if (zeit > 1.8 && !gesagt.d) { gesagt.d = 1; try { sp2.ton(880, .3, 'sine', .04) } catch(e) {} }
        if (zeit > 3.6) {
          if (sie && sie.parent) sie.parent.remove(sie); if (bl2 && bl2.parent) bl2.parent.remove(bl2); sie = null; bl2 = null;
          if (oma && oma.parent) oma.parent.remove(oma);
          S._kamZiel = null; try { if (z0 != null) sp2.zoom(z0) } catch(e) {}
          aufraeumen(); try { schreib('mut_story_gartenT', Date.now()); schreib('mut_story_spiegelOma', 1) } catch(e) {}
          return true;
        }
        return false;
      }
      return false;
    };
  }

  /* 13.12.2026 (Paul): bevor der Garten kommt, muss man Sie an der Kuhweide kennenlernen – der Hund bellt, die Kamera schwenkt kurz hin */
  function hundRuf(sp){
    var S = sp.S; if (!S || S._hundRuf || !ruhig(sp) || naechsteId() !== 'garten') return;
    if (sp.gLS('mut_t1', '') !== 'fertig' || !((sp.schichtenFertig && sp.schichtenFertig()) >= 1) || !omaSchichtDurch(sp) || sp.gLS('mut_sie_m1', 0)) return;
    S._hundRuf = 1; var P = sp.SIEW_P || [261, 599];
    if (abst(S, P) < 110) return;
    try { [0, 260, 900].forEach(function(t){ setTimeout(function(){ sp.ton(330, .09, 'square', .04); setTimeout(function(){ sp.ton(262, .1, 'square', .035) }, 90) }, t) }) } catch(e) {}
    /* 13.12.2026 abends (Paul): kein Kameraschwenk mehr zu Ihr – nur ein kleines Bellen für Neugierige */
  }

  /* 13.12.2026 (Paul): die zweite Skizze von Ihr hängt irgendwann am Rosenbogen – einige Minuten nach der Garten-Szene, wenn Paul im Garten ist */
  var _sk2 = null;
  function skizze2Tick(sp, dt){
    var S = sp.S; if (!S || !sp.THREE || !istFertig('garten') || sp.gLS('mut_sie_sk2', 0)) { if (_sk2 && sp.gLS('mut_sie_sk2', 0)) { _sk2.m.parent && _sk2.m.parent.remove(_sk2.m); _sk2 = null } return }
    var ab = +lies('mut_story_sk2ab', 0) || 0;
    if (!ab) { var gT = +lies('mut_story_gartenT', 0) || Date.now(); ab = gT + (3 + Math.random() * 4) * 60000; schreib('mut_story_sk2ab', ab) }
    var X = (sp.HG_X != null ? sp.HG_X : -30) + 12, Z = -158;
    if (!_sk2) {
      var da = !!lies('mut_story_sk2da', 0);
      var imGarten = S.px < 222 && S.px > -30 && S.pz > -255 && S.pz < -40;
      if (!da && !(Date.now() > ab && ruhig(sp) && imGarten)) return;
      var T = sp.THREE, m = new T.Mesh(new T.PlaneGeometry(9, 10.5), new T.MeshBasicMaterial({ map: sp.skizzeTex(2), side: T.DoubleSide, transparent: true, fog: false }));
      m.position.set(X, 15, Z); m.rotation.x = -.55; m.rotation.z = .08; sp.sc.add(m);
      var gl = new T.Sprite(new T.SpriteMaterial({ color: '#ffe9a8', transparent: true, opacity: .35, depthWrite: false, blending: T.AdditiveBlending })); gl.visible = false; gl.scale.set(22, 22, 1); gl.position.set(X, 14, Z + 2); sp.sc.add(gl);
      _sk2 = { m: m, gl: gl, t: 0, f: 0 }; schreib('mut_story_sk2da', 1);
      if (!da) { try { sp.ton(1175, .3, 'sine', .04) } catch(e) {} }
    }
    _sk2.t += dt; _sk2.m.rotation.z = .08 + Math.sin(_sk2.t * 1.6) * .04; _sk2.gl.material.opacity = .25 + .15 * Math.sin(_sk2.t * 2.6);
    if ((_sk2.f -= dt) <= 0) { _sk2.f = .35; try { sp.funkeln(X + (Math.random() - .5) * 8, 10 + Math.random() * 12, Z + (Math.random() - .5) * 4) } catch(e) {} }
    if (abst(S, [X, Z + 6]) < 14 && ruhig(sp)) {
      _sk2.m.parent && _sk2.m.parent.remove(_sk2.m); _sk2.gl.parent && _sk2.gl.parent.remove(_sk2.gl); _sk2 = null;
      sp.gSet('mut_sie_sk2', 1);
      try { sp.skizzeZeigen(2); sp.kratzen() } catch(e) {}
      try { for (var i = 0; i < 10; i++) sp.funkeln(S.px + (Math.random() - .5) * 10, 12 + Math.random() * 10, S.pz + (Math.random() - .5) * 10); sp.ton(1175, .2, 'sine', .05); setTimeout(function(){ sp.ton(1568, .3, 'sine', .05) }, 150) } catch(e) {}
    }
  }

  /* Was nach einem Kapitel dauerhaft in der Welt bleibt (nach dem Neuladen wieder aufbauen) */
  var _kr = null, _spO = null;
  /* 13.12.2026 (Paul): nach der Garten-Szene steht die Oma still in der Garderobe vor dem Spiegel – im Spiegel nur die blaue Blume. Bis die Garderobe aufgeht. */
  function spiegelOma(sp){
    var soll = !!lies('mut_story_spiegelOma', 0) && !offen('garderobe') && !laufend;
    if (!soll) { if (_spO) { _spO.forEach(function(m){ m.parent && m.parent.remove(m) }); _spO = null } return }
    if (_spO || !sp.sc || !sp.THREE) return;
    var SP = sp.SPIEGEL || [364, -228], o = null;
    try { o = sp.storyOma(); o.userData.spiegel = 1; o.position.set(SP[0] - 6, 0, SP[1] + 12); o.rotation.y = Math.atan2(11, -21); if (o.userData.roll) o.userData.roll.visible = false; sp.sc.add(o); var bo = blume(sp); o.userData.kopf.add(bo); bo.position.set(4.6, 4.8, .6); bo.rotation.set(0, 0, -.9); bo.scale.setScalar(.95) } catch(e) { o = null }
    var sb = blume(sp); sb.scale.setScalar(1.5); sb.position.set(SP[0] + 7.5, 25, SP[1] - 11.5); sb.rotation.x = -.75; sp.sc.add(sb);
    _spO = [sb]; if (o) _spO.push(o);
  }
  function dauerhaft(sp){
    try { spiegelOma(sp) } catch(e) {}
    try { mischOma(sp) } catch(e) {}
    if (_kr || !sp.sc || !sp.THREE || !istFertig('garten') || laufend) return;
    _kr = kraenzchen(sp); _kr.position.set(KR_POS[0], KR_POS[1], KR_POS[2]); sp.sc.add(_kr);
  }

  /* ---------- Kapitel 2: Gießkanne ----------
     Wann: drei Blumen stehen in Vasen (Fortschritt im Garten), am Morgen vor dem Aufmachen.
     Szene (ohne Worte): Die Gießkanne im Garten fängt an zu leuchten und zu hüpfen, Blütenblätter
     liegen im Kreis um sie. Hinter dem Beet huscht die Blumenoma davon. Läuft Paul zur Kanne,
     gibt es einen hellen Glockenton und Tropfen steigen auf – die Kanne gehört jetzt ihm,
     das Beet will gegossen werden. */
  function kanneBereit(sp){ return offen('garten') }   // 13.12.2026: die Oma gibt Paul die Gießkanne schon in der Garten-Szene   // 13.12.2026 (Paul): gleich wenn der Garten offen ist
  /* Hinterer Garten: das Spiel spielt die Rosenbogen-Szene, sobald die Story es erlaubt (hgDarf) – Kapitel fertig, wenn das Tor offen ist */
  function hgDarf(){ var sp = _sp; return !!(sp && sp.S && naechsteId() === 'hintergarten' && schichtSeither(sp) && gardTagSchritt(sp) == null) }
  /* 13.12.2026: Tag nach der Garderobe – umziehen, 5 Vasen, Garten-Stufe 3 */
  function gardTagSchritt(sp){ var alt = lies('mut_story_outfit0', null), sm3 = null, G3 = null; try { sm3 = sp.schmuck(); G3 = sp.garten() } catch(e) {} if (alt == null || outfitJetzt() === alt) return ['👕', 'Als Nächstes: Zieh dich in der Garderobe um']; if (sm3 && (sm3.ges || 0) < 5) return ['💐', 'Als Nächstes: Schmück die Vasen']; return null }   // 13.12.2026 abends: keine 50-Blumen-Zählerei mehr
  function hgKapBereit(sp){ try { return !!sp.gLS('mut_hg_auf', 0) } catch(e) { return false } }
  /* 12.12.2026 (Paul): der Garten-Tag ist gefüllt – erste 10 Blumen pflücken, 3 Vasen, die große Vase für die Bewohner (ohne Text, nur Symbole), dann die Oma an der Staffelei */
  function gartenTagSchritt(sp){
    var G = null, sm = null; try { G = sp.garten(); sm = sp.schmuck() } catch(e) {}
    var e = (G && G.ernte) || 0, v = sm ? (sm.alle || sm.ges || 0) : 0;
    if (!((G && G.nass) > 0)) return ['💧', 'Als Nächstes: Gieß das Beet im Garten'];
    /* 13.12.2026 abends (Paul): Ziel statt Zähler – die 5 festen Vasen (2 oben, Bar, 2 unten) und die Vase der Pflegerin schmücken.
       Leere Hände: Symbole am Beet. Blumen in der Hand: je ein Symbol über einer leeren Vase. */
    var bvAn = true; try { bvAn = sp.bvAn() } catch(x) {}
    var fix = sm ? (sm.ges || 0) : 0;
    if (fix < 5 || (bvAn && !sp.gLS('mut_story_bv', 0))) return ['💐', 'Als Nächstes: Schmück die Vasen'];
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
    if (laufend && laufend._id === 'schluss') return null;
    var id = naechsteId();
    if (!id) { var n_ = kapitel(); if (hinterGrenze(n_) && lies('mut_story_schluss', '') !== grenzeId() && schlussOrt(sp).spiegel) return ['🪞', 'Als Nächstes: Schau mal in den Spiegel']; if (hinterGrenze(n_) && lies('mut_story_schluss', '') !== grenzeId()) return ['🌸', 'Als Nächstes: Schau mal zur Terrassentür']; return null }          // alles offen → freies Spiel
    if (laufend && laufend._id === 'backstube') return ['🫧', 'Als Nächstes: Spül das Geschirr in der Küche'];
    if (laufend && laufend._id === 'garderobe') return ['🗝️', 'Als Nächstes: Da steckt ein Schlüssel in der Garderobentür'];
    if (laufend && laufend._id === 'garten') return ['🌸', 'Als Nächstes: Die Oma wartet an der Terrassentür'];
    if (laufend) return ['✨', 'Da ist etwas passiert – schau dich um'];
    var aufgabe = null, n0 = id === 'garten';
    try {
      if (id === 'garten') { if (sp.gLS('mut_t1', '') !== 'fertig') return null; }
      else if (id === 'giesskanne') { aufgabe = ['🌱', 'Als Nächstes: Schau dich im Garten um'] }
      else if (id === 'garderobe') { aufgabe = gartenTagSchritt(sp); /* 14.12.2026 (Paul): nach dem Garten-Tag – falls man Sie noch nicht kennt – führen 2 Symbole zu ihr an die Kuhweide */if (!aufgabe && !sp.gLS('mut_sie_m1', 0)) aufgabe = ['🐕', 'Als Nächstes: Schau mal zur Kuhweide'] }
      else if (id === 'hintergarten') { aufgabe = gardTagSchritt(sp); if (!aufgabe && schichtSeither(sp)) aufgabe = ['🌹', 'Als Nächstes: Schau mal zum Rosenbogen'] }
      else if (id === 'backstube') { aufgabe = backTagSchritt(sp) }
      else if (id === 'kuhweide') { if (!((+lies('mut_story_backT', 0) || 0) > endeVon('backstube'))) aufgabe = ['🍰', 'Als Nächstes: Back in der Backstube einen Kuchen'] }
      else if (id === 'roesterei') { var mk = +lies('mut_story_melkT', 0) || 0; if (!mk) aufgabe = ['🐄', 'Als Nächstes: Melk eine Kuh auf der Weide']; else if (!((+lies('mut_story_backT', 0) || 0) > mk)) aufgabe = ['🍰', 'Als Nächstes: Back einen Kuchen mit frischer Milch'] }
    } catch(e) {}
    if (aufgabe) return aufgabe;
    if (n0 && lies('mut_story_omaW', 0)) return ['☕', 'Als Nächstes: Mach auf – die Oma wartet'];
    if (n0 ? !((sp.schichtenFertig && sp.schichtenFertig()) >= 1) : !schichtSeither(sp)) return ['☕', n0 ? 'Als Nächstes: Mach auf – schaff deine erste Schicht' : 'Als Nächstes: Spiel eine Schicht – oder beende den Tag'];
    return ['🌙', 'Morgen früh wartet eine Überraschung'];
  }
  /* Hinweis für die Endkarte nach der Schicht */
  function chip(){ return '' }   // 13.12.2026 (Paul): keine Story-Hinweise mehr auf der Endkarte – das machen die Symbole

  window.MUT_STORY = {
    BEREICHE: BEREICHE, KAPITEL: KAPITEL,
    kapitel: kapitel, grenze: grenzeId, offen: offen, hgDarf: hgDarf, zu: zu, weiter: weiter, tick: tick, chip: chip, regalHTML: regalHTML, naechstes: naechstes, fertig: istFertig,
    /* zum Ausprobieren in der Konsole: MUT_STORY.setzen(3) → Kapitel 3, Seite lädt neu */
    setzen: function(n){ n = Math.max(0, Math.min(KAPITEL.length, +n || 0)); schreib(K_FERTIG, KAPITEL.slice(0, n).map(function(k){ return k.id })); schreib(K_KAP, n); location.reload() }
  };

  /* ---------- Schlussmoment (13.12.2026, Paul): die Story ist bis zur eingestellten Grenze durch ----------
     Paul tritt vor den Spiegel in der Garderobe (sonst an die Terrassentür). Hinter ihm steht ganz kurz die Oma,
     lächelt, nickt – und ist weg. Am Spiegel steckt eine dritte Skizze von Ihr: fast leer, nur „Fortsetzung folgt …“.
     Ohne Worte. Danach: freies Spiel. */
  function schlussOrt(sp){
    if (offen('garderobe')) { var SP = sp.SPIEGEL || [364, -228]; return { spiegel: 1, steh: [SP[0] - 6, SP[1] + 12], oma: [SP[0] - 13, SP[1] + 24], sk: [SP[0] + 4, SP[1] - 7] } }
    var T_ = [222, -119]; return { spiegel: 0, steh: [T_[0], T_[1] + 16], oma: [T_[0] - 6, T_[1] + 30], sk: [T_[0], T_[1] + 2] };
  }
  function schlussBereit(sp){
    var S = sp.S; if (!S || !ruhig(sp)) return false;
    var d = fertigL(), letzt = d[d.length - 1]; if (letzt && Date.now() - endeVon(letzt) < 25000) return false;   // nicht direkt nach der letzten Szene
    return abst(S, schlussOrt(sp).steh) < 24;
  }
  function schlussSzene(sp){
    var T = sp.THREE, sc = sp.sc, O = schlussOrt(sp), S = sp.S, teile = [], zeit = 0, phase = 'oma', funkT = 0, oma = null, sk = null, gl = null;
    function weg(m){ if (m && m.parent) m.parent.remove(m) }
    try { S.stopp = Math.max(S.stopp || 0, 1); var r = O.spiegel ? [O.sk[0], O.sk[1]] : [O.sk[0], O.sk[1]]; sp.paul.rotation.y = Math.atan2(r[0] - S.px, r[1] - S.pz) } catch(e) {}
    try {
      oma = sp.storyOma(); oma.userData.szene = 1; if (oma.userData.roll) oma.userData.roll.visible = false;
      oma.position.set(O.oma[0], 0, O.oma[1]); oma.rotation.y = Math.atan2(S.px - O.oma[0], S.pz - O.oma[1]);
      var bo = blume(sp); oma.userData.kopf.add(bo); bo.position.set(4.6, 4.8, .6); bo.rotation.set(0, 0, -.9); bo.scale.setScalar(.95);
      oma.scale.setScalar(.01); sc.add(oma); teile.push(oma);
    } catch(e) { oma = null }
    try { sp.ton(880, .5, 'sine', .03); setTimeout(function(){ sp.ton(1320, .6, 'sine', .025) }, 220) } catch(e) {}
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false; zeit += dt;
      if (phase === 'oma') {
        S.stopp = Math.max(S.stopp || 0, .2);
        if (oma) {
          oma.scale.setScalar(Math.min(1, zeit / .6));
          oma.rotation.y = Math.atan2(S.px - O.oma[0], S.pz - O.oma[1]);
          try { var k = oma.userData.kopf; if (k) k.rotation.x = zeit > 1.4 && zeit < 2.4 ? Math.sin((zeit - 1.4) * Math.PI) * .35 : 0 } catch(e) {}   // nickt
          try { sp2.animiere(oma, false, dt) } catch(e) {}
        }
        funkT -= dt; if (funkT <= 0) { funkT = .25; try { sp2.funkeln(O.oma[0] + (Math.random() - .5) * 8, 6 + Math.random() * 18, O.oma[1] + (Math.random() - .5) * 8) } catch(e) {} }
        if (zeit > 3.4) {
          try { for (var i = 0; i < 14; i++) sp2.funkeln(O.oma[0] + (Math.random() - .5) * 10, 4 + Math.random() * 22, O.oma[1] + (Math.random() - .5) * 10); sp2.ton(1568, .4, 'sine', .035) } catch(e) {}
          weg(oma); oma = null; teile = [];
          var m = new T.Mesh(new T.PlaneGeometry(8, 9.4), new T.MeshBasicMaterial({ map: sp2.skizzeTex(3), side: T.DoubleSide, transparent: true, fog: false }));
          m.position.set(O.sk[0], 17, O.sk[1]); m.rotation.x = -.55; m.rotation.z = -.06; m.scale.setScalar(.01); sc.add(m); sk = m;
          gl = new T.Sprite(new T.SpriteMaterial({ color: '#ffe9a8', transparent: true, opacity: .35, depthWrite: false, blending: T.AdditiveBlending })); gl.visible = false; gl.scale.set(20, 20, 1); gl.position.set(O.sk[0], 16, O.sk[1] + 2); sc.add(gl);
          phase = 'skizze'; zeit = 0;
        }
        return false;
      }
      if (phase === 'skizze') {
        sk.scale.setScalar(Math.min(1, zeit / .4)); sk.rotation.z = -.06 + Math.sin(zeit * 1.6) * .04; gl.material.opacity = .25 + .15 * Math.sin(zeit * 2.6);
        funkT -= dt; if (funkT <= 0) { funkT = .35; try { sp2.funkeln(O.sk[0] + (Math.random() - .5) * 8, 12 + Math.random() * 10, O.sk[1] + (Math.random() - .5) * 4) } catch(e) {} }
        if (zeit > .8 && (abst(S, [O.sk[0], O.sk[1] + 6]) < 22 || zeit > 20)) {
          weg(sk); weg(gl); sk = gl = null;
          schreib('mut_story_schluss', grenzeId());
          try { sp2.skizzeZeigen(3); sp2.kratzen() } catch(e) {}
          try { for (var j = 0; j < 10; j++) sp2.funkeln(S.px + (Math.random() - .5) * 10, 12 + Math.random() * 10, S.pz + (Math.random() - .5) * 10); sp2.ton(1175, .2, 'sine', .05); setTimeout(function(){ sp2.ton(1568, .3, 'sine', .05) }, 150) } catch(e) {}
          return true;
        }
        return false;
      }
      return true;
    };
  }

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
    var h = 0; try { h = sp.gLS('mut_halt_erst', 0) } catch(e) {}
    return !!h;
  }
  function gardBereit(sp){
    if (lies('mut_story_gschl', 0)) return ruhig(sp);   // Schlüssel steckt schon (nach dem Neuladen)
    return ruhig(sp) && istFertig('giesskanne') && schichtSeither(sp) && gartenTagSchritt(sp) == null && !!sp.gLS('mut_sie_m1', 0);   // 13.12.2026: Garten-Tag + eine Schicht; 14.12.: und Sie getroffen
  }
  /* 13.12.2026 (Paul): kein random goldener Schlüssel mehr – in der Garderobentür steckt Omas alter Schlüssel,
     mit der Blume aus ihrem Dutt und einem rosa Wollfaden dran. Paul geht hin, dreht ihn selbst – klick – Tür auf. */
  function gardSzene(sp, fertig){
    /* 14.12.2026 (Paul): Omas alter Schlüssel liegt im Beet, genau da, wo die blaue Blume gewachsen ist. Die Symbole verschwinden und kreisen dort – man sucht.
       Paul hebt ihn auf → die Symbole fliegen zur Garderobentür → Schlüssel ins Schloss, klick, Tür auf.
       Dann kommt die Oma vom Spiegel heraus, geht ohne ein Wort dicht an Paul vorbei, Paul schaut ihr nach und kratzt sich am Kopf,
       sie läuft durch den Gang, über die Terrasse in den Garten bis zum Rosenbogen und verschwindet dort im Nebel. */
    var T = sp.THREE, sc = sp.sc, D = sp.GARD_TUER || [292, -230], SP = sp.SPIEGEL || [364, -228], BP = [149, -99], teile = [], zeit = 0, funkT = 0, dreh = 0, gekratzt = 0;
    var phase = lies('mut_story_gkey', 0) ? 'trag' : 'liegt';
    schreib('mut_story_gschl', 1);
    var key = new T.Group(), gold = mat(sp, '#c9a24a');
    var ring = new T.Mesh(new T.TorusGeometry(2, .55, 6, 16), gold); ring.position.y = 4.2; key.add(ring);
    var schaft = new T.Mesh(new T.BoxGeometry(.8, 6, .8), gold); key.add(schaft);
    var bart = new T.Mesh(new T.BoxGeometry(1.8, 1, .7), gold); bart.position.set(.9, -2.4, 0); key.add(bart);
    var fb = blume(sp); fb.scale.setScalar(.9); fb.position.set(0, 7, 1); key.add(fb);
    var faden = new T.Mesh(new T.CylinderGeometry(.15, .15, 5, 4), mat(sp, '#e48aa6')); faden.position.set(-.8, 5.5, .6); faden.rotation.z = .6; key.add(faden);
    key.scale.setScalar(1.6); sc.add(key); teile.push(key);
    var gl = new T.Sprite(new T.SpriteMaterial({ color: '#ffe9a8', transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending })); gl.visible = false; gl.scale.set(20, 20, 1); sc.add(gl); teile.push(gl);
    /* die Oma steht (wie vorher) am Spiegel – die Szene übernimmt sie */
    var oma = null; try { oma = sp.storyOma(); oma.userData.szene = 1; oma.position.set(SP[0] - 6, 0, SP[1] + 12); oma.rotation.y = Math.atan2(11, -21); if (oma.userData.roll) oma.userData.roll.visible = false; var bo = blume(sp); oma.userData.kopf.add(bo); bo.position.set(4.6, 4.8, .6); bo.rotation.set(0, 0, -.9); bo.scale.setScalar(.95); sc.add(oma); teile.push(oma) } catch(e) { oma = null }
    var WEG = [[SP[0] - 6, SP[1] + 12], [D[0] + 12, D[1] + 2], [D[0] - 10, D[1] + 2], [252, -196], [244, -140], [TUER[0] + 4, TUER[1]], [TUER[0] - 22, TUER[1] + 2], [120, -132], [60, -150], [(sp.HG_X != null ? sp.HG_X : -30) + 12, -158]], wi = 0;
    function legeHin(){ key.rotation.set(-Math.PI / 2, 0, .4); key.position.set(BP[0], 1.2, BP[1]); gl.position.set(BP[0], 4, BP[1]) }
    function inHand(){ key.rotation.set(0, 0, Math.PI / 2); key.scale.setScalar(1.1) }
    if (phase === 'liegt') { legeHin(); schwenk(sp, BP) } else { inHand(); schwenk(sp, D) }
    try { sp.ton(1568, .4, 'sine', .035); setTimeout(function(){ sp.ton(2093, .5, 'sine', .03) }, 200) } catch(e) {}
    function aufraeumen(){ teile.forEach(function(m){ m.parent && m.parent.remove(m) }); teile = [] }
    function hin(m, Z, v, dt){ var dx = Z[0] - m.position.x, dz = Z[1] - m.position.z, dd = Math.hypot(dx, dz); if (dd < 1.5) return true; var st = Math.min(dd, v * dt); m.position.x += dx / dd * st; m.position.z += dz / dd * st; m.rotation.y = Math.atan2(dx, dz); try { sp.animiere(m, true, dt) } catch(e) {} return false }
    return function(dt, sp2){
      var S = sp2.S; if (!S) return false;
      zeit += dt;
      if (oma && (phase === 'liegt' || phase === 'trag' || phase === 'dreh')) { try { sp2.animiere(oma, false, dt) } catch(e) {} }
      if (phase === 'liegt') {
        gl.material.opacity = .22 + .14 * Math.sin(zeit * 3); key.position.y = 1.2 + Math.abs(Math.sin(zeit * 2)) * .4;
        funkT -= dt; if (funkT <= 0) { funkT = .4; try { sp2.funkeln(BP[0] + (Math.random() - .5) * 6, 3 + Math.random() * 6, BP[1] + (Math.random() - .5) * 6) } catch(e) {} }
        if (abst(S, BP) < 16) { phase = 'trag'; zeit = 0; S._keyZiel = null; schreib('mut_story_gkey', 1); inHand(); try { sp2.ton(1319, .2, 'sine', .05); setTimeout(function(){ sp2.ton(1760, .3, 'sine', .045) }, 120); for (var i = 0; i < 10; i++) sp2.funkeln(S.px + (Math.random() - .5) * 8, 12 + Math.random() * 10, S.pz + (Math.random() - .5) * 8) } catch(e) {} schwenk(sp2, D) }
        return false;
      }
      if (phase === 'trag') {
        /* Paul trägt den Schlüssel vor sich her */try { var ry = sp2.paul.rotation.y; key.position.set(S.px + Math.sin(ry) * 5, 13, S.pz + Math.cos(ry) * 5); gl.position.set(key.position.x, 13, key.position.z); gl.material.opacity = .18 + .1 * Math.sin(zeit * 3) } catch(e) {}
        if (abst(S, D) < 20) { phase = 'dreh'; zeit = 0; S._keyZiel = null; S.stopp = Math.max(S.stopp || 0, 1.2); key.rotation.set(0, .3, Math.PI / 2); key.scale.setScalar(1.6); key.position.set(D[0] - 3, 15, D[1] + 2); gl.position.set(D[0] - 3, 15, D[1] + 3); try { sp2.paul.rotation.y = Math.atan2(D[0] - S.px, D[1] - S.pz) } catch(e) {} }
        return false;
      }
      if (phase === 'dreh') {
        S.stopp = Math.max(S.stopp || 0, .2);
        key.rotation.x = Math.min(1, zeit / .5) * Math.PI / 2;
        if (zeit > .55 && !dreh) { dreh = 1; try { sp2.ton(1760, .05, 'square', .04); setTimeout(function(){ sp2.ton(1175, .06, 'square', .035) }, 70) } catch(e) {} }
        if (zeit > .9) {
          sc.remove(key); sc.remove(gl);
          try { sp2.gSet('mut_schluessel', 1) } catch(e) {}
          try { for (var i = 0; i < 12; i++) sp2.funkeln(D[0] + (Math.random() - .5) * 10, 10 + Math.random() * 16, D[1] + (Math.random() - .5) * 14) } catch(e) {}
          phase = 'tuer'; zeit = 0;
        }
        return false;
      }
      if (phase === 'tuer') {
        var auf = false; try { auf = localStorage.getItem('mut_garderobe') === '1' } catch(e) {}
        if (auf || zeit > 6) { try { sp2.zuFrei(sp2.ZU_ALLE[2]) } catch(e) {} phase = oma ? 'raus' : 'ende'; zeit = 0 }
        return false;
      }
      if (phase === 'raus') {
        if (zeit < .9) { S.stopp = Math.max(S.stopp || 0, .2); return false }   // kurz Stille, dann dreht sie sich um
        var Z = WEG[Math.min(wi, WEG.length - 1)];
        if (hin(oma, Z, 26, dt)) wi++;
        var d = Math.hypot(S.px - oma.position.x, S.pz - oma.position.z);
        /* 14.12.2026 (Paul): keine unsichtbare Wand mehr – Paul hält nur kurz an, solange sie dicht an ihm vorbeigeht (dann schaut er ihr nach und kratzt sich am Kopf), danach kann er ihr frei hinterherlaufen */
        if (d < 70 && wi < 3) { S.stopp = Math.max(S.stopp || 0, .2); try { var soll = Math.atan2(oma.position.x - S.px, oma.position.z - S.pz), r0 = sp2.paul.rotation.y, dr = soll - r0; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI; sp2.paul.rotation.y = r0 + dr * Math.min(1, dt * 5) } catch(e) {} }
        if (!gekratzt && wi >= 3) { gekratzt = 1; try { sp2.kratzen() } catch(e) {} }
        if (wi >= WEG.length) { phase = 'nebel'; zeit = 0 }
        if (zeit > 40) { phase = 'nebel'; zeit = 0 }
        return false;
      }
      if (phase === 'nebel') {
        var q = Math.min(1, zeit / 1.2); oma.scale.setScalar(Math.max(.01, 1 - q));
        if (Math.random() < dt * 8) try { sp2.funkeln(oma.position.x + (Math.random() - .5) * 8, 6 + Math.random() * 18, oma.position.z + (Math.random() - .5) * 8) } catch(e) {}
        if (q >= 1) { phase = 'ende' }
        return false;
      }
      aufraeumen(); schreib('mut_story_gschl', 0); schreib('mut_story_gkey', 0); schreib('mut_story_omaGarten', 1);
      fertig();
      return true;
    };
  }

  /* 14.12.2026 (Paul): nach der Garderobe arbeitet die Oma im hinteren Garten – sie rührt im Nebel den Farbtopf, und der Topf blubbert. Bis der hintere Garten offen ist. */
  var _mo = null;
  function mischOma(sp){
    var soll = offen('garderobe') && !offen('hintergarten') && !laufend && !!lies('mut_story_omaGarten', 1);
    if (!soll) { if (_mo) { _mo.m.parent && _mo.m.parent.remove(_mo.m); _mo = null; try { sp.topfFake(false) } catch(e) {} } return }
    var F = sp.FARBTOPF || [-70, -204];
    if (!_mo) { try { var o = sp.storyOma(); o.userData.mischt = 1; if (o.userData.roll) o.userData.roll.visible = false; o.position.set(F[0] + 9, 0, F[1] + 9); o.rotation.y = Math.atan2(-9, -9); var bo = blume(sp); o.userData.kopf.add(bo); bo.position.set(4.6, 4.8, .6); bo.rotation.set(0, 0, -.9); bo.scale.setScalar(.95); sp.sc.add(o); _mo = { m: o, t: 0 } } catch(e) { return } }
    _mo.t += .016; var u = _mo.m.userData;
    try { u.arme[1].rotation.x = -1.2 + Math.sin(_mo.t * 4) * .35; u.arme[1].rotation.z = Math.cos(_mo.t * 4) * .3; u.arme[0].rotation.x = -.5; u.kopf.rotation.x = .25 + Math.sin(_mo.t * 1.3) * .05 } catch(e) {}
    try { sp.topfFake(true) } catch(e) {}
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
    /* 13.12.2026 abends (Paul): statt 15 Blumen pflücken – alle Tische schmücken (jeder Tisch + Bar) */
    var sm = null; try { sm = sp.schmuck() } catch(e) {}
    if (sm && sm.tn && ((sm.tv || 0) < sm.tn || !sm.bar)) return ['💐', 'Als Nächstes: Schmück alle Tische'];
    if (!sp.gLS('mut_halt_erst', 0)) return ['🚏', 'Als Nächstes: Schau mal an der Haltestelle vorbei'];
    return null;
  }
  /* 12.12.2026 (Paul): der Tag der Garderobe ist gefüllt – umziehen, fünf Blumen in Vasen, Garten auf Stufe 3 (50 Blumen) */
  function gardTagFertig(sp){
    var sm = null, G = null; try { sm = sp.schmuck(); G = sp.garten() } catch(e) {}
    return !!sm && (sm.ges || 0) >= 5;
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
    var melk = +lies('mut_story_melkT', 0) || 0;
    return melk > 0 && (+lies('mut_story_backT', 0) || 0) > melk;   // 13.12.2026: nach der Kuhweide (mit frischer Milch gebacken)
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

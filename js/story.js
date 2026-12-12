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
    { id: 'garten',     oeffnet: ['garten'],                 bedingung: null, szene: null },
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

  /* Kapitel abschließen → nächstes Kapitel. Räume werden beim Laden gebaut, darum danach neu laden. */
  function weiter(){
    var n = kapitel();
    if (n >= KAPITEL.length) return false;
    schreib(K_KAP, n + 1);
    var L = lies(K_LOG, []); if (!Array.isArray(L)) L = [];
    L.push({ k: KAPITEL[n].id, t: Date.now() }); schreib(K_LOG, L);
    try { setTimeout(function(){ location.reload() }, 600) } catch(e) {}
    return true;
  }

  /* Läuft jede Spielrunde mit. Prüft die Bedingung des nächsten Kapitels – solange keine
     Bedingungen eingetragen sind, passiert hier nichts. */
  var _t = 0;
  function tick(dt, spiel){
    _t -= dt || 0.016; if (_t > 0) return; _t = 1;
    var n = kapitel(); if (n >= KAPITEL.length) return;   // Kreislauf – später
    var k = KAPITEL[n];
    if (typeof k.bedingung === 'function' && k.bedingung(spiel || {})) {
      if (typeof k.szene === 'function') k.szene(spiel || {}, weiter); else weiter();
    }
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

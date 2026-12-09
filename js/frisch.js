/* mutterle – Einstellungen aus der Zentrale gleich beim Öffnen holen.
 * Vorher wurden sie erst nach dem Anzeigen geladen und galten erst beim nächsten Öffnen:
 * Neue Gäste sahen dann z. B. „Gerade Pause“ oder „Startet bald“, obwohl es nicht mehr stimmte.
 * So geht es jetzt:
 *  - Erstes Öffnen (noch nichts gemerkt): Seite wartet kurz (höchstens 3 s) auf die Einstellungen.
 *  - Später: Seite startet sofort mit dem gemerkten Stand. Hat sich in der Zentrale etwas geändert,
 *    lädt sie einmal neu – aber nur in den ersten Sekunden und nur, solange noch nichts angetippt wurde.
 *    Sonst gilt die Änderung beim nächsten Öffnen.
 *  - Ohne Netz: gemerkter Stand, ohne Warten.
 *  - Vorschau aus der Zentrale: hier passiert nichts, damit Entwürfe sichtbar bleiben.
 * Muss direkt nach js/vorschau.js und vor allen anderen Skripten stehen.
 */
(function () {
  if (window.__vorschau) return;
  var API = 'https://script.google.com/macros/s/AKfycbzRHcOCiOaNsd4HxSnQcgHTMPQeF5cUkjLBkvf5NH3n-FIWAsnU1z8e75mYw9braGl5rg/exec';
  var LS; try { LS = window.localStorage; LS.setItem('mutz_t', '1'); LS.removeItem('mutz_t'); } catch (e) { return; }
  try { if (+LS.getItem('mutz_vorschau_bis') > Date.now()) return; } catch (e) { }
  var alt = LS.getItem('mutz_k'), erst = !alt, t0 = Date.now(), getippt = false, html = document.documentElement;
  var tipp = function () { getippt = true; };
  addEventListener('pointerdown', tipp, true); addEventListener('keydown', tipp, true);
  var zeigen = function () { html.style.visibility = ''; };
  if (erst) { html.style.visibility = 'hidden'; html.style.background = '#eeebe3'; setTimeout(zeigen, 3000); }
  var darfNeu = function (neu) {   // Schutz vor Endlosschleife: für denselben Stand höchstens einmal neu laden
    try { if (sessionStorage.getItem('mutz_neu') === neu) return false; sessionStorage.setItem('mutz_neu', neu); } catch (e) { return erst; }
    return true;
  };
  fetch(API + '?format=json&a=konfig', { credentials: 'omit', redirect: 'follow' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!(j && j.ok && j.k && typeof j.k === 'object')) { zeigen(); return; }
      var neu = JSON.stringify(j.k);
      if (neu === alt) { zeigen(); return; }
      LS.setItem('mutz_k', neu);
      if (LS.getItem('mutz_k') !== neu) { zeigen(); return; }   // Speichern ging nicht: kein Neuladen, sonst Schleife
      if (!getippt && (erst || Date.now() - t0 < 5000) && darfNeu(neu)) { location.reload(); return; }
      zeigen();
    })
    .catch(zeigen);
})();

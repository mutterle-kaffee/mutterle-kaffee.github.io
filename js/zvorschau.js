/* mutterle Zentrale – „Das sehen deine Spieler“
 * Zeigt jede Ansicht der App und des Spiels im kleinen Handy, für verschiedene gespielte Gäste.
 * Nur zum Anschauen: das Handy lässt sich nicht antippen, die Seite darin speichert und sendet nichts (js/vorschau.js).
 * Entwürfe aus der Zentrale kommen über window.__vorschauK ins Handy („Mit deiner Änderung“).
 */
(function () {
  'use strict';
  var WER = [['du', '🙋', 'Du'], ['neu', '🆕', 'Neu'], ['erstes', '🎫', 'Erste'], ['wieder', '👋', 'Wieder'], ['stamm', '⭐', 'Stamm'], ['spielst', '🎮', 'Spiel-St.'], ['voll', '🎁', 'Voll']];
  var WER_T = { du: 'Deine echte Karte und dein Spielstand auf diesem Gerät', neu: 'Hat noch keine Karte und öffnet die App zum ersten Mal', erstes: 'Hat gerade an der Bar die Karte geholt, noch kein Stempel', wieder: 'Kommt öfter, ein paar Stempel, kennt das Spiel', stamm: 'Fast volle Karte, steht in der Bestenliste, langer Name mit 5 Sternen', spielst: 'Hat im Spiel einen Stempel verdient, war noch nicht an der Bar', voll: 'Karte voll – der Gratis-Kaffee wartet' };
  var ALLE = ['du', 'neu', 'erstes', 'wieder', 'stamm', 'spielst', 'voll'], MITK = ['erstes', 'wieder', 'stamm', 'spielst', 'voll'], GESP = ['wieder', 'stamm', 'spielst', 'voll'];
  // [id, Name, Reiter, Seite, erlaubte Gäste, Standard-Gast, Quelle [Text, Zentrale-Seite, Reiter], Ansicht im Handy (sonst id), Symbol]
  var V = [
    ['a_start', 'Start ohne Karte', 'app', 'app', ['neu'], 'neu', ['Texte und Neuigkeiten', 'texte'], 'a_karte', '📱'],
    ['a_install', 'App installieren', 'app', 'app', ['neu'], 'neu', ['fest eingebaut'], 0, '⬇️'],
    ['a_hallo', 'Begrüßung', 'app', 'app', ['erstes'], 'erstes', ['fest eingebaut'], 'a_karte', '👋'],
    ['a_karte', 'Meine Stempelkarte', 'app', 'app', ['du', 'erstes', 'wieder', 'stamm', 'spielst', 'voll'], 'wieder', ['Stempel aus dem Spiel', 'stempel'], 0, '🎫'],
    ['a_stempel', 'Neuer Stempel an der Bar', 'app', 'app', ['wieder', 'stamm', 'spielst'], 'wieder', ['fest eingebaut'], 0, '☕'],
    ['a_gewonnen', 'Spiel-Stempel gewonnen', 'app', 'app', ['wieder', 'stamm'], 'wieder', ['Stempel aus dem Spiel', 'stempel'], 0, '🎮'],
    ['a_wartet', 'Spiel-Stempel wartet', 'app', 'app', ['spielst'], 'spielst', ['Stempel aus dem Spiel', 'stempel'], 'a_karte', '⏳'],
    ['a_spielakt', 'Spiel-Stempel aktiviert', 'app', 'app', ['wieder', 'stamm'], 'wieder', ['fest eingebaut'], 0, '✅'],
    ['a_voll', 'Gratis-Kaffee', 'app', 'app', ['voll'], 'voll', ['fest eingebaut'], 'a_karte', '🎁'],
    ['a_neuekarte', 'Neue Karte', 'app', 'app', ['voll'], 'voll', ['fest eingebaut'], 0, '🔄'],
    ['a_ticket', 'Café-Ticket einlösen', 'app', 'app', MITK, 'wieder', ['Belohnungen und Tickets', 'lohn'], 0, '🙌'],
    ['a_holen', 'Karte holen (neues Handy)', 'app', 'app', ALLE, 'wieder', ['fest eingebaut'], 0, '🔑'],
    ['a_nachricht', 'Nachricht an alle', 'app', 'app', ALLE, 'wieder', ['Nachricht an alle', 'nachricht'], 0, '💬'],
    ['a_sogehts', 'So geht’s', 'app', 'app', ALLE, 'neu', ['Stempel aus dem Spiel', 'stempel'], 0, '❓'],
    ['a_spiel', 'Spiel-Seite', 'app', 'app', ALLE, 'wieder', ['Stempel aus dem Spiel', 'stempel'], 0, '▶️'],
    ['a_rang', 'Bestenliste', 'app', 'app', ['du', 'wieder', 'stamm'], 'stamm', ['Bestenliste', 'besten'], 0, '🏆'],
    ['a_neues', 'Neues und Öffnungs-Schild', 'app', 'app', ALLE, 'wieder', ['Texte und Neuigkeiten', 'texte', 'neues'], 0, '📌'],
    ['g_intro', 'Anfangsgeschichte', 'spiel', 'paul', ['neu', 'erstes'], 'neu', ['Nachricht an alle (Jahreszeit)', 'nachricht'], 0, '🚋'],
    ['g_ansturm', 'Schicht starten?', 'spiel', 'paul', ['neu', 'erstes'], 'neu', ['Die Schicht', 'schicht'], 0, '☕'],
    ['g_pinnwand', 'Pinnwand', 'spiel', 'paul', ALLE, 'wieder', ['Texte und Neuigkeiten', 'texte', 'pinnwand'], 0, '📌'],
    ['g_woche', 'Neue Woche', 'spiel', 'paul', ALLE, 'wieder', ['Stempel aus dem Spiel', 'stempel'], 0, '🗓'],
    ['g_ziel', 'Tagesziel geschafft', 'spiel', 'paul', ALLE, 'wieder', ['Öffnungszeiten (Tagesziel)', 'werte'], 0, '🎯'],
    ['g_mein', 'Mein mutterle', 'spiel', 'paul', ALLE, 'stamm', ['Bestenliste', 'besten'], 0, '🏆'],
    ['g_bohnen', 'Bohnenschrank', 'spiel', 'paul', ALLE, 'wieder', ['Bohnenschrank', 'bohnen'], 0, '🫘'],
    ['g_pause', 'Pause-Menü', 'spiel', 'paul', ALLE, 'wieder', ['fest eingebaut'], 0, '⏸'],
    ['e_laden', 'Laden Schluss', 'ende', 'paul', ALLE, 'wieder', ['Die Schicht', 'schicht'], 0, '🎉'],
    ['e_kritik', 'Mit Kritiker-Sternen', 'ende', 'paul', ALLE, 'stamm', ['Ereignisse', 'ereignis'], 0, '🕵️'],
    ['e_rekord', 'Neue Bestleistung', 'ende', 'paul', ['wieder', 'stamm', 'spielst', 'voll'], 'wieder', ['Die Schicht', 'schicht'], 0, '🏅'],
    ['e_spielst', 'Spiel-Stempel verdient', 'ende', 'paul', MITK, 'wieder', ['Stempel aus dem Spiel', 'stempel'], 0, '🎫'],
    ['e_aus', 'Schicht vorbei', 'ende', 'paul', ALLE, 'wieder', ['Die Schicht', 'schicht'], 0, '😮‍💨'],
    ['e_knapp', 'Knapp am Rekord', 'ende', 'paul', ['wieder', 'stamm', 'spielst', 'voll'], 'wieder', ['Die Schicht', 'schicht'], 0, '🔥'],
    ['e_stop', 'Selbst beendet', 'ende', 'paul', ALLE, 'neu', ['fest eingebaut'], 0, '✋'],
    ['s_pass', 'Stempelpass-Seite', 'seite', 'pass', ALLE, 'wieder', ['Stempel aus dem Spiel', 'stempel'], 0, '🎫'],
    ['s_teil', 'Teilnahmebedingungen', 'seite', 'teilnahme', ALLE, 'neu', ['fest eingebaut'], 0, '📄']
  ];
  var VI = {}; V.forEach(function (v) { VI[v[0]] = v; });
  var REITER = [['app', 'App'], ['spiel', 'Spiel'], ['ende', 'Endkarten'], ['seite', 'Seiten']];
  // Gäste-Wege: so erlebt ein Gast den Ablauf
  var WEG = {
    du: ['a_karte', 'a_spiel', 'g_pinnwand', 'g_woche', 'e_laden', 'a_rang', 'a_neues'],
    neu: ['a_start', 'a_install', 'a_sogehts', 'g_intro', 'g_ansturm', 'g_pinnwand', 'e_laden', 'a_neues', 's_pass'],
    erstes: ['a_hallo', 'a_karte', 'a_sogehts', 'g_intro', 'g_woche', 'e_spielst', 'a_ticket'],
    wieder: ['a_karte', 'a_spiel', 'g_woche', 'g_ziel', 'e_laden', 'e_rekord', 'a_gewonnen', 'a_stempel', 'a_rang'],
    stamm: ['a_karte', 'a_rang', 'g_mein', 'e_kritik', 'a_stempel', 'a_neues'],
    spielst: ['a_wartet', 'a_karte', 'a_stempel', 'a_spiel'],
    voll: ['a_voll', 'a_neuekarte', 'a_karte']
  };
  // Welche Zentrale-Seite zeigt welche Ansicht (für „springt automatisch mit“)
  var SEITE_V = { ziel: 'g_ziel', werte: 'a_neues', nachricht: 'a_nachricht', aktion: 'g_pinnwand', bohnen: 'g_bohnen', stempel: 'g_woche', besten: 'a_rang', lohn: 'a_ticket', schicht: 'e_laden', ereignis: 'e_kritik', ruhig: 'g_pinnwand', paul: 'g_pinnwand', gard: 'g_pinnwand', garten: 'g_pinnwand', fort: 'e_laden' };
  // Welche Einstellung zeigt sich wo (für „So sehen es Gäste“ mit Entwurf): [Ansicht, Café-Zustand]
  var KEY_V = { pw_titel: ['g_pinnwand', 'pause'], pw_text: ['g_pinnwand', 'pause'], pause: ['a_neues', 0], pw_warum: ['g_pinnwand', 0], neues: ['a_neues', 0], tage: ['a_neues', 'echt'], von: ['a_neues', 'echt'], bis: ['a_neues', 'echt'], zu_bis: ['a_neues', 'zu'], zu_text: ['a_neues', 'zu'], tz_stempel: ['g_ziel', 0], tz_min: ['g_ziel', 0], tz_spanne: ['g_ziel', 0], msg_text: ['a_nachricht', 0], msg_bis: ['a_nachricht', 0], msg_wo: ['a_nachricht', 0], saison: ['g_intro', 0], karten: ['a_ticket', 0], ueb_w: ['a_ticket', 0], st_max: ['a_sogehts', 0], st_tage: ['a_gewonnen', 0], st_start: ['a_karte', 0], wa_fest1: ['g_woche', 0], wa_fest2: ['g_woche', 0], wa_an: ['g_woche', 0], wa_eins: ['g_woche', 0], wa_zwei: ['g_woche', 0], wa_drei: ['g_woche', 0], wa_fest3: ['g_woche', 0], wa_plan3: ['g_woche', 0], wa_satz: ['g_woche', 0], wa_plan: ['g_woche', 0], bl_rang: ['a_rang', 0], bl_an: ['g_mein', 0], bl_zeigen: ['g_mein', 0], bl_aus: ['g_mein', 0] };
  // Wo Gäste eine Änderung sehen: Einstellung → Stellen [Name, Ansicht]
  var CAFE_WO = [['App oben', 'a_karte'], ['Neues', 'a_neues'], ['Pinnwand', 'g_pinnwand'], ['Endkarte', 'e_laden']], WA_WO = [['Stempelkarte', 'a_karte'], ['Spiel-Seite', 'a_spiel'], ['Neue Woche', 'g_woche']], BL_WO = [['Bestenliste', 'a_rang'], ['Mein mutterle', 'g_mein']];
  var WO = { pause: CAFE_WO, zu_bis: CAFE_WO, zu_text: CAFE_WO, tage: CAFE_WO.slice(0, 3), von: CAFE_WO.slice(0, 3), bis: CAFE_WO.slice(0, 3), pw_titel: [['Pinnwand', 'g_pinnwand']], pw_text: [['Pinnwand', 'g_pinnwand']], pw_warum: [['Pinnwand', 'g_pinnwand'], ['Neues', 'a_neues']], nz_an: [['Karte', 'a_karte']], ang_an: [['Karte', 'a_karte'], ['Neues', 'a_neues']], neues: [['Neues', 'a_neues'], ['Stempelkarte', 'a_karte']], msg_text: [['Nachricht', 'a_nachricht']], msg_bis: [['Nachricht', 'a_nachricht']], msg_wo: [['Nachricht', 'a_nachricht']], tz_stempel: [['Spiel-Seite', 'a_spiel'], ['Tagesziel', 'g_ziel']], tz_min: [['Spiel-Seite', 'a_spiel'], ['Tagesziel', 'g_ziel']], tz_spanne: [['Spiel-Seite', 'a_spiel'], ['Tagesziel', 'g_ziel']], wa_an: WA_WO, wa_eins: WA_WO, wa_zwei: WA_WO, wa_drei: WA_WO, wa_fest3: WA_WO, wa_plan3: WA_WO, wa_fest1: WA_WO, wa_fest2: WA_WO, wa_plan: WA_WO, wa_plan2: WA_WO, wa_satz: WA_WO, wa_liste: WA_WO, st_start: [['Stempelkarte', 'a_karte']], st_max: [['So geht’s', 'a_sogehts'], ['Gewonnen', 'a_gewonnen']], st_tage: [['So geht’s', 'a_sogehts'], ['Gewonnen', 'a_gewonnen']], bl_rang: BL_WO, bl_an: BL_WO, bl_zeigen: BL_WO, bl_aus: BL_WO, karten: [['Café-Ticket', 'a_ticket']], ueb_w: [['Café-Ticket', 'a_ticket']], bohnen: [['Bohnenschrank', 'g_bohnen']], saison: [['Anfang im Spiel', 'g_intro']] };
  function woListe() { var e = entwurf() || {}, L = [], ids = {}; Object.keys(e).forEach(function (k) { (WO[k] || []).forEach(function (w) { if (!ids[w[1]] && VI[w[1]]) { ids[w[1]] = 1; L.push(w); } }); }); return L; }
  var Z = { wer: 'du', cafe: 'echt', v: 'a_karte', reiter: 'app', mit: true, weg: -1, modus: 'app' };
  try { var gs = JSON.parse(sessionStorage.getItem('zv') || 'null'); if (gs && VI[gs.v]) { Z.wer = gs.wer; Z.cafe = /^(echt|offen|pause|zu)$/.test(gs.cafe) ? gs.cafe : 'echt'; Z.v = gs.v; Z.modus = gs.modus === 'karte' ? 'karte' : 'app'; } } catch (e) { }
  var merk = function () { try { sessionStorage.setItem('zv', JSON.stringify({ wer: Z.wer, cafe: Z.cafe, v: Z.v, modus: Z.modus })); } catch (e) { } };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var passt = function (v, w) { return VI[v][4].indexOf(w) >= 0; };
  var entwurf = function () { try { return window.zvEntwurf ? window.zvEntwurf() : null; } catch (e) { return null; } };
  var hatEntwurf = function () { var e = entwurf(); return !!e && Object.keys(e).length > 0; };

  var CSS = '.zv{--i:#1d1d1b}.zv .zvw{display:flex;gap:4px}.zv .zvw button{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 0 4px;border:1.5px solid var(--i);border-radius:11px;background:#fff;font:800 9.5px/1.1 Archivo,sans-serif;color:var(--i);white-space:nowrap;overflow:hidden}.zv .zvw button i{font-style:normal;font-size:17px}.zv .zvw button.an{background:var(--i);color:#fff}' +
    '.zv .zvwt{font:600 11.5px/1.3 Archivo,sans-serif;color:#55534d;margin:5px 2px 0;min-height:15px}' +
    '.zv .zvz{display:flex;gap:7px;align-items:center;margin-top:9px}.zv .zvtog{display:flex;border:2px solid var(--i);border-radius:99px;overflow:hidden;flex:none}.zv .zvtog button{border:0;padding:6px 11px;background:#fff;font:900 12px Archivo,sans-serif;color:var(--i)}.zv .zvtog button.an{background:#3f9a5e;color:#fff}.zv .zvtog button.zu.an{background:#d95727}.zv .zvtog.mit button.an{background:#4a65b5}' +
    '.zv .zvcl{font:900 12px Archivo,sans-serif}.zv .zvcaf{flex:1}.zv .zvcaf button{flex:1;padding:6px 4px}.zv .zvcaf button[data-zc=echt].an{background:#1d1d1b}.zv .zvweg{flex:1;border:2px solid var(--i);border-radius:99px;padding:6px 8px;background:#f3cc3b;font:900 12.5px Archivo,sans-serif;color:var(--i);box-shadow:2px 2px 0 var(--i)}' +
    '.zv .zvmit{display:flex;align-items:center;gap:8px;margin-top:9px;padding:7px 9px;border:2px dashed #4a65b5;border-radius:11px;background:#eef2fb;font:700 12px/1.25 Archivo,sans-serif}.zv .zvmit span{flex:1}' +
    '.zv .zvst{margin-top:9px;background:var(--i);color:#fff;border-radius:12px;padding:9px 11px}.zv .zvst b{font:900 13px Archivo,sans-serif;display:block}.zv .zvst small{display:block;font-size:11.5px;opacity:.8;margin-top:2px}.zv .zvdots{display:flex;gap:3px;margin-top:7px}.zv .zvdots i{flex:1;height:5px;border-radius:3px;background:#55534d}.zv .zvdots i.v{background:#f3cc3b}.zv .zvstk{display:flex;gap:6px;margin-top:8px}.zv .zvstk button{flex:1;border:2px solid #fff;border-radius:99px;padding:5px;font:900 12px Archivo,sans-serif;background:none;color:#fff}.zv .zvstk button.g{background:#f3cc3b;color:var(--i);border-color:#f3cc3b}' +
    '.zv .zvb{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:12px}.zv .zvpf{flex:none;width:34px;height:34px;border:2px solid var(--i);border-radius:50%;background:#fff;font:900 16px Archivo,sans-serif;color:var(--i)}' +
    '.zv .zvh{position:relative;width:236px;height:420px;border:3px solid var(--i);border-radius:28px;overflow:hidden;box-shadow:0 5px 0 var(--i);background:#edeae3;flex:none}.zv .zvh iframe{width:375px;height:667px;border:0;transform:scale(.6187);transform-origin:0 0;display:block;pointer-events:none}' +
    '.zv .zvdeck{position:absolute;inset:0;cursor:zoom-in}.zv .zvnur{position:absolute;top:7px;left:50%;transform:translateX(-50%);background:rgba(29,29,27,.78);color:#fff;font:800 10px Archivo,sans-serif;padding:3px 8px;border-radius:99px;white-space:nowrap;pointer-events:none}.zv .zvlu{position:absolute;right:8px;bottom:8px;background:#fff;border:1.5px solid var(--i);border-radius:99px;font:800 10.5px Archivo,sans-serif;padding:3px 8px;pointer-events:none}' +
    '.zv .zvti{text-align:center;margin-top:10px}.zv .zvti b{font:900 15px Archivo,sans-serif}.zv .zvti div{font:600 12px Archivo,sans-serif;color:#55534d;margin-top:2px}.zv .zvti button{border:0;background:none;font:900 12px Archivo,sans-serif;color:var(--i);text-decoration:underline;padding:0}' +
    '.zv .zvr{display:flex;gap:4px;margin-top:14px;border-bottom:2px solid var(--i)}.zv .zvr button{flex:1;padding:6px 0;font:900 12px Archivo,sans-serif;border:2px solid var(--i);border-bottom:0;border-radius:10px 10px 0 0;background:#edeae3;color:var(--i)}.zv .zvr button.an{background:#fffdf6;margin-bottom:-2px;padding-bottom:8px}.zv .zvr small{font-weight:700;color:#8a857b}' +
    '.zv .zvg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}.zv .zvg button{border:0;background:none;padding:0;font:700 9.5px/1.15 Archivo,sans-serif;color:var(--i);text-align:center}.zv .zvg button .bb{height:78px;border:1.5px solid var(--i);border-radius:8px;overflow:hidden;background:#edeae3 center top/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:3px}.zv .zvg button.an .bb{outline:3px solid #f3cc3b;outline-offset:1px}.zv .zvg button.aus{opacity:.32}' +
    '@media(max-width:400px){.zv .zvh{width:206px;height:366px}.zv .zvh iframe{transform:scale(.5493)}.zv .zvpf{width:30px;height:30px}}@media(max-width:350px){.zv .zvh{width:176px;height:313px}.zv .zvh iframe{transform:scale(.4693)}.zv .zvw button{font-size:8.5px}}'+'.zv .zvwo{margin-top:9px;background:#eef3ff;border-radius:14px;padding:9px 10px}.zv .zvwo b{display:block;font:700 12.5px Archivo,sans-serif;color:#0a6cff;margin-bottom:6px}.zv .zvwo div{display:flex;flex-wrap:wrap;gap:5px}.zv .zvwo button{border:0;border-radius:99px;background:#fff;font:600 12.5px Archivo,sans-serif;padding:6px 11px;color:#1d1d1b}.zv .zvwo button.an{background:#0a6cff;color:#fff}'+'.zv .zvh.frei iframe{pointer-events:auto}.zv .zvnur.zvtap{background:#34c759;top:auto;bottom:7px;opacity:.92}'+'.zv .zvk{display:flex;gap:6px;justify-content:center;margin-top:10px}.zv .zvk button{border:2px solid var(--i);border-radius:99px;background:#fff;font:900 12.5px Archivo,sans-serif;padding:6px 12px;color:var(--i)}.zv .zvk button.g{background:#f3cc3b}.zv .zvhin{font:600 12px/1.35 Archivo,sans-serif;color:#55534d;text-align:center;margin:8px 6px 0}.zv .zvsp{margin-top:12px;border-top:2px solid var(--i);padding-top:8px}.zv .zvsg{margin-top:8px}.zv .zvsg b{display:block;font:900 11px Archivo,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:#55534d;margin-bottom:5px}.zv .zvsg div{display:flex;flex-wrap:wrap;gap:5px}.zv .zvsg button{border:1.5px solid var(--i);border-radius:99px;background:#fffdf6;font:800 11.5px Archivo,sans-serif;padding:4px 9px;color:var(--i)}.zv .zvsg button.an{background:#f3cc3b}.zv .zvsg button.aus{opacity:.38;border-style:dashed}'+'#zvgross{position:fixed;inset:0;z-index:300;background:rgba(29,29,27,.88);display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px}#zvgross .gh{position:relative;border:3px solid #fff;border-radius:26px;overflow:hidden;background:#edeae3}#zvgross iframe{width:375px;height:667px;border:0;transform-origin:0 0;display:block;pointer-events:none}#zvgross button{border:2px solid #fff;border-radius:99px;background:#f3cc3b;font:900 14px Archivo,sans-serif;padding:8px 18px}' +
    '#zvknopf{position:fixed;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:90;border:2px solid #1d1d1b;border-radius:99px;background:#f3cc3b;font:900 13px Archivo,sans-serif;padding:9px 14px;box-shadow:3px 3px 0 #1d1d1b;color:#1d1d1b}' +
    '#zvblatt{position:fixed;inset:0;z-index:200;background:rgba(29,29,27,.55);display:flex;align-items:flex-end;justify-content:center}#zvblatt .bl{width:min(430px,100vw);max-height:94vh;overflow:auto;background:#fffdf6;border:2px solid #1d1d1b;border-bottom:0;border-radius:18px 18px 0 0;padding:12px 12px 20px}#zvblatt .blk{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}#zvblatt .blk b{font:900 16px Archivo,sans-serif}#zvblatt .blk button{border:2px solid #1d1d1b;border-radius:99px;background:#fff;font:900 13px Archivo,sans-serif;padding:4px 12px}';
  function cssRein() { if (document.getElementById('zvcss')) return; var s = document.createElement('style'); s.id = 'zvcss'; s.textContent = CSS; document.head.appendChild(s); }

  // Unter dem Handy: Momente und Karten, die man nicht einfach erklicken kann
  var SPRUNG = [['Momente in der App', ['a_stempel', 'a_gewonnen', 'a_spielakt', 'a_voll', 'a_neuekarte', 'a_ticket', 'a_holen', 'a_nachricht']], ['Im Spiel', ['g_intro', 'g_ansturm', 'g_pinnwand', 'g_woche', 'g_ziel', 'g_mein', 'g_bohnen', 'g_pause']], ['Endkarten', ['e_laden', 'e_kritik', 'e_rekord', 'e_spielst', 'e_aus', 'e_knapp', 'e_stop']], ['Seiten', ['s_pass', 's_teil']]];
  function src() { if (Z.modus === 'app') return 'app.html?vorschau=frei&wer=' + Z.wer + '&cafe=' + Z.cafe; var v = VI[Z.v]; return v[3] + '.html?vorschau=' + (v[7] || v[0]) + '&wer=' + Z.wer + '&cafe=' + Z.cafe; }

  function html(o) {
    o = o || {}; cssRein();
    var app = Z.modus === 'app', v = VI[Z.v], h = '<div class="zv">';
    h += '<div class="zvw">' + WER.map(function (w) { return '<button type="button" data-zw="' + w[0] + '" class="' + (Z.wer === w[0] ? 'an' : '') + '"><i>' + w[1] + '</i>' + w[2] + '</button>'; }).join('') + '</div><div class="zvwt">' + esc(WER_T[Z.wer]) + '</div>';
    h += '<div class="zvz"><span class="zvcl">Café:</span><div class="zvtog zvcaf">' + [['echt', 'wie jetzt'], ['offen', 'offen'], ['pause', 'Pause'], ['zu', 'zu']].map(function (c) { return '<button type="button" data-zc="' + c[0] + '" class="' + (c[0] === 'zu' || c[0] === 'pause' ? 'zu ' : '') + (Z.cafe === c[0] ? 'an' : '') + '">' + c[1] + '</button>'; }).join('') + '</div></div>';
    var wl = Z.mit ? woListe() : []; if (wl.length) h += '<div class="zvwo"><b>Deine Änderung steht hier:</b><div>' + wl.map(function (w) { return '<button type="button" data-zv="' + w[1] + '" class="' + (!app && Z.v === w[1] ? 'an' : '') + '">' + esc(w[0]) + '</button>'; }).join('') + '<button type="button" data-zapp class="' + (app ? 'an' : '') + '">Ganze App</button></div></div>';
    if (hatEntwurf()) h += '<div class="zvmit"><span>Du hast etwas geändert, das noch nicht veröffentlicht ist.</span><div class="zvtog mit"><button type="button" data-zm="0" class="' + (!Z.mit ? 'an' : '') + '">Jetzt</button><button type="button" data-zm="1" class="' + (Z.mit ? 'an' : '') + '">Mit Änderung</button></div></div>';
    h += '<div class="zvb"><div class="zvh' + (app ? ' frei' : '') + '"><iframe class="zvf" title="Vorschau: so sehen es Gäste" src="' + src() + '"></iframe>' + (app ? '<div class="zvnur zvtap">👆 Antippbar</div>' : '<div class="zvdeck" data-zgross title="Groß anzeigen"></div><div class="zvnur">👁 Nur Ansicht · ' + esc(v[1]) + '</div>') + '</div></div>';
    h += '<div class="zvk">' + (app ? '<button type="button" data-zneu>↺ Von vorn</button>' : '<button type="button" class="g" data-zapp>‹ Zurück zur App</button>') + '<button type="button" data-zgross>🔍 Groß</button></div>';
    if (!app) { var q = v[6]; h += '<div class="zvti"><div>Kommt von: ' + (q[1] ? esc(q[0]) + ' · <button type="button" data-zq>ändern ›</button>' : esc(q[0])) + '</div></div>'; }
    else h += '<p class="zvhin">Tipp einfach im Handy herum wie ein Gast. Tippst du auf „Jetzt spielen“, siehst du die Karten aus dem Spiel.</p>';
    if (!o.ohneListe) h += '<div class="zvsp">' + SPRUNG.map(function (g) { return '<div class="zvsg"><b>' + g[0] + '</b><div>' + g[1].map(function (id) { var x = VI[id]; return '<button type="button" data-zv="' + id + '" class="' + (!app && id === Z.v ? 'an' : passt(id, Z.wer) ? '' : 'aus') + '">' + x[8] + ' ' + esc(x[1]) + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div>';
    return h + '</div>';
  }

  function zeigen(id, wer) { if (!VI[id]) return; Z.modus = 'karte'; Z.v = id; Z.reiter = VI[id][2]; if (wer) Z.wer = wer; else if (!passt(id, Z.wer)) Z.wer = VI[id][5]; merk(); }

  function binden(root, o) {
    o = o || {}; var neu = function () { root.innerHTML = html(o); binden(root, o); };
    letzt = JSON.stringify(entwurf() || {});
    window.__vorschauK = Z.mit ? entwurf() : null;
    window.ZVspiel = function () { zeigen(Z.wer === 'neu' || Z.wer === 'erstes' ? 'g_intro' : 'g_pinnwand', Z.wer); document.querySelectorAll('.zv').forEach(function (z) { var r = z.parentNode; r.innerHTML = html(); binden(r); }); };
    root.querySelectorAll('[data-zw]').forEach(function (b) { b.onclick = function () { Z.wer = b.dataset.zw; if (Z.modus !== 'app' && !passt(Z.v, Z.wer)) Z.modus = 'app'; merk(); neu(); }; });
    root.querySelectorAll('[data-zc]').forEach(function (b) { b.onclick = function () { Z.cafe = b.dataset.zc; merk(); neu(); }; });
    root.querySelectorAll('[data-zm]').forEach(function (b) { b.onclick = function () { Z.mit = b.dataset.zm === '1'; neu(); }; });
    root.querySelectorAll('[data-zv]').forEach(function (b) { b.onclick = function () { zeigen(b.dataset.zv); neu(); }; });
    root.querySelectorAll('[data-zapp],[data-zneu]').forEach(function (b) { b.onclick = function () { Z.modus = 'app'; merk(); neu(); }; });
    root.querySelectorAll('[data-zq]').forEach(function (b) { b.onclick = function () { var q = VI[Z.v][6]; var bl = document.getElementById('zvblatt'); if (bl) bl.remove(); if (window.zvGeh) window.zvGeh(q[1], q[2]); }; });
    root.querySelectorAll('[data-zgross]').forEach(function (b) { b.onclick = gross; });
  }

  function gross() {
    var a = document.getElementById('zvgross'); if (a) a.remove();
    var hoch = Math.min(window.innerHeight - 90, 667 * 1.15), s = hoch / 667;
    var d = document.createElement('div'); d.id = 'zvgross';
    d.innerHTML = '<div class="gh" style="width:' + Math.round(375 * s) + 'px;height:' + Math.round(667 * s) + 'px"><iframe style="transform:scale(' + s + ');pointer-events:' + (Z.modus === 'app' ? 'auto' : 'none') + '" src="' + src() + '"></iframe></div><button type="button">✕ Schließen</button>';
    document.body.appendChild(d); d.querySelector('button').onclick = function () { d.remove(); }; d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
  }

  // Auf den Unterseiten: Knopf „So sehen es Gäste“, öffnet das Handy passend zur Seite
  function knopf(seite, tab) {
    var k = document.getElementById('zvknopf');
    if (!seite || seite === 'start') { if (k) k.remove(); return; }
    if (!k) { k = document.createElement('button'); k.id = 'zvknopf'; k.type = 'button'; k.textContent = '👁 So sehen es Gäste'; document.body.appendChild(k); }
    k.onclick = function () { blatt(seite, tab); };
  }
  function blatt(seite, tab) {
    var id = seite === 'texte' ? (tab === 'neues' ? 'a_neues' : 'g_pinnwand') : SEITE_V[seite] || 'a_karte', caf = 'echt';
    var e = entwurf() || {}, ks = Object.keys(e);
    // Die zuletzt passende Änderung bestimmt Ansicht und Café-Zustand (z. B. Überschrift bei Pause → Pinnwand in der Pause)
    for (var i = ks.length - 1; i >= 0; i--) { var t = KEY_V[ks[i]]; if (t) { var pz = seite === 'texte' && tab === 'neues' ? t[0] === 'a_neues' : true; if (pz) { id = t[0]; if (t[1]) caf = t[1]; break; } } }
    if (ks.indexOf('pause') >= 0) caf = e.pause ? 'pause' : 'offen';
    Z.cafe = caf; zeigen(id); Z.weg = -1; Z.mit = true;
    var wl = woListe(); if (wl.length) { zeigen(wl[0][1], passt(wl[0][1], Z.wer) ? Z.wer : 0); } else { Z.modus = 'app'; merk(); }   // mit Änderung: gleich die erste Stelle, wo Gäste sie sehen; sonst die antippbare App
    var a = document.getElementById('zvblatt'); if (a) a.remove();
    var d = document.createElement('div'); d.id = 'zvblatt';
    d.innerHTML = '<div class="bl"><div class="blk"><b>👁 So sehen es Gäste</b><button type="button" data-zu>✕</button></div><div class="blr"></div></div>';
    document.body.appendChild(d);
    var r = d.querySelector('.blr'); r.innerHTML = html(); binden(r);
    d.querySelector('[data-zu]').onclick = function () { d.remove(); };
    d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
  }
  // Nach jeder Änderung im Entwurf: offenes Handy neu laden (kurz gewartet, damit nicht jeder Buchstabe lädt)
  var nt = 0, letzt = '';
  function geaendert() { clearTimeout(nt); nt = setTimeout(function () { var k = JSON.stringify(entwurf() || {}); if (k === letzt) return; letzt = k; document.querySelectorAll('.zv').forEach(function (z) { var r = z.parentNode; r.innerHTML = html(); binden(r); }); }, 1200); }
  ['input', 'change', 'click'].forEach(function (n) { document.addEventListener(n, function (e) { if (e.target && e.target.closest && e.target.closest('.zv,#zvgross,#zvknopf')) return; geaendert(); }, true); });

  window.ZV = { html: html, binden: binden, knopf: knopf, blatt: function (seite, tab) { blatt(seite === 'start' ? '' : seite, tab); }, zeigen: zeigen, geaendert: geaendert, V: V };
})();

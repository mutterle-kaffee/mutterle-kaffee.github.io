# Hinweise für Claude – mutterle-kaffee.de / Spiel „Paul allein im Café“

An diesem Repository arbeiten mehrere Chats parallel (Desktop und Handy). Damit nichts verloren geht:

## Vor jeder Änderung
1. **Immer zuerst den neuesten Stand holen** (`git pull` bzw. frisch klonen) – auch mitten im Chat, wenn länger nichts hochgeladen wurde.
2. **Nie eine ältere Kopie einer Datei komplett drüberladen** (vor allem `paul-test.html` und `paul.html`). Änderungen immer gezielt in den aktuellen Stand einbauen.
3. Wurde der Push abgelehnt, weil es neuere Änderungen gibt: erst holen und zusammenführen, nie erzwingen (`--force`).
4. Hat ein Chat Sachen gebaut, die noch nicht hochgeladen sind: erst den neuesten Stand holen, dann prüfen, was davon schon da ist, und nur den Rest einbauen.

## Testseite und Live
- **Seit 14.12.2026, 18 Uhr: Live-Spiel geschlossen** (Hinweis „Kurz geschlossen“). Schalter `WARTUNG` seit 17.12. in `js/zugang.js` (mit Codefeld); wieder öffnen = `false` (nur nach Pauls Ja). Paul kommt mit `paul.html?trotzdem=1` selbst rein. In der App: 2 Sek. auf „Karte“ halten → Test-Menü → „▶ Spiel öffnen (für alle noch geschlossen)“ (`spielAuf(true)` in `app.html`) – oder 2 Sek. auf den gelben „Spiel“-Button halten.
- `paul-test.html` = Testseite. Änderungen dort direkt hochladen, ohne zu fragen.
- `paul.html` = Live-Seite. **Nur mit Pauls ausdrücklichem Ja** für genau diese Änderung.
- Wenn Paul „antworte“ / „antworte erst“ / „nichts verändern“ sagt: nur antworten, nichts ändern.

## Neue Story (seit 12.12.2026, nur Testseite)
- Läuft nur mit `paul-test.html?story=1` (startet frisch, sichert den eigenen Spielstand). Zurück: `?story=0`.
- Story-Code steht in `js/story.js`. In `paul-test.html` hängt alles am Schalter `STORY_NEU` – ohne `?story=1` ist das Spiel unverändert.
- Ablauf (seit 13.12.2026): erster Tag (inkl. Papierkram und Latte Art üben) → Oma-Szene am Aufsteller → Garten + gleich die Gießkanne (Garten-Tag: gießen, 10 Blumen, 3 Vasen, Bewohner-Vase, Oma an der Staffelei) → hinterer Garten/Rosenbogen (erst nur Farbe mischen, Fläschchen im Regal am Mischtopf; Obst erst ab Backstube) → Backstube → Kuhweide → Garderobe → Rösterei → Café gestalten → Finale → freies Spiel. Zwischen zwei Kapiteln liegt eine Schicht (außer Garten → Gießkanne). Veranstaltungsraum bleibt zu.
- Verschlossene Räume sind wie in der Demo nur über Nebel + Sperre zu (`ZU_L`, `zuFrei`), die Raum-Schalter (`BACKSTUBE_OFFEN` usw.) bleiben an.
- Blumen-Oma und Stammgast im neuen Design sind auf der Testseite eingebaut (12.12., 18:05): `storyOma()` liefert jetzt `blumenOmaMesh()` (Story-Szenen, Garten-Szene, Bewohnerin mit Rollator), Stammgast und Feger nutzen `stammMesh()`. Entwürfe aller Figuren: Projekt-Dokument „Figuren – Aussehen“.

## Anfang (seit 13.12.2026, live)
- Beim allerersten Start: U15 fährt vor dem grünen Klapptisch vorbei → Kamera fährt zu Paul und der Oma beim Tee (kein Intro-Text) → Filmblende → Café mit Vater und Kind. Läuft einmal (`mut_tee_intro`), Code: `teeStart`/`teeTick`/`teeBlende`, `INTRO.tee`. Vorschau auf der Testseite: `?tee=1`.
- Skizze von Ihr (Kuhweide): Paul schenkt Tee ins Leere (`skizzeMalen`).

## Story-Test-Datei (seit 13.12.2026, abends)
- `paul-test.html` lädt jetzt **`js/story-test.js`**, `paul.html` weiter `js/story.js`. Story-Änderungen nur in `story-test.js`; beim Live-Stellen `story-test.js` nach `story.js` kopieren (nach Pauls Ja).
- Neu in story-test.js: Fortschritt als Liste `mut_story_fertig` (alte Nummer wird übernommen). Reihenfolge: Garten-Szene (Oma an der Tür, Kuchen-Frage, Blumen pflücken, Blume in ihren Dutt, Gießkanne, Sie zeichnet auf der Parkbank, Oma vor dem Spiegel ohne Spiegelbild) → Garten-Tag + Schicht → Garderobe (Omas Schlüssel mit Blume steckt in der Tür, Paul dreht ihn) → hinterer Garten → Backstube → Kuhweide → Rösterei → Gestalten → Finale.
- Vor dem Garten muss man Sie an der Kuhweide getroffen haben (`mut_sie_m1`); der Hund bellt, Kamera schwenkt hin. Zweite Skizze von Ihr hängt einige Minuten nach der Garten-Szene am Rosenbogen (`mut_sie_sk2`).
- Garten zuerst (Sie noch nicht getroffen, seit 14.12.): nach der Garten-Szene kreisen dauerhaft 2 Symbole (rot + hellblau) über ihr an der Kuhweide, bis man sie trifft (`sieWacheN`, `bote.sie`); Pause bei Bewohner-Vase/Fundsache. Die übrigen 3 machen den Garten-Tag.
- Obstgarten-Oma aus; `omaVor()` zeigt vor dem Aufmachen nie mehr als eine Blumenoma.
- Garten-Szene (Stand 13.12. abends): Oma steht draußen vor der Terrassentür im Nebel, kein Zoom, Paul steckt ihr die blaue Blume hinters Ohr, Gießkanne, Oma läuft rechts raus, Schwenk zu Ihr auf der Parkbank. Danach steht die Oma still vor dem Spiegel in der Garderobe (`mut_story_spiegelOma`), bis die Garderobe aufgeht.
- Pflegerin: steht zuerst oben im langen Gang bei der Garderobe (`BV_OBEN`, Vase links), trägt die Vase nach den Blumen zum Aufzug (`mut_bv_umzug`).
- Idee (noch nicht gebaut): Story nur über die 5 fliegenden Symbole erzählen, Heute-Leiste nur für Tägliches.

## Außerdem auf der Testseite (für alle, nicht nur Story)
- Erster Tag (14.12.2026 abends, seit 19:35 auch live): kurze Heute-Texte in `t1Liste` (Verb vorne, Fortschritt als Punkte über `t1Punkte`, „Latte Art üben ●○○“ statt Milchherzen). Nach der Oma-Szene zeigt die Kopfleiste nur „Aufsteller rausstellen“ (`heuteDezent`, `mut_story_omaW`). Geht Paul ~8 s nicht Richtung Aufsteller (Symbole fliegen bei „Mach auf – die Oma wartet“ jetzt überhaupt erst los, vorher blockiert), holen ihn die 2 Symbole ab und fliegen zurück (`S._aufZiel`, `S._abh` in `storySchwarmTick`).
- Heute-Anzeige (14.12.2026, 19:45, seit 19:50 auch live): sitzt nicht mehr in der Kopfleiste, sondern links unter der Leiste im Spielbild (`heuteLinks`); `#vsp` (rechts) wird dabei nicht verschoben – sonst hüpft das Gieß-Icon. Mühle am ersten Tag in zwei Schritten: „Bohnen aus dem Schrank holen“ → mit Tüte „Bohnen in die Mühle schütten“.
- Lern-Hinweis im ruhigen Modus: beiger Ring + Punktspur nur beim allerersten Kassieren, Kaffee machen, Geschirr abholen und Spülen (`lernHinweis`, `mut_lern_*`).

## Tagesrhythmus (14.12.2026 abends, seit 21 Uhr auch live)
- Morgens (ab Tag 2, erster Tag fertig, 1× pro Tag `mut_morgen_tag`): Karte „Guten Morgen!“ mit „Schicht starten“ (`oeffnen()`) oder „Ins Café“ (`morgenKarte`, `tagKartenTick` in `hausTick`).
- Alle Heute-Aufgaben erledigt → Kopfleiste „✓ Für heute geschafft · Tag beenden“ → `feierabendKarte()` → „Bis morgen“ → `tschuess()`: Abschiedsbild mit Mond, nach ~3,8 s schließt es das Spiel in der App (`parent #spielzu`); „Doch noch weiterspielen“ möglich. `mut_tag_ende` = Tag beendet, `mut_schicht_tag` = heute eine Schicht gespielt.
- Oma am Aufsteller (`S._omaWM`) wird in `omaVor()` nie ausgeblendet; `finaleEnde` gibt Pulli/Symbole auch beim Überspringen; Karten stellen den Spielzustand genau wieder her (`tagPause`); keine Morgenkarte, solange `mut_story_omaW` (14.12. 21:45, Test + live).
- Lupe „näher“ unten rechts ist weg (`#zoom{display:none}`, 14.12. 21:15, Test + live) – Zoomen nur noch mit zwei Fingern.
- Schicht jederzeit (14.12., 21:10, seit 21:15 live): Aufsteller funktioniert auch am ersten Tag nach dem Vater (`t1Phase()==='vitrine'`); die allererste Schicht ist immer die Probeschicht (`mut_probe` in `oeffnen()`), Frage am Aufsteller: „Deine erste Schicht?“.
- Weggabelung (einmal, `mut_weg`): nach dem Kaffee für den Vater (`mut_t1`→'vitrine') Karte „Schicht spielen“ / „Erst umschauen“ (`weggabelung()`). Schicht → Probeschicht: `S._probe` = Zeit ×4 (~2,5 Min), keine Rush-Phase, `druck()`=0, Geduld ×0,4 Verbrauch, immer nur 1 Gast, Tagesziel 4; wird in `ende()` zurückgesetzt. Danach geht der erste Tag (Vitrine, Putzen, Oma) normal weiter.
- Story: „Bis morgen“ zählt `mut_tage_beendet` hoch; `STORY_API.schichtenFertig` = Schichten + beendete Tage → Story geht auch ohne Schicht weiter. Text in story-test.js: „Spiel eine Schicht – oder beende den Tag“.

## App laden (14.12.2026 abends, seit 22 Uhr live in `app.html`, `app-test.html` = Testkopie)
- Schmaler Hinweis „mutterle als App · Kostenlos · ohne App Store · [Laden]“ statt der langen Anleitung (`asBanner`), Fenster von unten im App-Store-Stil (`appSheet`): Symbol, Preis/Konto/Löschen, Satz, echte Bildschirmfotos `img/app-shot-*-k.jpg`. iPhone Safari: ein Satz mit Teilen-Symbol + aufklappbare Schritte + Link kopieren; iPhone anderer Browser/In-App: „nur in Safari“ + Link kopieren; Android: echter Installieren-Knopf. Kommt von selbst nach neuem Stempel oder ab dem 2. Besuchstag, höchstens 1× pro Woche (`asMoment`, `mut_as_*`). Alte Anleitung mit `?altinst`.
- `manifest.webmanifest` hat jetzt Beschreibung + 3 `screenshots` (`img/app-shot-*.jpg`, 540×1170) für den großen Android-Dialog.

## Ringe/Uhren (seit 14.12.2026, live)
- Alles im Stil vom Boden-Ring (`brMalen`): blasse Logo-Form, weicher Rand, Fortschritt als Linie in der Formfarbe – kein Schwarz, keine Ampelfarben. Helfer: `uhrHalb` (wartende Menschen = roter Halbkreis), `formRing` (Form + Linie). Lern-Hinweis ohne dünnen Ring, mit weichem Schein.

## Dampflanzen-Fäustlinge (seit 14.12.2026, live)
- Garderoben-Fach `haende`, Teil `dampflanze` (q:'dl' → nie Zufallsgeschenk). Kommt im ersten Überraschungspaket (bzw. nächsten, `mut_dl_paket`), Paul zieht sie direkt an.
- Zisch-Wisch: schneller Daumen-Wisch (Joystick-Pointer >34px in ≤110ms) oder Leertaste = Dampfstoß in Wischrichtung (`DL`, `dlLos`, `dlTick`, `dlPose`). Nur vor dem Aufmachen. Druck lädt in ~2,6 s, Hände voll = schwach.

## Schicht neu (seit 13.12.2026, live für alle)
- Standard an (Test und Live). `?schicht=alt` schaltet auf dem Gerät zurück, `?schicht=neu` wieder an. Alles hängt an `SN` / `snAn()` in `paul-test.html`.
- Neu: schlanke Leiste oben (Uhr mit Tagesbalken, glückliche Gäste, 3 Fehler als Logo-Formen), Bestellblasen mit Geduldsrand statt Zahlenring, keine Schilder/Ziel-Marker/Bestellzettel, Hinweistexte nur einmal, keine anhaltenden NEU-Karten, einmalige Karte „So läuft die Schicht“, „Feierabend“ statt „Schicht vorbei!“, Endkarte aufgeräumt.
- Gäste sprechen höchstens alle ~16 s; Sätze aus der Kommandozentrale (Texte → Sprüche → „Schicht · …“, Schlüssel `spr_s_*`).

## Zugangscode + Startkarte (17.12.2026, seit 22:20 live)
- `js/zugang.js`: „Kurz geschlossen“ mit Codefeld („Du hast einen Code von Paul?“). Codewort kennt nur Paul, im Code steht nur ein Hash (Groß/klein, Leerzeichen, Punkte egal). Einladungslink `?code=…` (paul.html oder app-test.html). Zugang pro Gerät in `mutzugang` (ohne mut_-Vorsilbe → übersteht Spiel-Neustart). Schalter `WARTUNG` in zugang.js. Testseite zeigt die Sperre nur mit `?wartung=1`.
- Live: alte Inline-Sperre in paul.html ersetzt – die Sperre kommt jetzt aus zugang.js (Wieder-Öffnen für alle = `WARTUNG=false` in zugang.js, nur nach Pauls Ja). app.html lädt zugang.js (Einladungslink `app.html?code=…`). Achtung: paul.html ist nicht mehr 1:1 per sed aus paul-test.html erzeugbar (Story-Zeilen: live story.js für alle) – Änderungen gezielt übertragen.
- Startkarte bei jedem Start (`START_K`, einmal pro Laden), sobald die Weggabelung durch ist (`mut_weg`), außer `mut_story_omaW`: `morgenKarte(true)` → „Schön, dass du da bist“ bzw. am neuen Tag „Guten Morgen!“. Schicht-Knopf ohne Kuchen → `aufFrage()`.
- Endkarte ab 3 Schichten: „Nochmal“ startet gleich die nächste Schicht (`NOCHMAL_AUF`), neuer Knopf „🌷 Café entdecken“ (`#ekcafe`) geht ruhig ins Café.

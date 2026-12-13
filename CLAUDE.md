# Hinweise für Claude – mutterle-kaffee.de / Spiel „Paul allein im Café“

An diesem Repository arbeiten mehrere Chats parallel (Desktop und Handy). Damit nichts verloren geht:

## Vor jeder Änderung
1. **Immer zuerst den neuesten Stand holen** (`git pull` bzw. frisch klonen) – auch mitten im Chat, wenn länger nichts hochgeladen wurde.
2. **Nie eine ältere Kopie einer Datei komplett drüberladen** (vor allem `paul-test.html` und `paul.html`). Änderungen immer gezielt in den aktuellen Stand einbauen.
3. Wurde der Push abgelehnt, weil es neuere Änderungen gibt: erst holen und zusammenführen, nie erzwingen (`--force`).
4. Hat ein Chat Sachen gebaut, die noch nicht hochgeladen sind: erst den neuesten Stand holen, dann prüfen, was davon schon da ist, und nur den Rest einbauen.

## Testseite und Live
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

## Außerdem auf der Testseite (für alle, nicht nur Story)
- Lern-Hinweis im ruhigen Modus: beiger Ring + Punktspur nur beim allerersten Kassieren, Kaffee machen, Geschirr abholen und Spülen (`lernHinweis`, `mut_lern_*`).

## Schicht neu (seit 13.12.2026, live für alle)
- Standard an (Test und Live). `?schicht=alt` schaltet auf dem Gerät zurück, `?schicht=neu` wieder an. Alles hängt an `SN` / `snAn()` in `paul-test.html`.
- Neu: schlanke Leiste oben (Uhr mit Tagesbalken, glückliche Gäste, 3 Fehler als Logo-Formen), Bestellblasen mit Geduldsrand statt Zahlenring, keine Schilder/Ziel-Marker/Bestellzettel, Hinweistexte nur einmal, keine anhaltenden NEU-Karten, einmalige Karte „So läuft die Schicht“, „Feierabend“ statt „Schicht vorbei!“, Endkarte aufgeräumt.
- Gäste sprechen höchstens alle ~16 s; Sätze aus der Kommandozentrale (Texte → Sprüche → „Schicht · …“, Schlüssel `spr_s_*`).

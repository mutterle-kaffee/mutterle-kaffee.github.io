# Bohnenkarten – „Bohnen aus aller Welt“

Abgestimmt am 06.12.2026 (Handy-Chat). Diese Datei ist die Vorlage zum Einbauen ins Spiel `paul.html`.

## Was eingebaut werden soll

- Im **Erinnerungsregal-Fenster** (`regalAuf()` in `paul.html`) kann man eine **gefundene Bohne antippen** → es öffnet sich ihre **Bohnenkarte** (Texte unten).
- Unentdeckte Bohnen bleiben als „?“ – keine Karte.
- **Keine Belohnung** fürs Komplettieren, keine extra Wissenskarten. Nur diese eine Kartenart.
- Neue Bohne **Panama · Boquete · Geisha** kommt dazu (13 statt 12), **legendär = noch seltener** als Jamaika/Hawaii.
- Geändert gegenüber dem bisherigen Spiel: **Äthiopien = Natural**, **Honduras = Natural**, **Kolumbien = Anaerobic**.

### Aufbau jeder Karte

1. Flagge · Land · Region
2. ⛰️ Höhe · 💧 Aufbereitung · 🌱 Sorten
3. ☕ Geschmack
4. **Warum schmeckt er so?** – jeweils *Ursache → was passiert → Geschmack*
5. 💡 Fakt

### Bezug zum Code

Bisheriges Array `BOHNEN` (Index = gespeicherte Nummer in `mut_bohnen`, **Reihenfolge nicht ändern**, sonst passen gespeicherte Funde nicht mehr):

| Index | Land | Region | Seltenheit |
|---|---|---|---|
| 0 | Äthiopien | Yirgacheffe | normal |
| 1 | Kolumbien | Huila | normal |
| 2 | Brasilien | Cerrado | normal |
| 3 | Guatemala | Antigua | normal |
| 4 | Kenia | Nyeri | normal |
| 5 | Costa Rica | Tarrazú | normal |
| 6 | Indonesien | Sumatra | normal |
| 7 | Peru | Cajamarca | normal |
| 8 | Honduras | Marcala | normal |
| 9 | Ruanda | Kivu | normal |
| 10 | Jamaika | Blue Mountain | selten ✨ (Flag 1) |
| 11 | Hawaii | Kona | selten ✨ (Flag 1) |
| **12 (neu)** | **Panama** | **Boquete · Geisha** | **legendär 🌟 (z. B. Flag 2, Gewicht kleiner als bei ✨)** |

Hinweis: Im Paket (`paketExtra`) bekommen normale Bohnen Gewicht 4, seltene 1 – für Panama etwas wie 0,25 (z. B. nur jede 4. Ziehung zählen) einbauen.

---

## Die 13 Karten

### 🇧🇷 Brasilien · Cerrado Mineiro
- ⛰️ **Höhe:** 800–1.300 m
- 💧 **Aufbereitung:** Natural
- 🌱 **Sorten:** Catuaí, Mundo Novo
- ☕ **Geschmack:** Schokolade, Nuss, Karamell, wenig Säure, voller Körper
- **Warum schmeckt er so?**
  - ⛰️ Eher niedrige Höhe → Kirschen reifen schneller → wenig Säure, mehr Schokolade & Nuss statt Frucht
  - 💧 Natural → Bohne trocknet in der ganzen Kirsche → mehr Süße und voller Körper
  - 🌱 Catuaí & Mundo Novo → robuste, ertragreiche Sorten → runder, verlässlicher Geschmack
- 💡 **Fakt:** Brasilien produziert rund ein Drittel des Kaffees der Welt. Das Cerrado ist so flach, dass Maschinen ernten können.

### 🇪🇹 Äthiopien · Yirgacheffe
- ⛰️ **Höhe:** 1.900–2.200 m
- 💧 **Aufbereitung:** Natural
- 🌱 **Sorten:** Heirloom (einheimische Ursorten)
- ☕ **Geschmack:** Blaubeere, Erdbeere, blumig
- **Warum schmeckt er so?**
  - 💧 Natural → Bohne trocknet in der ganzen Kirsche → intensive, fruchtige Beerennoten
  - ⛰️ Sehr hoch → langsame Reife → lebendige Säure
  - 🌱 Ursorten → Geschmack, den es sonst nirgends gibt
- 💡 **Fakt:** Äthiopien ist die Heimat von Arabica mit tausenden einheimischen Sorten. Gewaschen schmeckt Yirgacheffe klar und blumig, natural fruchtig nach Blaubeere.

### 🇰🇪 Kenia · Nyeri
- ⛰️ **Höhe:** 1.600–1.800 m
- 💧 **Aufbereitung:** Washed (doppelt fermentiert)
- 🌱 **Sorten:** SL28, SL34
- ☕ **Geschmack:** Schwarze Johannisbeere, Grapefruit, saftig
- **Warum schmeckt er so?**
  - 🌱 SL28 → bildet besonders viel Säure → Beere & Zitrus
  - 💧 Doppelte Fermentation → sehr saubere Tasse → kräftige, klare Säure
- 💡 **Fakt:** SL28 wurde 1931 in Kenia aus einer trockenheitsresistenten Pflanze gezüchtet – SL28 und SL34 wachsen fast nirgends sonst.

### 🇷🇼 Ruanda · Kivu
- ⛰️ **Höhe:** 1.500–2.000 m
- 💧 **Aufbereitung:** Washed
- 🌱 **Sorten:** Red Bourbon
- ☕ **Geschmack:** Rote Früchte, Karamell, sirupartig
- **Warum schmeckt er so?**
  - 🌱 Bourbon → von Natur aus süß → Karamell
  - ⛰️ Hoch, mit Seeklima vom Kivusee → langsame Reife → rote Frucht
- 💡 **Fakt:** 95 % aller Kaffeepflanzen in Ruanda sind Bourbon. Es gibt über 300 Waschstationen im Land.

### 🇬🇹 Guatemala · Antigua
- ⛰️ **Höhe:** 1.300–1.600 m
- 💧 **Aufbereitung:** Washed
- 🌱 **Sorten:** Bourbon, Caturra
- ☕ **Geschmack:** Dunkle Schokolade, brauner Zucker, roter Apfel, etwas Gewürz
- **Warum schmeckt er so?**
  - 🌋 Vulkanboden → viele Mineralien → voller Körper
  - 💧 Washed → klar → Apfel-Säure kommt durch
- 💡 **Fakt:** Das Tal liegt zwischen drei Vulkanen – der Fuego streut ab und zu frische, mineralreiche Asche auf die Felder.

### 🇨🇷 Costa Rica · Tarrazú
- ⛰️ **Höhe:** 1.200–1.800 m
- 💧 **Aufbereitung:** Honey
- 🌱 **Sorten:** Caturra, Catuaí
- ☕ **Geschmack:** Honig, Steinobst, sauber und süß
- **Warum schmeckt er so?**
  - 💧 Honey → ein Teil des Fruchtfleischs trocknet an der Bohne → süßer als washed, klarer als natural
- 💡 **Fakt:** Hier eröffnete im Jahr 2000 die erste unabhängige kleine Mühle Costa Ricas – der Start der „Micromill-Revolution“.

### 🇭🇳 Honduras · Marcala
- ⛰️ **Höhe:** 1.300–1.700 m
- 💧 **Aufbereitung:** Natural
- 🌱 **Sorten:** Bourbon, Catuaí, Caturra
- ☕ **Geschmack:** Melone, tropische Früchte, süß
- **Warum schmeckt er so?**
  - 💧 Natural → Fruchtzucker zieht in die Bohne → tropische Frucht statt Karamell
  - ⛰️ Hochland mit Schatten → langsame Reife → süß und ausgewogen
- 💡 **Fakt:** Café de Marcala war 2005 die erste geschützte Herkunft in ganz Mittelamerika.

### 🇵🇦 Panama · Boquete · Geisha 🌟 (neu, legendär)
- ⛰️ **Höhe:** 1.500–1.900 m
- 💧 **Aufbereitung:** Washed
- 🌱 **Sorten:** Geisha
- ☕ **Geschmack:** Jasmin, Bergamotte, Zitrusblüte, teeartig
- **Warum schmeckt er so?**
  - 🌱 Geisha → stammt ursprünglich aus Äthiopien → extrem blumig
  - ⛰️ Hoch, auf Vulkanboden → elegante Säure
- 💡 **Fakt:** 2004 gewann die Hacienda La Esmeralda damit „Best of Panama“ und erzielte den bis dahin höchsten Auktionspreis für Kaffee.

### 🇨🇴 Kolumbien · Huila
- ⛰️ **Höhe:** 1.500–2.100 m
- 💧 **Aufbereitung:** Anaerobic (danach washed)
- 🌱 **Sorten:** Caturra, Castillo
- ☕ **Geschmack:** Rote Früchte, Wein, Zimt, sehr intensiv
- **Warum schmeckt er so?**
  - 💧 Anaerobic → Kirschen oder Bohnen gären in luftdicht verschlossenen Tanks ohne Sauerstoff → ganz neue, kräftige Aromen
  - ⛰️ Hoch, zwischen zwei Andenketten → frische Säure
- 💡 **Fakt:** „Anaerobic“ beschreibt nur die Gärung – es gibt Anaerobic Natural, Washed und Honey. In Huila wird zweimal im Jahr geerntet.

### 🇵🇪 Peru · Cajamarca
- ⛰️ **Höhe:** 1.600–1.900 m
- 💧 **Aufbereitung:** Washed
- 🌱 **Sorten:** Caturra, Bourbon, Typica
- ☕ **Geschmack:** Karamell, Kakao, rote Beeren
- **Warum schmeckt er so?**
  - ⛰️ Hoch in den Anden → helle Tasse
  - 🌱 Sortenmix → Kakao und Frucht zugleich
- 💡 **Fakt:** Der Kaffee kommt von Kleinbauern mit meist 1 bis 10 Hektar Land.

### 🇮🇩 Indonesien · Sumatra
- ⛰️ **Höhe:** 1.200–1.600 m
- 💧 **Aufbereitung:** Wet-Hulled (Giling Basah)
- 🌱 **Sorten:** Ateng, Tim Tim
- ☕ **Geschmack:** Erde, Zeder, Tabak, dunkle Schokolade
- **Warum schmeckt er so?**
  - 💧 Giling Basah → Bohne wird noch feucht geschält → erdig, schwerer Körper, kaum Säure
- 💡 **Fakt:** Das Verfahren hilft, im heißen, feuchten Klima schneller zu trocknen.

### 🇯🇲 Jamaika · Blue Mountain ✨
- ⛰️ **Höhe:** um 1.000 m
- 💧 **Aufbereitung:** Washed
- 🌱 **Sorten:** Typica
- ☕ **Geschmack:** Mild, süß, nussig, kaum bitter
- **Warum schmeckt er so?**
  - 🌱 Typica → alte, zarte Sorte → mild
  - 🌫️ Kühle Nebel → langsame Reife → weich und süß
- 💡 **Fakt:** Der einzige Kaffee, der in Holzfässern statt Säcken verschickt wird. Über 80 % gehen nach Japan.

### 🇺🇸 Hawaii · Kona ✨
- ⛰️ **Höhe:** 150–1.000 m
- 💧 **Aufbereitung:** Washed
- 🌱 **Sorten:** Typica
- ☕ **Geschmack:** Mild, süß, weich
- **Warum schmeckt er so?**
  - 🌍 Weit weg vom Äquator → kühler → schon wenig Höhe reicht
  - ☁️ Nachmittags Wolken → Schutz vor Hitze
- 💡 **Fakt:** Sonnige Vormittage, Wolken am Nachmittag, milde Nächte und Vulkanboden – nur Kaffee aus den Kona-Distrikten darf „Kona“ heißen.

---

Offen (noch nicht entschieden, nicht einbauen): Latte-Art-Stufen (Vorschlag 20 Stufen bis Meister-Barista), Freischalten über Serien + Zufall, seltenere Fotos ohne Garantie.

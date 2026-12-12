# Design

Welt: **Versandetikett**. Landingpage und App sehen aus wie ein Paketaufkleber: weiße Felder mit kräftigen Linien, kleine Feldbezeichner, Ziffern so groß wie eine Leitzahl. Marke: Kleiner Handgriff (siehe PRODUCT.md). Werte in `packages/brand/tokens.css`.

## TOM10-Feinschliff · nur die App

Die mobile App übernimmt Waldgrün `#002E22`, Creme `#FCF3E5` und Goldocker `#F8A512` aus dem TOM10-Designsystem. Der App-Kopf reicht auf dem Handy bis an den Rand. Primäraktionen sind deckend, Etiketten und Schaltflächen sanft gerundet. Nur die überlagernde Leiste der Liste darf dezent transparent sein, soweit Einstellungen und Browser es erlauben. Schrift, Paketnummer-Bildzeichen, große Nummern, Stempel und weißer Hintergrund des Versandcodes bleiben erhalten. Browser- und App-Icons zeigen dieselbe Bildmarke mit cremefarbenen Ecken und ockerfarbenem Mittelpunkt auf Waldgrün. Die Landingpage und ihre gemeinsamen Markenwerte unten sind von diesem Feinschliff nicht betroffen.

## Farben

| Rolle | Wert | Einsatz |
| --- | --- | --- |
| Waldgrün | `#23473D` | Rahmen, Feldlinien, Überschriften, Ziffern, Hauptschaltfläche |
| Creme | `#F7F1E5` | Grundfläche |
| Etikett | `#FFFDF8` | Etiketten- und Feldflächen |
| Ocker | `#C79B46` | Markierung: Fuß der Nummernfelder, Schrittziffern, Testphase-Block, Fokusring |
| Ocker hell | `#ECD9B0` | gedrückter Zustand, Platzhalter |
| Dunkles Grün | `#262C28` | Fließtext, Strichcode, Fußbereich |
| Text leise | `#4A5A52` | Nebentext (aus Waldgrün getönt, kein Grau) |
| Linie leise | `#C9C2B2` | Hilfslinien innerhalb eines Felds, erledigte Felder |

Strategie: zurückhaltend mit einer Markierungsfarbe. Ocker nie als Textfarbe auf Creme.

## Schrift

- Bricolage Grotesque 700/800: Titel, Wortmarke, alle Ziffern (`tabular-nums`, Laufweite −0,04em, Zeilenhöhe 0,82).
- Atkinson Hyperlegible Next 400/700: Text, Bedienung, Feldbezeichner (`.kh-feldname`, 13 px, 700).
- Selbst gehostet über `@fontsource`, keine fremden Server.

## Formen

- Rahmen 3 px, Feldlinien 2 px, Hilfslinien 1 px. Ecken höchstens 2 px rund (Ausnahme: Handy-Nachbau).
- Feld = Fläche mit Bezeichner oben links (`Nr.`, `Inhalt`, `Paketnummer`).
- Nummernfeld (App `.tile`, Landing `.tag`): Etikett mit `Nr.`, großer Ziffer und ockerfarbenem Fuß mit der Handlung.
- Stempel „Abgegeben“: Waldgrün, Großbuchstaben, umrandet, −9° gedreht. Einziger animierter Moment (Einstempeln mit Unschärfe und Skalierung, `prefers-reduced-motion` beachtet).
- Strichcode-Streifen als Trenner in Etikettenfüßen (feste Strichbreiten, rein dekorativ).
- Schrittziffern sitzen in einem ockerfarbenen Quadrat, als Echo des Quadrats in der Bildmarke.

## Abstände

4er-Raster (`--kh-1` 4 px bis `--kh-9` 96 px). Mehr Raum über einer Überschrift als darunter.

## Bedienung (App)

- Ziele mindestens 48 px, Hauptschaltflächen 52–64 px, feste Leiste unten für die Einhandbedienung.
- Status nie nur über Farbe: offene Felder tragen „Code zeigen“, erledigte den Stempel und stehen in eigener Gruppe.
- „Code zeigen“ auf weißem Grund, Bildschirm bleibt an (Wake Lock).

## Bilder

Keine Fotos und keine generierten Rasterbilder. Karton, Handy und Teilen-Menü sind in HTML/CSS/SVG nachgebaut; die App-Icons erzeugt `scripts/make-icons.mjs` aus der Bildmarke.

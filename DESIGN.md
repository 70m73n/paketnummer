# Design

Welt: **Versandetikett**. Landingpage und App sehen aus wie ein Paketaufkleber: weiße Felder mit kräftigen Linien, kleine Feldbezeichner, Ziffern so groß wie eine Leitzahl. Eigene Produktmarke: Paketnummer. Absender: TOM10 (siehe PRODUCT.md). Werte in `packages/brand/tokens.css`.

## TOM10-Feinschliff · nur die App

Die mobile App übernimmt Waldgrün `#002E22`, Creme `#FCF3E5` und Goldocker `#F8A512` aus dem TOM10-Designsystem. Der App-Kopf reicht auf dem Handy bis an den Rand. Primäraktionen sind deckend, Etiketten und Schaltflächen sanft gerundet. Nur die überlagernde Leiste der Liste darf dezent transparent sein, soweit Einstellungen und Browser es erlauben. Schrift, große Nummern, Stempel und weißer Hintergrund des Versandcodes bleiben erhalten. App, Landingpage, Browser- und App-Icons zeigen ein eigenes cremefarbenes Etikett mit drei angedeuteten QR-Ecken und goldener Falte auf Waldgrün.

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

- App: lesbare Systemschrift wie bei Knipsa, auch in Titeln und Nummernkarten. Keine separaten Schriftdateien in der App.
- Erklärung, Installation und Beispieltour stehen in „Hilfe und Datenschutz“. Die leere Arbeitsfläche zeigt nur den Status und „Bild auswählen“.
- Landingpage: Bricolage Grotesque und Atkinson Hyperlegible Next bleiben dort selbst gehostet.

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

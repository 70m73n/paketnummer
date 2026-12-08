# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Installierbare Web-App (PWA) mit Schwerpunkt Android/Chrome, weil nur dort das Teilen-Ziel (Web Share Target) zuverlässig funktioniert. Die Landingpage ist eine normale Website.

## Stack

Vom Nutzer gewählt (8.12.2026): npm-Workspaces-Monorepo. `apps/landing` als statische Astro-Seite, `apps/app` als Vite + Preact + TypeScript-PWA mit eigenem Service Worker. Hosting Vercel Hobby, zwei Projekte aus demselben Repository mit je eigenem Stammordner. Lizenz MIT.

## Users

Einzelpersonen, die regelmäßig mehrere Pakete auf einmal abgeben und die Versandcodes am Handy vorzeigen (Vinted, Kleinanzeigen, eBay, Retouren). Startfilter für die Testphase: Android, in den letzten vier Wochen mindestens zweimal drei oder mehr Pakete mit Handy-Code auf einer Tour. Zwei Momente: zu Hause beim Packen (Karton offen, Stift in der Hand) und am Paketshop-Schalter (Schlange, Personal wartet, eine Hand frei).

## Product Purpose

Paketnummer ordnet Versandcodes Kartons zu. Beim Packen teilt man das Codebild an die App und bekommt sofort eine kurze Nummer, die man auf genau diesen Karton schreibt. Am Schalter tippt man die Nummer an, zeigt den unveränderten Code und hakt das Paket nach der Übergabe selbst ab. Abgehakte Nummern sind getrennt, ein falscher Haken lässt sich korrigieren.

Erfolg der Testphase (14.12.2026 bis 7.2.2027): mindestens 10 Fremde nutzen die App bei zwei Abgaben und geben konkrete Rückmeldung.

## Positioning

Kürzer als vergleichbare Apps: Teilen statt Foto und Zuschneiden, eine Nummer statt Benennen, ein Tipp am Schalter. Kostenlos, Open Source, ohne Konto. Weil Versandcodes Adressen enthalten, ist prüfbar im Code nachvollziehbar, dass nichts hochgeladen wird.

## Operating Context

- Teilen aus der Vinted-, DHL-, Hermes- oder Kleinanzeigen-App oder aus der Screenshot-Vorschau; Galerie-Auswahl als Rückfall.
- Der Karton wird weiterhin von Hand beschriftet. Die App ersetzt das Benennen und Durchsuchen der Screenshots.
- Am Schalter muss der Code unverändert, groß und hell genug zum Scannen erscheinen.

## Capabilities and Constraints

- Alles bleibt auf dem Gerät (IndexedDB). Kein Konto, kein Upload, kein Server, keine Analyse.
- Doppelt geteilte Codes zeigen die bestehende Nummer statt einer neuen. Verworfene Nummern werden nicht neu vergeben.
- Der Haken ist eine eigene Bestätigung, keine Scan-Bestätigung des Versanddienstes. Die App darf das nie anders darstellen.
- Beispieltour mit fünf fiktiven Testcodes, deutlich als Beispiel gekennzeichnet.
- Leitplanken: keine Einnahmen (keine Spenden, Werbung, Pro-Version), keine Formulare mit personenbezogenen Daten, keine Ausgaben. Rückmeldung nur über GitHub Issues oder anonyme Umfrage.
- Offen: App-Name „Paketnummer“ ist Arbeitsname; endgültige Adressen (`*.vercel.app`) und GitHub-URL stehen noch nicht fest.

## Brand Commitments

Projekt der Dachmarke „Kleiner Handgriff“ (Kleine Werkzeuge für den Alltag).

- Bildmarke: zwei gegenüberliegende Winkel in Waldgrün rahmen ein ockerfarbenes Quadrat. Proportionen beibehalten, Freiraum lassen, ruhiger Hintergrund.
- Projektseiten: Projektname und Nutzen vorn, darunter „Ein Projekt von Kleiner Handgriff“ mit Bildmarke.
- Farben: Waldgrün `#23473D` (Überschriften, Links, Schaltflächen), Creme `#F7F1E5` (Grundfläche), Ocker `#C79B46` (Flächen, Markierungen, Akzente), Dunkles Grün `#262C28` (Fließtext, Bedienelemente). Kleine Texte dunkelgrün auf Creme oder Weiß.
- Schriften: Bricolage Grotesque 700–800 für Wortmarke und große Titel; Atkinson Hyperlegible Next 400–700 für Text und Bedienung.
- Ruhige Flächen, klare Kanten, großzügige Abstände. Bildmotiv: dieselbe Zahl auf Karton und Handy.
- Sprache: kurze Sätze, konkrete Verben, Buttons benennen die Handlung („Code anzeigen“).

## Evidence on Hand

- Logo als PNG aus Notion (transparent), als SVG nachgezeichnet unter `packages/brand`.
- Keine Nutzerzahlen, keine Zitate, keine Testimonials, keine Store-Bewertungen. Nichts davon erfinden.
- Belegter Prototyp: Teilen-Menü und Nummernanzeige auf einem Android-Gerät bestätigt; Scan am echten Schalter noch offen.

## Product Principles

1. Ein Handgriff pro Moment: Packen heißt teilen und Nummer schreiben, Abgeben heißt antippen, zeigen, abhaken.
2. Der Code gehört dem Gerät. Nichts verlässt das Handy, und das ist im Code prüfbar.
3. Ehrlich über Grenzen: Die App weiß nicht, welcher Karton zu welchem Code gehört, und bestätigt keinen Scan.
4. Am Schalter zählt nur Lesbarkeit: groß, hell, keine Ablenkung.

## Accessibility & Inclusion

WCAG 2.2 AA. Große Ziele für Einhandbedienung am Schalter, Nummern sehr groß, keine reine Farbcodierung für den Status, `prefers-reduced-motion` respektieren.

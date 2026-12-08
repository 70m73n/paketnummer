# Paketnummer

**QR-Code teilen, Nummer auf den Karton schreiben, im Paketshop antippen.**

Wer mehrere Pakete auf einmal abgibt, sucht im Paketshop oft den richtigen QR-Code in der Galerie. Paketnummer gibt jedem geteilten Versand-QR-Code sofort eine kurze Nummer. Die schreibst du auf genau diesen Karton. Bei der Abgabe tippst du die Nummer an, zeigst den Code und hakst das Paket selbst ab.

Kostenlos, Open Source (MIT), ohne Konto. Ein Projekt von [Kleiner Handgriff](#kleiner-handgriff).

## So geht’s

1. **Einmal installieren.** App in Chrome auf Android öffnen, „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ wählen.
2. **Beim Packen teilen.** Beim QR-Code (Vinted, DHL, Hermes, Kleinanzeigen oder Screenshot) auf „Teilen“ tippen und **Paketnummer** wählen. Die Nummer erscheint sofort. Schreib sie auf den Karton, den du gerade in der Hand hast.
3. **Im Paketshop antippen.** Nummer antippen, Code zeigen, nach der Übergabe „Abgegeben“ tippen.

Ohne Teilen-Menü geht es über „Bild auswählen“ aus der Galerie.

## Was mit deinen Daten passiert

Auf Versand-QR-Codes stehen Adressen. Deshalb bleibt alles auf deinem Handy:

- Bilder und Nummern liegen im Speicher deines Browsers (IndexedDB). Es gibt kein Konto und keinen Server, der sie empfängt.
- Das Teilen landet beim Service Worker auf dem Gerät ([`apps/app/src/sw-template.js`](apps/app/src/sw-template.js)), nicht im Netz.
- Doppelte Codes erkennt die App über eine Prüfsumme ([`apps/app/src/lib/codekey.ts`](apps/app/src/lib/codekey.ts)). Der Code-Inhalt wird nicht im Klartext gespeichert.
- Keine Analyse, keine Werbung, keine Schriften oder Skripte von fremden Servern.
- Der Hosting-Anbieter (Vercel) speichert beim Laden der Seite technische Zugriffsdaten.

Der Haken „Abgegeben“ ist deine eigene Notiz, keine Bestätigung des Versanddienstes.

## Rückmeldung

Lief etwas nicht rund? Bitte ein [Issue „Was hat gehakt?“](../../issues/new?template=was-hat-gehakt.md) anlegen. **Keine QR-Codes, Screenshots von Codes oder Adressen** einfügen, Issues sind öffentlich.

## Aufbau

```
apps/
  landing/   Astro, statische Projektseite mit Datenschutzseite
  app/       Vite + Preact, installierbare Web-App mit Teilen-Ziel
packages/
  brand/     Farben, Schriften und Bildmarke von Kleiner Handgriff
scripts/
  make-icons.mjs   erzeugt die App-Icons aus der Bildmarke
```

## Entwickeln

Voraussetzung: Node.js 22 oder neuer.

```sh
npm install
npm run dev:landing   # http://localhost:4321
npm run dev:app       # http://localhost:5174
npm test              # Logik der Tour (Nummern, Dubletten, Haken)
npm run check         # Typprüfung
npm run build         # beide Apps bauen
```

Das Teilen-Ziel und der Offline-Start funktionieren nur im gebauten Zustand über HTTPS (`npm run build -w @paketnummer/app` und `npm run preview -w @paketnummer/app`, auf dem Handy über die Vercel-Vorschau testen).

## Veröffentlichen (Vercel Hobby)

Zwei Vercel-Projekte aus diesem Repository:

| Projekt | Stammordner (Root Directory) | Umgebungsvariablen |
| --- | --- | --- |
| Landingpage | `apps/landing` | `PUBLIC_APP_URL`, `PUBLIC_REPO_URL`, `PUBLIC_SITE_URL` |
| App | `apps/app` | keine |

Installations- und Build-Befehle stehen in der jeweiligen `vercel.json`.

## Kleiner Handgriff

Kleine Werkzeuge für den Alltag. Jedes Werkzeug macht einen wiederkehrenden Handgriff leichter und fügt sich in den bestehenden Ablauf ein.

## Lizenz

[MIT](LICENSE)

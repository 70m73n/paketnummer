# Paketnummer

**QR-Code teilen, Nummer auf den Karton schreiben, im Paketshop antippen.**

Wer mehrere Pakete auf einmal abgibt, sucht im Paketshop oft den richtigen QR-Code in der Galerie. Paketnummer gibt jedem geteilten Versand-QR-Code sofort eine kurze Nummer. Die schreibst du auf genau diesen Karton. Bei der Abgabe tippst du die Nummer an, zeigst den Code und hakst das Paket selbst ab.

Kostenlos, Open Source (MIT), ohne Konto. Ein Projekt von [TOM10](#tom10).

## So geht’s

1. **Einmal installieren.** App in Chrome auf Android öffnen, „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ wählen.
2. **Beim Packen teilen.** Beim QR-Code (Vinted, DHL, Hermes, Kleinanzeigen oder Screenshot) auf „Teilen“ tippen und **Paketnummer** wählen. Die Nummer erscheint sofort. Schreib sie auf den Karton, den du gerade in der Hand hast.
3. **Im Paketshop antippen.** Nummer antippen, Code zeigen, nach der Übergabe „Abgegeben“ tippen.

Ohne Teilen-Menü geht es über „Bild auswählen“ aus der Galerie.

## Eine Tour weitergeben

Bei offenen Paketen **Tour teilen** wählen. Verschick die Datei über das Handy-Menü oder lade sie herunter und hänge sie an eine Nachricht. Auf dem zweiten Handy die Datei speichern, in einer leeren Paketnummer-Tour **Tour übernehmen** wählen und die Nummern prüfen. Beide Handys behalten ihren eigenen Stand.

Die Datei enthält die Bilder der offenen Versandcodes und deren Nummern, ohne Passwort. Nur an vertraute Personen senden. Die App lädt die Tour nicht hoch. Der selbst gewählte Nachrichtendienst kann die Datei verarbeiten und speichern. „Tour abschließen“ löscht keine verschickten Dateien.

### Geschützter Tourlink (nur Testvorschau)

In der dafür eingerichteten Vorschau kannst du bei **Tour teilen** einen geschützten Link erstellen und ihn zum Beispiel in WhatsApp weitergeben. Die andere Person öffnet den Link und bestätigt in einer leeren Tour die Übernahme. Kein Drive und kein Download. Pro Tourlink passen bis zu 2 MiB vorbereitete Tourdaten. Für größere Daten bleibt die Tourdatei verfügbar.

Die App verschlüsselt die Tour vor dem Upload mit AES-GCM und einem zufälligen Schlüssel pro Link. Der Schlüssel steht nur im Linkfragment (hinter `#`) und geht nicht an die API. Testspeicher: Upstash Redis mit TTL 24 Stunden pro Tour; keine Klartextcodes oder Linkschlüssel auf dem Server. Linkvorschauen lösen keine Übernahme aus. Wer den vollständigen Link bekommt, kann die Tour lesen; also nur vertraut weitergeben. Hosting und Messenger können technisch notwendige Verbindungsdaten verarbeiten. Für den Test ausschließlich fiktive Bilder verwenden.

Betrieb: Nur Vercel-Preview, mit `VITE_TOUR_LINK=1` und serverseitig `PAKETNUMMER_REDIS_URL` / `PAKETNUMMER_REDIS_TOKEN`, auf den Branch begrenzt. Keine Schlüssel in Git oder Frontend-Variablen. Maximal 25 neue Links in 24 Stunden in der Testumgebung. Die Vorschau ist nicht der Produktivbetrieb; dauerhafter Speicher und Freigabe müssen vor einem öffentlichen Pilot geklärt werden.

### Warum der Import in der App startet

Auf Android kann eine installierte Web-App eine Datei im Teilen-Menü entgegennehmen, aber Chrome transportiert sie als POST. Wenn der lokale Service Worker nicht bereit ist, kann Chrome die Datei an den Hosting-Anbieter schicken (siehe [Chromium-Implementierung](https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/android/webapk/webapk_post_share_target_navigator.h)). Deshalb ist die Tourdatei nicht als Android-Teilen-Ziel registriert. Der Import über die Dateiauswahl bleibt im Browser. Keine Klartext-Tourdateien in einem POST-basierten Share Target freigeben, bevor der Fehlerpfad abgesichert ist.

## Was mit deinen Daten passiert

Versand-QR-Codes können persönliche Angaben enthalten:

- Bilder und Nummern liegen im Speicher deines Browsers (IndexedDB). Es gibt kein Konto für die App.
- Beim Android-Teilen eines einzelnen Bildes verarbeitet es normalerweise der aktive [Service Worker](apps/app/src/sw-template.js) auf dem Gerät. Wenn er nicht aktiv ist, kann die Anfrage an den Hosting-Anbieter gehen. Nutze im Zweifel „Bild auswählen“.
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
  brand/     Farben, Schriften und Bildmarke von Paketnummer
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
| App | `apps/app` | Produktiv keine; Tourlink nur in der Testvorschau, siehe oben |

Installations- und Build-Befehle stehen in der jeweiligen `vercel.json`.

## TOM10

Kleine Werkzeuge für den Alltag. Jedes Werkzeug macht einen wiederkehrenden Handgriff leichter und fügt sich in den bestehenden Ablauf ein.

## Lizenz

[MIT](LICENSE)

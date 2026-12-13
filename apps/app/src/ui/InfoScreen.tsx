import type { Store } from '../lib/store';
import { Icon } from './parts';
import { isAndroid, useInstall } from './install';

const LINK_ENABLED = import.meta.env.VITE_TOUR_LINK === '1';
const LANDING = import.meta.env.VITE_LANDING_URL ?? 'https://paketnummer.vercel.app';
const REPO = import.meta.env.VITE_REPO_URL ?? 'https://github.com/70m73n/paketnummer';

interface Props {
  store: Store;
  onBack: () => void;
  onDemo: () => void;
}

export function InfoScreen({ store, onBack, onDemo }: Props) {
  const install = useInstall();
  const real = store.realTour;
  const hasReal = !!real && real.parcels.some((p) => p.status !== 'verworfen');
  return (
    <div class="screen info">
      <header class="topbar">
        <button type="button" class="iconbtn" onClick={onBack} aria-label="Zurück zur Liste">
          <Icon name="zurueck" />
        </button>
        <h1 class="topbar__title">So geht’s</h1>
        <span class="iconbtn-spacer" />
      </header>

      <main class="info__main">
        <section class="prose">
          <h2>Beim Packen</h2>
          <p>
            Mach einen Screenshot vom Versandcode und öffne ihn über „Bild auswählen“. Schreib die Nummer, die
            Paketnummer anzeigt, auf den passenden Karton.
          </p>
          <p>Mehrere Bilder auf einmal gehen auch. Dann zeigt die App jede Nummer einzeln mit ihrem Code.</p>

          <h2>Im Paketshop</h2>
          <p>
            Tippe die Nummer auf dem Karton an. Der Code erscheint groß. Dreh die Bildschirmhelligkeit hoch, falls der
            Scanner ihn nicht liest. Nach der Übergabe tippst du auf Abgegeben.
          </p>
          <p>Ein falscher Haken lässt sich zurücknehmen: unten bei Abgegeben auf die Nummer tippen.</p>

          <h2>Was die App nicht weiß</h2>
          <p>
            Welcher Karton zu welchem Code gehört, weißt nur du. Deshalb kommt die Nummer beim Packen auf genau diesen
            Karton. Der Haken ist deine Notiz und keine Bestätigung von DHL, Hermes oder anderen.
          </p>
        </section>

        {!install.installed && (
          <section class="prose install" aria-labelledby="h-install">
            <h2 id="h-install">App installieren</h2>
            {install.canPrompt ? (
              <button type="button" class="btn btn--secondary" onClick={() => install.prompt()}>
                App installieren
              </button>
            ) : (
              <p>{isAndroid()
                ? 'In Chrome das Menü mit den drei Punkten öffnen und „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.'
                : 'Du kannst Paketnummer auch ohne Installation im Browser nutzen.'}</p>
            )}
          </section>
        )}

        {isAndroid() && install.installed && (
          <section class="prose">
            <h2>Bild direkt teilen</h2>
            <p>Wenn Paketnummer im Android-Teilen-Menü erscheint, kannst du darüber ein Bild öffnen.
              Sonst nimm „Bild auswählen“.</p>
          </section>
        )}

        <section class="prose info__privacy" aria-labelledby="h-daten">
          <h2 id="h-daten">Was mit deinen Daten passiert</h2>
          <p>
            Die App speichert QR-Codes und Nummern in diesem Browser, ohne Konto und ohne Analyse.
            Wenn du eine Tourdatei teilst, gibst du die offenen Codes an den gewählten Dienst und Empfänger weiter.
            Beim Abschließen löscht die App nur ihre eigenen Bilder, nicht die verschickte Datei.
          </p>
          {LINK_ENABLED && <p>
            Beim Tourlink werden die Codes vor dem Upload in deinem Browser verschlüsselt. Der Link enthält den Schlüssel;
            wer ihn bekommt, kann die Tour öffnen. In dieser Testvorschau werden Touren höchstens 24 Stunden gespeichert.
          </p>}
          <p>
            <a href={`${LANDING}/datenschutz`} rel="noreferrer">
              Datenschutz ausführlich
            </a>{' '}
            ·{' '}
            <a href={REPO} rel="noreferrer">
              Quellcode ansehen
            </a>
          </p>
        </section>

        <section class="info__demo">
          <h2 class="section-title">Ausprobieren ohne echte Codes</h2>
          <p>Fünf erfundene Pakete. Deine echte Tour bleibt dabei unberührt.</p>
          <button type="button" class="btn btn--secondary" onClick={onDemo} disabled={store.kind === 'beispiel'}>
            Beispieltour starten
          </button>
          {hasReal && <p class="info__note">Deine echte Tour hat gerade {real!.parcels.filter((p) => p.status === 'offen').length} offene Pakete.</p>}
        </section>

        <footer class="byline">
          <span>Ein Projekt von <strong>TOM10</strong> · kostenlos und Open Source</span>
        </footer>
      </main>
    </div>
  );
}

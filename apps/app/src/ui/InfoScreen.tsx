import type { Store } from '../lib/store';
import { Icon, Mark } from './parts';

const LANDING = import.meta.env.VITE_LANDING_URL ?? 'https://paketnummer.vercel.app';
const REPO = import.meta.env.VITE_REPO_URL ?? 'https://github.com/70m73n/paketnummer';

interface Props {
  store: Store;
  onBack: () => void;
  onDemo: () => void;
}

export function InfoScreen({ store, onBack, onDemo }: Props) {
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
            Öffne den QR-Code in der Vinted-, DHL-, Hermes- oder Kleinanzeigen-App oder mach einen Screenshot davon. Tippe
            auf Teilen und wähle Paketnummer. Die Nummer erscheint sofort. Schreib sie auf den Karton, den du gerade in der
            Hand hast.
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

        <section class="prose info__privacy" aria-labelledby="h-daten">
          <h2 id="h-daten">Was mit deinen Daten passiert</h2>
          <p>
            QR-Codes und Nummern bleiben im Speicher dieses Browsers. Es gibt kein Konto, keinen Upload und keine
            Analyse. Wenn du eine Tour abschließt, werden die Bilder gelöscht.
          </p>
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
          <Mark size={22} />
          <span>Ein Projekt von Kleiner Handgriff · kostenlos und Open Source</span>
        </footer>
      </main>
    </div>
  );
}

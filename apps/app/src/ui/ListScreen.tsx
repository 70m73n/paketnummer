import { useRef, useState } from 'preact/hooks';
import type { Store } from '../lib/store';
import { deliveredParcels, openParcels } from '../lib/tour';
import { Barcode, Icon, Mark, Stamp } from './parts';
import { isAndroid, useInstall } from './install';

interface Props {
  store: Store;
  busy: boolean;
  notice: string | null;
  onDismissNotice: () => void;
  onTake: (blobs: Blob[]) => void;
  onShow: (id: string) => void;
  onInfo: () => void;
}

export function ListScreen({ store, busy, notice, onDismissNotice, onTake, onShow, onInfo }: Props) {
  const tour = store.tour!;
  const open = openParcels(tour);
  const done = deliveredParcels(tour);
  const empty = open.length === 0 && done.length === 0;
  const allDone = open.length === 0 && done.length > 0;
  const fileRef = useRef<HTMLInputElement>(null);
  const [undoId, setUndoId] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const demo = store.kind === 'beispiel';

  const pick = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []).filter((f) => f.type.startsWith('image/'));
    input.value = '';
    onTake(files);
  };

  return (
    <div class="screen list">
      <header class="topbar">
        <div class="wordmark">
          <Mark size={26} />
          <span>Paketnummer</span>
        </div>
        <button class="iconbtn" type="button" onClick={onInfo} aria-label="So geht’s und Datenschutz">
          <Icon name="info" />
        </button>
      </header>

      {demo && (
        <div class="demobar" role="status">
          <span>
            <strong>Beispieltour.</strong> Erfundene Codes, nicht scannbar.
          </span>
          <button type="button" class="linkbtn" onClick={() => store.leaveDemo()}>
            Beenden
          </button>
        </div>
      )}

      {notice && (
        <div class="notice" role="alert">
          <p>{notice}</p>
          <button type="button" class="iconbtn iconbtn--small" onClick={onDismissNotice} aria-label="Hinweis schließen">
            <Icon name="schliessen" size={18} />
          </button>
        </div>
      )}

      <main class="list__main">
        {empty ? (
          <Empty onDemo={() => store.startDemo()} />
        ) : (
          <>
            <div class="tally" aria-live="polite">
              <span>
                <b class="tally__n">{open.length}</b> offen
              </span>
              <span>
                <b class="tally__n">{done.length}</b> abgegeben
              </span>
            </div>

            {open.length > 0 && (
              <section aria-labelledby="h-offen">
                <h2 id="h-offen" class="section-title">
                  Im Paketshop antippen
                </h2>
                <ul class="grid" role="list">
                  {open.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        class="tile"
                        onClick={() => onShow(p.id)}
                        aria-label={`Nummer ${p.number}: Code zeigen`}
                      >
                        <span class="kh-feldname tile__name">Nr.</span>
                        <span class="kh-ziffer tile__num">{p.number}</span>
                        <span class="tile__action">Code zeigen</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {allDone && (
              <section class="finish" aria-labelledby="h-fertig">
                <h2 id="h-fertig" class="finish__title">
                  Alles abgegeben.
                </h2>
                <p>Schließ die Tour ab. Die QR-Codes werden dann gelöscht und die Nummern beginnen wieder bei 1.</p>
                {confirmFinish ? (
                  <div class="row">
                    <button type="button" class="btn btn--primary" onClick={() => store.finishTour()}>
                      Bilder löschen und abschließen
                    </button>
                    <button type="button" class="btn btn--ghost" onClick={() => setConfirmFinish(false)}>
                      Abbrechen
                    </button>
                  </div>
                ) : (
                  <button type="button" class="btn btn--primary" onClick={() => setConfirmFinish(true)}>
                    Tour abschließen
                  </button>
                )}
              </section>
            )}

            {done.length > 0 && (
              <section aria-labelledby="h-ab">
                <h2 id="h-ab" class="section-title section-title--quiet">
                  Abgegeben
                </h2>
                <ul class="grid grid--done" role="list">
                  {done.map((p) => (
                    <li key={p.id}>
                      {undoId === p.id ? (
                        <div class="tile tile--undo">
                          <span class="kh-feldname tile__name">Nr. {p.number}</span>
                          <p class="tile__ask">Doch nicht abgegeben?</p>
                          <div class="tile__undo-row">
                            <button
                              type="button"
                              class="btn btn--small btn--primary"
                              onClick={() => {
                                store.undo(p.id);
                                setUndoId(null);
                              }}
                            >
                              <Icon name="rueckgaengig" size={18} />
                              Zurücknehmen
                            </button>
                            <button type="button" class="btn btn--small btn--ghost" onClick={() => setUndoId(null)}>
                              Lassen
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          class="tile tile--done"
                          onClick={() => setUndoId(p.id)}
                          aria-label={`Nummer ${p.number}: abgegeben. Antippen, um den Haken zurückzunehmen.`}
                        >
                          <span class="kh-feldname tile__name">Nr.</span>
                          <span class="kh-ziffer tile__num">{p.number}</span>
                          <Stamp small />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>

      <footer class="dock">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          class="visually-hidden"
          id="bild"
          onChange={pick}
          tabIndex={-1}
        />
        <button type="button" class="btn btn--primary btn--wide" disabled={busy} onClick={() => fileRef.current?.click()}>
          <Icon name="bild" />
          {busy ? 'Wird übernommen …' : 'Bild auswählen'}
        </button>
        <p class="dock__hint">
          Schneller: beim QR-Code auf <Icon name="teilen" size={15} /> Teilen tippen und Paketnummer wählen.
        </p>
      </footer>
    </div>
  );
}

function Empty({ onDemo }: { onDemo: () => void }) {
  const install = useInstall();
  return (
    <div class="empty">
      <div class="label">
        <div class="label__head">
          <span class="kh-feldname">Inhalt</span>
          <span class="kh-feldname">3 Handgriffe</span>
        </div>
        <ol class="steps">
          <li>
            <span class="kh-ziffer steps__n">1</span>
            <div>
              <h2>Beim Packen teilen</h2>
              <p>Beim QR-Code in Vinted, DHL & Co. auf Teilen tippen und Paketnummer wählen.</p>
            </div>
          </li>
          <li>
            <span class="kh-ziffer steps__n">2</span>
            <div>
              <h2>Nummer auf den Karton</h2>
              <p>Die Nummer erscheint sofort. Schreib sie auf den Karton in deiner Hand.</p>
            </div>
          </li>
          <li>
            <span class="kh-ziffer steps__n">3</span>
            <div>
              <h2>Im Paketshop antippen</h2>
              <p>Nummer antippen, Code zeigen, nach der Übergabe abhaken.</p>
            </div>
          </li>
        </ol>
        <div class="label__foot">
          <Barcode height={22} />
          <span class="kh-feldname">Bleibt auf deinem Handy</span>
        </div>
      </div>

      {!install.installed && (
        <div class="install">
          <p>
            <strong>Erst installieren.</strong> Dann steht Paketnummer im Teilen-Menü.
          </p>
          {install.canPrompt ? (
            <button type="button" class="btn btn--secondary" onClick={() => install.prompt()}>
              App installieren
            </button>
          ) : (
            <p class="install__how">
              {isAndroid()
                ? 'In Chrome oben rechts das Menü mit den drei Punkten öffnen, dann „App installieren“ oder „Zum Startbildschirm hinzufügen“.'
                : 'Das Teilen-Menü funktioniert in Chrome auf Android. Hier geht es über „Bild auswählen“.'}
            </p>
          )}
        </div>
      )}

      <button type="button" class="btn btn--ghost" onClick={onDemo}>
        Beispieltour mit fünf Paketen ausprobieren
      </button>
    </div>
  );
}

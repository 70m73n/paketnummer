import { useRef, useState } from 'preact/hooks';
import type { Store } from '../lib/store';
import { TRANSFER_ACCEPT } from '../lib/transfer';
import { deliveredParcels, openParcels } from '../lib/tour';
import { Icon, Mark, Stamp } from './parts';

interface Props {
  store: Store;
  busy: boolean;
  notice: string | null;
  onDismissNotice: () => void;
  onTake: (blobs: Blob[]) => void;
  onShow: (id: string) => void;
  onInfo: () => void;
  onTransfer: (mode: 'senden' | 'empfangen', file?: File) => void;
}

export function ListScreen({ store, busy, notice, onDismissNotice, onTake, onShow, onInfo, onTransfer }: Props) {
  const tour = store.tour!;
  const open = openParcels(tour);
  const done = deliveredParcels(tour);
  const empty = open.length === 0 && done.length === 0;
  const allDone = open.length === 0 && done.length > 0;
  const fileRef = useRef<HTMLInputElement>(null);
  const tourFileRef = useRef<HTMLInputElement>(null);
  const [undoId, setUndoId] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const demo = store.kind === 'beispiel';

  const pick = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []).filter((f) => f.type.startsWith('image/'));
    input.value = '';
    onTake(files);
  };

  const pickTour = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) onTransfer('empfangen', file);
  };

  const selectImage = (
    <button type="button" class="btn btn--primary btn--wide" disabled={busy} onClick={() => fileRef.current?.click()}>
      <Icon name="bild" />
      {busy ? 'Wird übernommen …' : 'Bild auswählen'}
    </button>
  );

  return (
    <div class="screen list">
      <header class="topbar">
        <h1 class="wordmark">
          <Mark size={26} />
          <span>Paketnummer</span>
        </h1>
        <button class="iconbtn" type="button" onClick={onInfo} aria-label="Hilfe und Datenschutz">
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

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        id="bild"
        onChange={pick}
      />
      <main class="list__main">
        {empty ? (
          <section class="empty" aria-labelledby="h-empty">
            <h2 id="h-empty">Noch keine Pakete</h2>
            <p>Wähl ein Bild mit einem Versandcode aus.</p>
            {selectImage}
            {!demo && (
              <>
                <input ref={tourFileRef} type="file" id="tourdatei" accept={TRANSFER_ACCEPT} hidden onChange={pickTour} />
                <button type="button" class="linkbtn tour-action" disabled={busy} onClick={() => tourFileRef.current?.click()}>
                  Tour übernehmen
                </button>
              </>
            )}
          </section>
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
                  Offene Pakete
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
                {!demo && <button type="button" class="btn btn--ghost tour-action" disabled={busy} onClick={() => onTransfer('senden')}>
                  Tour teilen
                </button>}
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

      {!empty && <footer class="dock">{selectImage}</footer>}
    </div>
  );
}

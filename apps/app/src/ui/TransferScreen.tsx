import { useEffect, useRef, useState } from 'preact/hooks';
import type { Store } from '../lib/store';
import { openParcels } from '../lib/tour';
import { canReceiveTour, readTransfer, TRANSFER_ACCEPT, type TransferItem } from '../lib/transfer';
import { Icon } from './parts';
import { createTourLink, openTourLink, type TourLink } from '../lib/link-crypto';

const LINK_ENABLED = import.meta.env.VITE_TOUR_LINK === '1';

type Props = { mode: 'senden' | 'empfangen'; store: Store; initialFile?: File; initialLink?: TourLink; onBack: () => void };
const message = (e: unknown, fallback: string) => e instanceof Error ? e.message : fallback;

export function TransferScreen({ mode, store, initialFile, initialLink, onBack }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [items, setItems] = useState<TransferItem[]>([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(!!(initialFile || initialLink));
  const [shareUnavailable, setShareUnavailable] = useState(false);
  const [link, setLink] = useState('');
  const [showLink, setShowLink] = useState(false);
  const pending = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  const sending = mode === 'senden';
  const openCount = store.realTour ? openParcels(store.realTour).length : 0;
  const canShare = (value: File) => {
    try { return !!navigator.share && !!navigator.canShare?.({ files: [value] }); }
    catch { return false; }
  };

  useEffect(() => {
    if (!sending) return;
    let active = true;
    setBusy(true);
    store.exportTour().then(
      (value) => { if (active) { setFile(value); setBusy(false); } },
      (e) => { if (active) { setError(message(e, 'Die Datei konnte nicht erstellt werden.')); setBusy(false); } },
    );
    return () => { active = false; };
  }, [sending]);

  const prepareLink = async () => {
    if (!file || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      setLink(await createTourLink(file));
    } catch (e) {
      setError(message(e, 'Der Tourlink konnte nicht erstellt werden.'));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Link kopiert. Du kannst ihn jetzt in WhatsApp einfügen.');
    } catch {
      setShowLink(true);
    }
  };

  const shareLink = async () => {
    if (!link || pending.current) return;
    if (typeof navigator.share !== 'function') { await copyLink(); return; }
    pending.current = true;
    setBusy(true);
    try {
      await navigator.share({ title: 'Paketnummer-Tour', url: link });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setShowLink(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const share = async () => {
    if (!file || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        setShareUnavailable(true);
        setError('Das Teilen-Menü konnte die Datei nicht öffnen. Lade sie herunter und verschick sie als Anhang.');
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const download = () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setStatus('Die Datei liegt nach dem Download unter „Downloads“.');
  };

  const loadFile = async (selected: File) => {
    if (pending.current) return;
    pending.current = true;
    setError('');
    setItems([]);
    setBusy(true);
    try {
      setItems(await readTransfer(selected));
    } catch (e) {
      setError(message(e, 'Die Datei konnte nicht geöffnet werden.'));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initialFile && !sending) void loadFile(initialFile);
  }, [initialFile, sending]);

  useEffect(() => {
    if (!initialLink || sending) return;
    let active = true;
    setItems([]);
    setError('');
    setBusy(true);
    if (!canReceiveTour(store.realTour)) {
      setError('Auf diesem Gerät gibt es schon eine Tour. Schließ sie zuerst ab und öffne dann den ursprünglichen Link erneut.');
      setBusy(false);
      return;
    }
    openTourLink(initialLink).then(readTransfer).then(
      (chosen) => { if (active) { setItems(chosen); setBusy(false); } },
      (e) => { if (active) { setError(message(e, 'Der Tourlink konnte nicht geöffnet werden.')); setBusy(false); } },
    );
    return () => { active = false; };
  }, [initialLink, sending]);

  const pick = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void loadFile(file);
  };

  const receive = async () => {
    if (pending.current || !items.length) return;
    pending.current = true;
    setError('');
    setBusy(true);
    try {
      await store.importTour(items);
      onBack();
    } catch (e) {
      setError(message(e, 'Die Tour wurde nicht übernommen.'));
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <div class="screen info">
      <header class="topbar">
        <button type="button" class="iconbtn" onClick={onBack} aria-label="Zurück zur Liste" disabled={!sending && busy}>
          <Icon name="zurueck" />
        </button>
        <h1 class="topbar__title">{sending ? 'Tour teilen' : 'Tour übernehmen'}</h1>
        <span class="iconbtn-spacer" />
      </header>
      <main class="info__main">
        {error && <div class="notice" role="alert"><p>{error}</p></div>}
        {sending ? (
          <section class="prose transfer">
            <h2>{openCount === 1 ? '1 offenes Paket' : `${openCount} offene Pakete`}</h2>
            <p>Die Nummern bleiben gleich. Deine Tour bleibt auf deinem Handy. Abhaken wird nicht synchronisiert.</p>
            <p><strong>Die Datei enthält deine Versandcodes.</strong> Teile sie nur mit der Person, die deine Pakete abgibt.</p>
            {busy && !file && <p role="status">Die Tourdatei wird vorbereitet …</p>}
            {file && LINK_ENABLED && (
              <div class="transfer-link">
                <p>Der Link gilt 24 Stunden. Wer ihn hat, kann die Tour öffnen. Nur mit der Person teilen, die deine Pakete abgibt.</p>
                {!link ? (
                  <button type="button" class="btn btn--primary btn--wide" disabled={busy} onClick={prepareLink}>
                    {busy ? 'Wird vorbereitet …' : 'Geschützten Link erstellen'}
                  </button>
                ) : (
                  <>
                    <button type="button" class="btn btn--primary btn--wide" disabled={busy} onClick={shareLink}>
                      {typeof navigator.share === 'function' ? 'Link teilen' : 'Link kopieren'}
                    </button>
                    {typeof navigator.share === 'function' && <button type="button" class="btn btn--ghost btn--wide" disabled={busy} onClick={copyLink}>Link kopieren</button>}
                    {showLink && <input class="transfer-link__value" type="text" readOnly value={link} aria-label="Tourlink zum Kopieren" onFocus={(e) => e.currentTarget.select()} />}
                  </>
                )}
              </div>
            )}
            {file && (!shareUnavailable && canShare(file) ? (
              <>
                <button type="button" class={`btn btn--${LINK_ENABLED ? "ghost" : "primary"} btn--wide`} disabled={busy} onClick={share}>Datei teilen</button>
                <button type="button" class="btn btn--ghost btn--wide" disabled={busy} onClick={download}>Datei herunterladen</button>
              </>
            ) : (
              <>
                <button type="button" class={`btn btn--${LINK_ENABLED ? "ghost" : "primary"} btn--wide`} disabled={busy} onClick={download}>Datei herunterladen</button>
                <p>Verschick die heruntergeladene Datei als Anhang.</p>
              </>
            ))}
            {status && <p role="status">{status}</p>}
          </section>
        ) : (
          <section class="prose transfer">
            <input ref={picker} type="file" accept={TRANSFER_ACCEPT} hidden onChange={pick} />
            {items.length ? (
              <>
                <h2>{items.length === 1 ? '1 Paket übernehmen?' : `${items.length} Pakete übernehmen?`}</h2>
                <p>Paketnummern: {items.map((item) => item.number).join(', ')}</p>
                <p>Die Codes bleiben nach der Übernahme auf diesem Gerät. Abhaken wird nicht synchronisiert.</p>
                <button type="button" class="btn btn--primary btn--wide" disabled={busy} onClick={receive}>
                  {busy ? 'Wird übernommen …' : 'Pakete übernehmen'}
                </button>
                <button type="button" class="btn btn--ghost btn--wide" disabled={busy} onClick={() => picker.current?.click()}>
                  Andere Datei auswählen
                </button>
              </>
            ) : (
              <>
                <h2>{initialLink ? 'Geteilte Tour' : 'Tourdatei öffnen'}</h2>
                {initialLink && busy ? (
                  <p role="status">Die Tour wird geöffnet …</p>
                ) : (
                  <>
                    <p>Speichere die erhaltene Datei auf deinem Handy. Wähle sie dann hier aus.</p>
                    <button type="button" class="btn btn--primary btn--wide" disabled={busy} onClick={() => picker.current?.click()}>
                      {busy ? 'Datei wird gelesen …' : 'Tourdatei auswählen'}
                    </button>
                  </>
                )}
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

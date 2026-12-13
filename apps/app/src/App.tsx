import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { drainInbox, requestPersistence } from './lib/db';
import { useStore, type Taken } from './lib/store';
import { ListScreen } from './ui/ListScreen';
import { NewScreen } from './ui/NewScreen';
import { ShowScreen } from './ui/ShowScreen';
import { InfoScreen } from './ui/InfoScreen';
import { TransferScreen } from './ui/TransferScreen';
import { parseTourFragment, type TourLink } from './lib/link-crypto';

export type View =
  | { name: 'liste' }
  | { name: 'neu'; items: Taken[]; index: number }
  | { name: 'zeigen'; id: string }
  | { name: 'info' }
  | { name: 'transfer'; mode: 'senden' | 'empfangen'; file?: File; link?: TourLink };

const SHARE_MESSAGES: Record<string, string> = {
  leer: 'Beim Teilen kam kein Bild an. Versuch es noch einmal oder wähl das Bild aus der Galerie.',
  'kein-bild': 'Paketnummer kann nur Bilder übernehmen. Mach von einem PDF-Code einen Screenshot und teile den.',
  fehler: 'Das geteilte Bild ließ sich nicht übernehmen. Wähl es aus der Galerie.',
};

export function App() {
  const store = useStore();
  const [view, setView] = useState<View>({ name: 'liste' });
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const intakeDone = useRef(false);

  const take = useCallback(
    async (blobs: Blob[]) => {
      if (!blobs.length) return;
      setBusy(true);
      try {
        const items = await store.takeImages(blobs, store.kind);
        if (items.length) setView({ name: 'neu', items, index: 0 });
        requestPersistence();
      } finally {
        setBusy(false);
      }
    },
    [store],
  );

  // Auch eine bereits offene App muss einen neuen Link in demselben Tab erkennen.
  useEffect(() => {
    if (!store.ready) return;
    const receiveLink = () => {
      if (!location.hash.startsWith('#tour=')) return;
      const link = parseTourFragment(location.hash);
      // Das Fragment wird nie an den Server geschickt und bleibt nach dem Lesen nicht in der Adresszeile.
      history.replaceState(null, '', '/');
      if (!link) setNotice('Der Tourlink ist unvollständig. Lass dir den vollständigen Link erneut schicken.');
      else {
        if (store.kind === 'beispiel') void store.leaveDemo();
        setView({ name: 'transfer', mode: 'empfangen', link });
      }
    };
    receiveLink();
    window.addEventListener('hashchange', receiveLink);
    return () => window.removeEventListener('hashchange', receiveLink);
  }, [store.ready, store.kind]);

  // Geteilte Bilder aus dem Service Worker übernehmen.
  useEffect(() => {
    if (!store.ready || intakeDone.current) return;
    intakeDone.current = true;
    const params = new URLSearchParams(location.search);
    const shared = params.get('teilen');
    if (!shared) return;
    history.replaceState(null, '', '/');
    if (shared !== 'ok') {
      setNotice(SHARE_MESSAGES[shared] ?? SHARE_MESSAGES.fehler);
      return;
    }
    drainInbox()
      .then((items) => {
        if (!items.length) setNotice(SHARE_MESSAGES.leer);
        else if (store.kind === 'beispiel') {
          // Echte Codes nie in die Beispieltour mischen.
          return store.leaveDemo().then(() => take(items.map((i) => i.blob)));
        } else return take(items.map((i) => i.blob));
      })
      .catch(() => setNotice(SHARE_MESSAGES.fehler));
  }, [store.ready]);

  // Zurück-Taste des Handys führt zur Liste statt aus der App.
  useEffect(() => {
    if (view.name === 'liste') return;
    history.pushState({ v: view.name }, '');
    const onPop = () => setView({ name: 'liste' });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [view.name]);

  // Jede Ansicht beginnt oben.
  useEffect(() => window.scrollTo(0, 0), [view.name, store.kind]);

  const goList = () => {
    if (history.state?.v) history.back();
    else setView({ name: 'liste' });
  };

  if (!store.ready || !store.tour) {
    return <div class="boot" aria-busy="true" />;
  }

  switch (view.name) {
    case 'neu':
      return (
        <NewScreen
          store={store}
          items={view.items}
          index={view.index}
          onNext={() => setView({ ...view, index: view.index + 1 })}
          onDone={goList}
        />
      );
    case 'zeigen':
      return <ShowScreen store={store} id={view.id} onBack={goList} />;
    case 'transfer':
      return <TransferScreen store={store} mode={view.mode} initialFile={view.file} initialLink={view.link} onBack={goList} />;
    case 'info':
      return <InfoScreen store={store} onBack={goList} onDemo={async () => { await store.startDemo(); goList(); }} />;
    default:
      return (
        <ListScreen
          store={store}
          busy={busy}
          notice={notice ?? store.error}
          onDismissNotice={() => {
            setNotice(null);
            store.dismissError();
          }}
          onTake={take}
          onShow={(id) => setView({ name: 'zeigen', id })}
          onInfo={() => setView({ name: 'info' })}
          onTransfer={(mode, file) => setView({ name: 'transfer', mode, file })}
        />
      );
  }
}

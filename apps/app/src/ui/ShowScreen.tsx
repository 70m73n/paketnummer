import { useEffect, useState } from 'preact/hooks';
import { useImageUrl, type Store } from '../lib/store';
import { Icon, Stamp } from './parts';

interface Props {
  store: Store;
  id: string;
  onBack: () => void;
}

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

/** Hält den Bildschirm an, solange der Code gezeigt wird. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinelLike | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> } };
    const get = () => nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => undefined);
    get();
    const onVis = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      lock?.release().catch(() => undefined);
    };
  }, []);
}

/** Am Schalter: Code groß und hell, darunter „Abgegeben“. */
export function ShowScreen({ store, id, onBack }: Props) {
  const parcel = store.tour?.parcels.find((p) => p.id === id);
  const url = useImageUrl(id);
  const [stamped, setStamped] = useState(false);
  useWakeLock();

  if (!parcel) {
    return (
      <div class="screen show">
        <p class="show__missing">Dieses Paket gibt es nicht mehr.</p>
        <button type="button" class="btn btn--primary" onClick={onBack}>
          Zur Liste
        </button>
      </div>
    );
  }

  const deliver = () => {
    setStamped(true);
    store.deliver(id);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(onBack, reduce ? 250 : 650);
  };

  return (
    <div class="screen show">
      <header class="show__bar">
        <button type="button" class="iconbtn" onClick={onBack} aria-label="Zurück zur Liste, ohne abzuhaken">
          <Icon name="zurueck" />
        </button>
        <div class="show__nr">
          <span class="kh-feldname">Nr.</span>
          <span class="kh-ziffer show__num">{parcel.number}</span>
        </div>
      </header>

      <main class="show__code">
        {url ? (
          <img src={url} alt={`Versandcode für Nummer ${parcel.number}`} />
        ) : (
          <span class="show__loading">Code wird geladen …</span>
        )}
        {stamped && <Stamp />}
      </main>

      <footer class="dock dock--stack show__dock">
        <button type="button" class="btn btn--primary btn--wide btn--tall" onClick={deliver} disabled={stamped}>
          <Icon name="haken" />
          Abgegeben
        </button>
        <p class="dock__hint">Erst tippen, wenn das Paket übergeben ist. Der Haken ist deine Notiz, keine Bestätigung des Versanddienstes.</p>
      </footer>
    </div>
  );
}

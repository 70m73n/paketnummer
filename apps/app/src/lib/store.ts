// Verbindet die Tour-Logik mit dem lokalen Speicher.
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import * as db from './db';
import { codeKey } from './codekey';
import { demoCodes } from './demo';
import {
  activeParcels,
  addCode,
  discard,
  emptyTour,
  markDelivered,
  undoDelivered,
  type AddResult,
  type Tour,
} from './tour';

export type Kind = Tour['kind'];

/** Ergebnis einer Übernahme, für die Anzeige „Schreib die 4 auf den Karton“. */
export interface Taken {
  kind: AddResult['kind'];
  parcelId: string;
  number: number;
  status: string;
  keyFromCode: boolean;
}

const newId = () =>
  typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const KIND_KEY = 'paketnummer:ansicht';
const readKind = (): Kind => {
  try {
    return localStorage.getItem(KIND_KEY) === 'beispiel' ? 'beispiel' : 'echt';
  } catch {
    return 'echt';
  }
};

export function useStore() {
  const [kind, setKindState] = useState<Kind>(readKind);
  const setKind = (k: Kind) => {
    setKindState(k);
    try {
      localStorage.setItem(KIND_KEY, k);
    } catch {
      /* ohne localStorage startet die App in der echten Tour */
    }
  };
  const [tours, setTours] = useState<Record<Kind, Tour> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toursRef = useRef(tours);
  toursRef.current = tours;

  useEffect(() => {
    Promise.all([db.loadTour('echt'), db.loadTour('beispiel')])
      .then(([echt, beispiel]) => setTours({ echt: echt ?? emptyTour('echt'), beispiel: beispiel ?? emptyTour('beispiel') }))
      .catch(() => {
        setError('Der Speicher deines Browsers ist nicht erreichbar. Im privaten Modus funktioniert die App nicht.');
        setTours({ echt: emptyTour('echt'), beispiel: emptyTour('beispiel') });
      });
  }, []);

  const commit = useCallback(async (tour: Tour) => {
    setTours((prev) => (prev ? { ...prev, [tour.kind]: tour } : prev));
    try {
      await db.saveTour(tour);
      setError(null);
    } catch {
      setError('Speichern hat nicht geklappt. Lass die App offen, bis du abgegeben hast.');
    }
  }, []);

  /** Bilder übernehmen, nacheinander, damit jede Nummer zu genau einem Bild gehört. */
  const takeImages = useCallback(
    async (blobs: Blob[], target: Kind = 'echt'): Promise<Taken[]> => {
      const current = toursRef.current;
      if (!current) return [];
      let tour = current[target];
      const results: Taken[] = [];
      for (const blob of blobs) {
        const { key, keyFromCode } = await codeKey(blob);
        const id = newId();
        const res = addCode(tour, { id, key, keyFromCode });
        if (res.kind === 'neu') {
          try {
            await db.saveImage({ id, blob });
          } catch {
            setError('Das Bild konnte nicht gespeichert werden. Ist der Speicher voll?');
            continue;
          }
          tour = res.tour;
        }
        results.push({
          kind: res.kind,
          parcelId: res.parcel.id,
          number: res.parcel.number,
          status: res.parcel.status,
          keyFromCode: res.parcel.keyFromCode,
        });
      }
      await commit(tour);
      return results;
    },
    [commit],
  );

  const act = useCallback(
    (fn: (t: Tour, id: string) => Tour) => (id: string) => {
      const t = toursRef.current?.[kind];
      if (t) return commit(fn(t, id));
    },
    [commit, kind],
  );

  /** Tour abschließen: Bilder löschen, Nummern beginnen wieder bei 1. */
  const finishTour = useCallback(
    async (which: Kind = kind) => {
      const t = toursRef.current?.[which];
      if (!t) return;
      await db.deleteImages(t.parcels.map((p) => p.id)).catch(() => undefined);
      await commit(emptyTour(which));
    },
    [commit, kind],
  );

  const startDemo = useCallback(async () => {
    await finishTour('beispiel');
    setKind('beispiel');
    await takeImages(
      demoCodes().map((d) => d.blob),
      'beispiel',
    );
  }, [finishTour, takeImages]);

  const leaveDemo = useCallback(async () => {
    await finishTour('beispiel');
    setKind('echt');
  }, [finishTour]);

  return {
    ready: tours !== null,
    tour: tours?.[kind] ?? null,
    realTour: tours?.echt ?? null,
    kind,
    error,
    dismissError: () => setError(null),
    takeImages,
    deliver: act((t, id) => markDelivered(t, id)),
    undo: act((t, id) => undoDelivered(t, id)),
    discard: act((t, id) => discard(t, id)),
    finishTour,
    startDemo,
    leaveDemo,
    hasActive: (t: Tour | null) => !!t && activeParcels(t).length > 0,
  };
}

export type Store = ReturnType<typeof useStore>;

/** Lädt ein gespeichertes Bild als Objekt-URL und gibt sie beim Verlassen frei. */
export function useImageUrl(id: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    let made: string | null = null;
    db.loadImage(id).then((img) => {
      if (!alive || !img) return;
      made = URL.createObjectURL(img.blob);
      setUrl(made);
    });
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
      setUrl(null);
    };
  }, [id]);
  return url;
}

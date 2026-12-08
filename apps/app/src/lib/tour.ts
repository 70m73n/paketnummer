// Reine Logik einer Tour: Nummern vergeben, Dubletten erkennen, abhaken.
// Kein Speicher, kein DOM. Wird in tour.test.ts geprüft.

export type ParcelStatus = 'offen' | 'abgegeben' | 'verworfen';

export interface Parcel {
  id: string;
  /** Die kurze Nummer, die auf den Karton kommt. */
  number: number;
  /** Erkennungsmerkmal des Codes: Inhalt des QR-/Strichcodes oder Prüfsumme der Datei. */
  key: string;
  /** true, wenn der Inhalt des Codes gelesen werden konnte. */
  keyFromCode: boolean;
  status: ParcelStatus;
  createdAt: number;
  deliveredAt?: number;
}

export interface Tour {
  kind: 'echt' | 'beispiel';
  /** Nächste freie Nummer. Verworfene Nummern werden nicht neu vergeben. */
  nextNumber: number;
  parcels: Parcel[];
  startedAt: number;
}

export type AddResult =
  | { kind: 'neu'; tour: Tour; parcel: Parcel }
  | { kind: 'doppelt'; tour: Tour; parcel: Parcel };

export function emptyTour(kind: Tour['kind'], now = Date.now()): Tour {
  return { kind, nextNumber: 1, parcels: [], startedAt: now };
}

/** Code übernehmen. Ist derselbe Code schon in der Tour, bleibt die bestehende Nummer. */
export function addCode(
  tour: Tour,
  input: { id: string; key: string; keyFromCode: boolean },
  now = Date.now(),
): AddResult {
  const existing = tour.parcels.find((p) => p.key === input.key && p.status !== 'verworfen');
  if (existing) return { kind: 'doppelt', tour, parcel: existing };

  const parcel: Parcel = {
    id: input.id,
    number: tour.nextNumber,
    key: input.key,
    keyFromCode: input.keyFromCode,
    status: 'offen',
    createdAt: now,
  };
  return {
    kind: 'neu',
    parcel,
    tour: { ...tour, nextNumber: tour.nextNumber + 1, parcels: [...tour.parcels, parcel] },
  };
}

function update(tour: Tour, id: string, patch: (p: Parcel) => Parcel): Tour {
  return { ...tour, parcels: tour.parcels.map((p) => (p.id === id ? patch(p) : p)) };
}

/** Nach der Übergabe am Schalter selbst abhaken. Keine Bestätigung des Versanddienstes. */
export function markDelivered(tour: Tour, id: string, now = Date.now()): Tour {
  return update(tour, id, (p) => (p.status === 'offen' ? { ...p, status: 'abgegeben', deliveredAt: now } : p));
}

/** Irrtümlichen Haken zurücknehmen. */
export function undoDelivered(tour: Tour, id: string): Tour {
  return update(tour, id, (p) => {
    if (p.status !== 'abgegeben') return p;
    const { deliveredAt: _drop, ...rest } = p;
    return { ...rest, status: 'offen' };
  });
}

/** Falsch geteilten Code verwerfen. Die Nummer bleibt gesperrt. */
export function discard(tour: Tour, id: string): Tour {
  return update(tour, id, (p) => (p.status === 'offen' ? { ...p, status: 'verworfen' } : p));
}

export const openParcels = (t: Tour) => t.parcels.filter((p) => p.status === 'offen').sort((a, b) => a.number - b.number);
export const deliveredParcels = (t: Tour) =>
  t.parcels.filter((p) => p.status === 'abgegeben').sort((a, b) => (b.deliveredAt ?? 0) - (a.deliveredAt ?? 0));
export const activeParcels = (t: Tour) => t.parcels.filter((p) => p.status !== 'verworfen');
export const findByNumber = (t: Tour, n: number) => t.parcels.find((p) => p.number === n && p.status !== 'verworfen');

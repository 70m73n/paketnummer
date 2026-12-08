import { describe, expect, it } from 'vitest';
import {
  addCode,
  deliveredParcels,
  discard,
  emptyTour,
  markDelivered,
  openParcels,
  undoDelivered,
  type Tour,
} from './tour';

const add = (t: Tour, key: string, id = key) => addCode(t, { id, key, keyFromCode: true }, 1000);

describe('Tour', () => {
  it('vergibt sofort die nächste Nummer', () => {
    let t = emptyTour('echt', 0);
    const a = add(t, 'A');
    expect(a.kind).toBe('neu');
    expect(a.parcel.number).toBe(1);
    t = a.tour;
    expect(add(t, 'B').parcel.number).toBe(2);
  });

  it('zeigt bei einem offenen Doppel die bestehende Nummer', () => {
    const t = add(add(emptyTour('echt'), 'A').tour, 'B').tour;
    const again = add(t, 'A', 'neue-id');
    expect(again.kind).toBe('doppelt');
    expect(again.parcel.number).toBe(1);
    expect(again.tour.parcels).toHaveLength(2);
  });

  it('erkennt auch abgehakte Doppel', () => {
    let t = add(emptyTour('echt'), 'A').tour;
    t = markDelivered(t, 'A', 2000);
    const again = add(t, 'A', 'x');
    expect(again.kind).toBe('doppelt');
    expect(again.parcel.status).toBe('abgegeben');
  });

  it('vergibt verworfene Nummern nicht neu', () => {
    let t = add(emptyTour('echt'), 'A').tour;
    t = discard(t, 'A');
    const b = add(t, 'B');
    expect(b.parcel.number).toBe(2);
  });

  it('nimmt einen verworfenen Code wieder mit neuer Nummer an', () => {
    let t = add(emptyTour('echt'), 'A').tour;
    t = discard(t, 'A');
    const again = add(t, 'A', 'A2');
    expect(again.kind).toBe('neu');
    expect(again.parcel.number).toBe(2);
  });

  it('erlaubt jede Abgabereihenfolge', () => {
    let t = emptyTour('echt');
    for (const k of ['A', 'B', 'C', 'D', 'E']) t = add(t, k).tour;
    for (const k of ['C', 'A', 'E', 'B']) t = markDelivered(t, k, 3000);
    expect(openParcels(t).map((p) => p.number)).toEqual([4]);
    expect(deliveredParcels(t)).toHaveLength(4);
  });

  it('nimmt einen falschen Haken zurück', () => {
    let t = add(emptyTour('echt'), 'A').tour;
    t = markDelivered(t, 'A', 2000);
    t = undoDelivered(t, 'A');
    expect(openParcels(t)).toHaveLength(1);
    expect(t.parcels[0].deliveredAt).toBeUndefined();
  });

  it('verwirft keine abgegebenen Pakete', () => {
    let t = add(emptyTour('echt'), 'A').tour;
    t = markDelivered(t, 'A', 2000);
    t = discard(t, 'A');
    expect(t.parcels[0].status).toBe('abgegeben');
  });

  it('verändert die Ausgangstour nicht', () => {
    const t = emptyTour('echt');
    add(t, 'A');
    expect(t.parcels).toHaveLength(0);
    expect(t.nextNumber).toBe(1);
  });
});

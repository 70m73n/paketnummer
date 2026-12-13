import { describe, expect, it, vi } from 'vitest';
import { addCode, discard, emptyTour, markDelivered, type Tour } from './tour';
import { canReceiveTour, makeTransfer, MAX_FILE_BYTES, readTransfer, TRANSFER_NAME } from './transfer';

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF8sAAAAASUVORK5CYII=';
const example = { number: 2, type: 'image/png', data: png };
const file = (items: unknown, version = 1) =>
  new Blob([JSON.stringify({ format: 'paketnummer-tour', version, items })]);
const blob = new Blob([Uint8Array.from(atob(png), (b) => b.charCodeAt(0))], { type: 'image/png' });

function sample(n: number, kind: Tour['kind'] = 'echt') {
  let tour = emptyTour(kind);
  for (let i = 1; i <= n; i++) tour = addCode(tour, { id: `p${i}`, key: `k${i}`, keyFromCode: false }).tour;
  return tour;
}

describe('Tourdatei', () => {
  it('exportiert eine Android-teilen-kompatible Textdatei und liest das frühere JSON weiter', async () => {
    const exported = await makeTransfer(sample(1), async () => blob);
    expect(exported.name).toBe('paketnummer-tour.txt');
    expect(exported.type).toBe('text/plain');
    const legacy = new File([await exported.text()], 'paketnummer-tour.json', { type: 'application/json' });
    expect((await readTransfer(legacy)).map((item) => item.number)).toEqual([1]);
  });

  it('übernimmt nur offene Pakete in Originalnummern samt unveränderten Bildern', async () => {
    const tour = discard(markDelivered(sample(4), 'p1'), 'p3');
    const before = structuredClone(tour);
    const lookup = vi.fn(async () => blob);
    const result = await makeTransfer(tour, lookup);
    expect(result.name).toBe(TRANSFER_NAME);
    expect(lookup.mock.calls).toEqual([['p2'], ['p4']]);
    expect(tour).toEqual(before);
    const items = await readTransfer(result);
    expect(items.map((item) => item.number)).toEqual([2, 4]);
    expect(await items[1].blob.arrayBuffer()).toEqual(await blob.arrayBuffer());
    expect(await result.text()).not.toContain('keyFromCode');
  });

  it('fertigt nichts für Demo, leere Tour, zu viele Bilder, fehlendes oder zu großes Bild an', async () => {
    const lookup = async () => blob;
    await expect(makeTransfer(sample(1, 'beispiel'), lookup)).rejects.toThrow('keine offenen');
    await expect(makeTransfer(sample(0), lookup)).rejects.toThrow('keine offenen');
    await expect(makeTransfer(sample(21), lookup)).rejects.toThrow('bis zu 20');
    await expect(makeTransfer(sample(1), async () => undefined)).rejects.toThrow('Bild für Paket 1 fehlt');
    await expect(makeTransfer(sample(1), async () => new Blob([new Uint8Array(5 * 1024 * 1024 + 1)]))).rejects.toThrow('zu groß');
  });

  it('verwirft fremde oder beschädigte Dateien, unbekannte Versionen und übergroße Dateien', async () => {
    await expect(readTransfer(new Blob(['kein Json']))).rejects.toThrow('keine gültige');
    await expect(readTransfer(file([example], 42))).rejects.toThrow('Version');
    await expect(readTransfer({ size: MAX_FILE_BYTES + 1 } as Blob)).rejects.toThrow('zu groß');
    await expect(readTransfer(file([example, example]))).rejects.toThrow('keine gültige');
    await expect(readTransfer(file([{ ...example, number: 0 }]))).rejects.toThrow('keine gültige');
    await expect(readTransfer(file([{ ...example, type: 'image/svg+xml' }]))).rejects.toThrow('keine gültige');
    await expect(readTransfer(file([{ ...example, type: 'image/webp' }]))).rejects.toThrow('keine gültige');
    await expect(readTransfer(file([{ ...example, data: 'invalid!' }]))).rejects.toThrow('keine gültige');
  });

  it('erlaubt die Übernahme nur ohne eigene offene oder bereits abgegebene Pakete', () => {
    expect(canReceiveTour(sample(0))).toBe(true);
    expect(canReceiveTour(discard(sample(1), 'p1'))).toBe(true);
    expect(canReceiveTour(sample(1))).toBe(false);
    expect(canReceiveTour(markDelivered(sample(1), 'p1'))).toBe(false);
  });
});

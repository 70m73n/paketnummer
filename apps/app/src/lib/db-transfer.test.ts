import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { loadImage, loadTour, openDb, saveImage, saveTour, saveTransferredTour } from './db';
import { addCode, emptyTour } from './tour';

const image = (id: string) => ({ id, blob: new Blob(['fiktiv']) });
const tour = (id: string) => addCode(emptyTour('echt'), { id, key: id, keyFromCode: false }).tour;

afterEach(async () => {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['tours', 'images'], 'readwrite');
    tx.objectStore('tours').clear();
    tx.objectStore('images').clear();
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
});

describe('Tourdatei im lokalen Speicher', () => {
  it('speichert Tour und zugehörige Bilder zusammen', async () => {
    const incoming = tour('importiert');
    await saveTransferredTour(incoming, [image('importiert')]);
    expect(await loadTour('echt')).toEqual(incoming);
    expect(await loadImage('importiert')).toBeDefined();
  });

  it('lässt eine vorhandene Tour bei Übernahme vollständig unverändert', async () => {
    const existing = tour('meins');
    await saveTour(existing);
    await saveImage(image('meins'));
    await expect(saveTransferredTour(tour('importiert'), [image('importiert')])).rejects.toThrow('schon eine Tour');
    expect(await loadTour('echt')).toEqual(existing);
    expect(await loadImage('meins')).toBeDefined();
    expect(await loadImage('importiert')).toBeUndefined();
  });

  it('rollt auch bereits geschriebene Bilder zurück, wenn ein weiterer Schreibvorgang fehlschlägt', async () => {
    await saveImage(image('besetzt'));
    await expect(saveTransferredTour(tour('importiert'), [image('importiert'), image('besetzt')])).rejects.toThrow();
    expect(await loadTour('echt')).toBeUndefined();
    expect(await loadImage('importiert')).toBeUndefined();
    expect(await loadImage('besetzt')).toBeDefined();
  });

  it('lässt bei zwei gleichzeitigen Übergaben nur die erste durch', async () => {
    const first = tour('eins');
    const results = await Promise.allSettled([
      saveTransferredTour(first, [image('eins')]),
      saveTransferredTour(tour('zwei'), [image('zwei')]),
    ]);
    expect(results.map((result) => result.status)).toEqual(['fulfilled', 'rejected']);
    expect(await loadTour('echt')).toEqual(first);
    expect(await loadImage('zwei')).toBeUndefined();
  });
});

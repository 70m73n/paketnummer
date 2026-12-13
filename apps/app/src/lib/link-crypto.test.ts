import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTourLink, decryptTour, encryptTour, openTourLink, parseTourFragment } from './link-crypto';
import { MAX_LINK_CLEAR_BYTES } from './link-protocol.js';

const file = new File(['fiktive Tour und Codes'], 'paketnummer-tour.txt', { type: 'text/plain' });
const id = 'a'.repeat(32);
afterEach(() => vi.unstubAllGlobals());

describe('Verschlüsselter Tourlink', () => {
  it('verschlüsselt lokal, mit einem neuen Schlüssel pro Link und ohne lesbare Codes im Ergebnis', async () => {
    const a = await encryptTour(file);
    const b = await encryptTour(file);
    expect(a.key).not.toBe(b.key);
    expect(a.encrypted.iv).not.toBe(b.encrypted.iv);
    expect(JSON.stringify(a.encrypted)).not.toContain('fiktive Tour');
    expect(JSON.stringify(a.encrypted)).not.toContain(a.key);
    expect(await (await decryptTour(a.encrypted, a.key)).text()).toBe(await file.text());
    await expect(decryptTour(a.encrypted, b.key)).rejects.toThrow('nicht öffnen');
    const changed = { ...a.encrypted, cipher: (a.encrypted.cipher[0] === 'A' ? 'B' : 'A') + a.encrypted.cipher.slice(1) };
    await expect(decryptTour(changed, a.key)).rejects.toThrow('nicht öffnen');
  });

  it('übergibt weder den Schlüssel noch die Tour im Klartext ans Netz', async () => {
    vi.stubGlobal('location', { origin: 'https://paket.test' });
    let wire = '';
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.body) { wire = String(init.body); return Response.json({ id }, { status: 201 }); }
      return new Response(wire, { status: 200 });
    });
    vi.stubGlobal('fetch', fetcher);
    const url = new URL(await createTourLink(file));
    expect(url.search).toBe('');
    const secrets = parseTourFragment(url.hash)!;
    expect(secrets.id).toBe(id);
    expect(wire).not.toContain(secrets.key);
    expect(wire).not.toContain(await file.text());
    expect(await (await openTourLink(secrets)).text()).toBe(await file.text());
    expect(fetcher.mock.calls[1][0]).toBe('/api/tour-link?id=' + id);
    expect(fetcher.mock.calls[1][1]).toMatchObject({ method: 'POST', cache: 'no-store' });
    expect(parseTourFragment('#tour=v2.' + id + '.' + secrets.key)).toBeNull();
  });

  it('bietet bei zu großen Bildern den Datei-Ausweichweg statt eines Uploads an', async () => {
    const oversized = new Blob([new Uint8Array(MAX_LINK_CLEAR_BYTES + 1)]);
    await expect(encryptTour(oversized)).rejects.toThrow('stattdessen die Tourdatei');
  });
});

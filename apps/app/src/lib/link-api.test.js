import { describe, expect, it, vi } from 'vitest';
import { handleTourLink, redisStore } from '../../server/tour-link.js';
import { LINK_TTL, MAX_LINK_JSON_BYTES } from './link-protocol.js';
import { readFileSync } from 'node:fs';
import preview from '../../api/tour-link.mjs';

const origin = 'https://paket.test';
const path = origin + '/api/tour-link';
const encrypted = { v: 1, iv: 'a'.repeat(16), cipher: 'b'.repeat(40) };
const post = (body, target = path, from = origin) => new Request(target, {
  method: 'POST', headers: { Origin: from, 'Content-Type': 'application/json' },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

describe('Tourlink-API', () => {
  it('nimmt ausschließlich eine begrenzte, verschlüsselte Hülle an', async () => {
    const store = { get: vi.fn(), put: vi.fn(async () => 1) };
    expect((await handleTourLink(post({ items: ['Code'] }), store)).status).toBe(400);
    expect((await handleTourLink(post({ ...encrypted, key: 'secret' }), store)).status).toBe(400);
    expect((await handleTourLink(post(encrypted, path, 'https://fremd.test'), store)).status).toBe(403);
    expect((await handleTourLink(post('x'.repeat(MAX_LINK_JSON_BYTES + 1)), store)).status).toBe(413);
    expect(store.put).not.toHaveBeenCalled();
    const res = await handleTourLink(post(encrypted), store);
    expect(res.status).toBe(201);
    const { id } = await res.json();
    expect(id).toMatch(/^[a-f0-9]{32}$/);
    expect(store.put).toHaveBeenCalledExactlyOnceWith(id, encrypted);
  });

  it('erlaubt ohne Origin nur browserseitige Same-Origin-Anfragen', async () => {
    const store = { get: vi.fn(), put: vi.fn(async () => 1) };
    const send = (site) => new Request(path, { method: 'POST', headers: {
      'Sec-Fetch-Site': site, 'Content-Type': 'application/json',
    }, body: JSON.stringify(encrypted) });
    expect((await handleTourLink(send('same-site'), store)).status).toBe(403);
    expect((await handleTourLink(send('same-origin'), store)).status).toBe(201);
  });

  it('liest nur bei aktiver Anforderung und liefert keine zwischengespeicherten Touren aus', async () => {
    const id = 'a'.repeat(32);
    const store = { get: vi.fn(async () => encrypted), put: vi.fn() };
    expect((await handleTourLink(new Request(path + '?id=' + id), store)).status).toBe(405);
    expect(store.get).not.toHaveBeenCalled();
    const res = await handleTourLink(post(undefined, path + '?id=' + id), store);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(await res.json()).toEqual(encrypted);
    store.get.mockResolvedValue(null);
    expect((await handleTourLink(post(undefined, path + '?id=' + id), store)).status).toBe(404);
    expect(readFileSync(new URL('../sw-template.js', import.meta.url), 'utf8')).toContain("url.pathname.startsWith('/api/')");
  });

  it('setzt die 24h-Frist beim Speichern und deckelt die Anzahl für den Pilot', async () => {
    const fetchMock = vi.fn(async () => Response.json({ result: 0 }));
    vi.stubGlobal('fetch', fetchMock);
    try {
      const store = redisStore('https://demo.upstash.io/', 'fiktiv');
      expect((await handleTourLink(post(encrypted), store)).status).toBe(429);
      const wire = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(wire[0]).toBe('EVAL');
      expect(wire[1]).toContain("'EX'");
      expect(wire[1]).toContain('25');
      expect(wire.at(-1)).toBe(86400);
      expect(LINK_TTL).toBe(86400);
    } finally { vi.unstubAllGlobals(); }
  });

  it('bleibt außerhalb der Branch-Vorschau ohne Backend', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('PAKETNUMMER_REDIS_URL', 'https://demo.upstash.io/');
    vi.stubEnv('PAKETNUMMER_REDIS_TOKEN', 'fiktiv');
    try {
      expect((await preview.fetch(post(encrypted))).status).toBe(503);
    } finally { vi.unstubAllEnvs(); }
  });
});

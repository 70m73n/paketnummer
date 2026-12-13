import { isEncryptedTour, LINK_ID, LINK_KEY, MAX_LINK_CLEAR_BYTES, type EncryptedTour } from './link-protocol.js';

export type TourLink = { id: string; key: string };
const endpoint = '/api/tour-link';

function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
}

export function parseTourFragment(hash: string): TourLink | null {
  const match = /^#tour=v1\.([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/.exec(hash);
  return match ? { id: match[1], key: match[2] } : null;
}

export async function encryptTour(file: Blob) {
  if (file.size > MAX_LINK_CLEAR_BYTES) {
    throw new Error('Die Bilder sind für einen Link zu groß. Teile stattdessen die Tourdatei.');
  }
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt']);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await file.arrayBuffer());
  const encrypted: EncryptedTour = { v: 1, iv: encode(iv), cipher: encode(new Uint8Array(cipher)) };
  return { encrypted, key: encode(bytes) };
}

export async function decryptTour(payload: unknown, keyText: string) {
  try {
    if (!isEncryptedTour(payload) || !LINK_KEY.test(keyText)) throw new Error();
    const key = await crypto.subtle.importKey('raw', decode(keyText), 'AES-GCM', false, ['decrypt']);
    const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(payload.iv) }, key, decode(payload.cipher));
    return new Blob([clear], { type: 'text/plain' });
  } catch {
    throw new Error('Die Tour lässt sich mit diesem Link nicht öffnen. Lass dir den vollständigen Link erneut schicken.');
  }
}

async function request(path: string, init?: RequestInit) {
  try {
    return await fetch(path, { ...init, cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new Error('Keine Verbindung. Prüfe dein Internet und versuch es noch einmal.');
  }
}

export async function createTourLink(file: File): Promise<string> {
  const { encrypted, key } = await encryptTour(file);
  const response = await request(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(encrypted),
  });
  if (response.status === 429) throw new Error('Heute wurden schon zu viele Testlinks erstellt. Teile stattdessen die Datei.');
  if (!response.ok) throw new Error('Der Link konnte nicht erstellt werden. Du kannst weiterhin die Datei teilen.');
  const result = await response.json();
  if (typeof result.id !== 'string' || !LINK_ID.test(result.id)) throw new Error('Der Tourlink konnte nicht erstellt werden.');
  return new URL('/#tour=v1.' + result.id + '.' + key, location.origin).href;
}

export async function openTourLink(link: TourLink) {
  if (!LINK_ID.test(link.id) || !LINK_KEY.test(link.key)) throw new Error('Der Tourlink ist unvollständig.');
  // Der Schlüssel bleibt im URL-Fragment bzw. im Speicher dieses Tabs, nicht im HTTP-Request.
  const response = await request(endpoint + '?id=' + link.id, { method: 'POST' });
  if (response.status === 404) throw new Error('Die Tour ist nicht mehr verfügbar. Bitte lass dir einen neuen Link schicken.');
  if (!response.ok) throw new Error('Die Tour kann gerade nicht geladen werden. Versuch es später erneut.');
  return decryptTour(await response.json(), link.key);
}

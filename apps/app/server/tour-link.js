import { randomBytes } from 'node:crypto';
import { isEncryptedTour, LINK_ID, LINK_TTL, MAX_LINK_JSON_BYTES } from '../src/lib/link-protocol.js';

function reply(body, status = 200) {
  return Response.json(body, { status, headers: {
    'Cache-Control': 'private, no-store, max-age=0',
    'CDN-Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  } });
}

// Verhindert übergroße Requests auch ohne vertrauenswürdigen Content-Length-Header.
async function boundedJSON(request) {
  if (Number(request.headers.get('content-length')) > MAX_LINK_JSON_BYTES) throw new RangeError();
  if (!request.body) throw new SyntaxError();
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, json = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_LINK_JSON_BYTES) {
      void reader.cancel().catch(() => undefined);
      throw new RangeError();
    }
    json += decoder.decode(value, { stream: true });
  }
  return JSON.parse(json + decoder.decode());
}

const quota = `
local n = tonumber(redis.call('GET', KEYS[2]) or '0')
if n >= 25 then return 0 end
if not redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2], 'NX') then return -1 end
if redis.call('INCR', KEYS[2]) == 1 then redis.call('EXPIRE', KEYS[2], ARGV[2]) end
return 1
`;

export function redisStore(url, token) {
  const address = new URL(url);
  if (address.protocol !== 'https:' || !address.hostname.endsWith('.upstash.io') || address.username ||
      address.password || address.search || address.hash || address.pathname !== '/') throw new Error();
  const root = 'paketnummer:preview:encrypted:v1:';
  async function run(command) {
    const result = await fetch(address.href, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) throw new Error();
    const body = await result.json();
    if (body.error) throw new Error();
    return body.result;
  }
  return {
    put: (id, value) => run(['EVAL', quota, 2, root + id, root + 'quota', JSON.stringify(value), LINK_TTL]),
    get: async (id) => {
      const value = await run(['GET', root + id]);
      return typeof value === 'string' ? JSON.parse(value) : null;
    },
  };
}

export async function handleTourLink(request, store) {
  if (!store) return reply({ error: 'unavailable' }, 503);
  const url = new URL(request.url);
  try {
    if (request.method !== 'POST') return reply({ error: 'method' }, 405);
    const origin = request.headers.get('origin');
    const sameOriginFetch = request.headers.get('sec-fetch-site') === 'same-origin';
    // Referrer-Policy no-referrer kann bei einem Same-Origin-Fetch den Origin-Header auslassen.
    if (origin && origin !== 'null' ? origin !== url.origin : !sameOriginFetch) {
      return reply({ error: 'origin' }, 403);
    }
    if (url.search) {
      const id = url.searchParams.get('id') ?? '';
      if (url.searchParams.size !== 1 || !LINK_ID.test(id) || Number(request.headers.get('content-length')) > 0) return reply({ error: 'invalid' }, 400);
      const value = await store.get(id);
      return isEncryptedTour(value) ? reply(value) : reply({ error: 'missing' }, 404);
    }
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      return reply({ error: 'format' }, 415);
    }
    let body;
    try {
      body = await boundedJSON(request);
    } catch (e) {
      return reply({ error: 'invalid' }, e instanceof RangeError ? 413 : 400);
    }
    if (!isEncryptedTour(body)) return reply({ error: 'invalid' }, 400);
    const id = randomBytes(16).toString('hex');
    const result = await store.put(id, body);
    if (result === 0) return reply({ error: 'limit' }, 429);
    if (result !== 1) return reply({ error: 'unavailable' }, 503);
    return reply({ id }, 201);
  } catch {
    return reply({ error: 'unavailable' }, 503);
  }
}

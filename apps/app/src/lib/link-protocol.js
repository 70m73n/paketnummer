export const LINK_TTL = 24 * 60 * 60;
export const MAX_LINK_CLEAR_BYTES = 2 * 1024 * 1024;
export const MAX_LINK_JSON_BYTES = 2_800_000;
export const LINK_ID = /^[a-f0-9]{32}$/;
export const LINK_KEY = /^[A-Za-z0-9_-]{43}$/;
const LINK_CIPHER = /^[A-Za-z0-9_-]+$/;

export function isEncryptedTour(value) {
  return !!value && typeof value === 'object' &&
    Object.keys(value).sort().join(',') === 'cipher,iv,v' && value.v === 1 &&
    typeof value.iv === 'string' && value.iv.length === 16 && LINK_CIPHER.test(value.iv) &&
    typeof value.cipher === 'string' && value.cipher.length >= 24 &&
    value.cipher.length <= Math.ceil((MAX_LINK_CLEAR_BYTES + 16) * 4 / 3) && LINK_CIPHER.test(value.cipher);
}

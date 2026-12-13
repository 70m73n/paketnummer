export const LINK_TTL: number;
export const MAX_LINK_CLEAR_BYTES: number;
export const MAX_LINK_JSON_BYTES: number;
export const LINK_ID: RegExp;
export const LINK_KEY: RegExp;
export interface EncryptedTour { v: 1; iv: string; cipher: string; }
export function isEncryptedTour(value: unknown): value is EncryptedTour;

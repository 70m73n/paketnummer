// Erkennungsmerkmal eines Codebilds, um doppelt geteilte Codes zu finden.
// 1. Wenn der Browser es kann (Chrome auf Android): Inhalt des QR- oder Strichcodes lesen.
//    Zwei verschiedene Screenshots desselben Codes gelten dann als derselbe Code.
// 2. Sonst: Prüfsumme der Datei. Dieselbe Datei behält ihre Nummer.
// Alles geschieht auf dem Gerät. Der gelesene Inhalt wird nur als Prüfsumme gespeichert.

interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<DetectedBarcode[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: {
      new (opts?: { formats?: string[] }): BarcodeDetectorLike;
      getSupportedFormats?: () => Promise<string[]>;
    };
  }
}

const WANTED = ['qr_code', 'data_matrix', 'aztec', 'pdf417', 'code_128'];

async function sha256(data: ArrayBuffer | string): Promise<string> {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function readCode(blob: Blob): Promise<string | null> {
  const Detector = window.BarcodeDetector;
  if (!Detector || typeof createImageBitmap !== 'function') return null;
  try {
    const supported = (await Detector.getSupportedFormats?.()) ?? WANTED;
    const formats = WANTED.filter((f) => supported.includes(f));
    if (!formats.length) return null;
    const bitmap = await createImageBitmap(blob);
    try {
      const found = await new Detector({ formats }).detect(bitmap);
      const value = found.map((b) => b.rawValue).filter(Boolean).sort()[0];
      return value ?? null;
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}

export async function codeKey(blob: Blob): Promise<{ key: string; keyFromCode: boolean }> {
  const content = await readCode(blob);
  if (content) return { key: 'c:' + (await sha256(content)), keyFromCode: true };
  return { key: 'f:' + (await sha256(await blob.arrayBuffer())), keyFromCode: false };
}

import { openParcels, type Tour } from './tour';

export const MAX_TRANSFER_ITEMS = 20;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TRANSFER_BYTES = 12 * 1024 * 1024;
export const MAX_FILE_BYTES = 17 * 1024 * 1024;
// Android Web Share accepts .txt/text/plain but rejects .json/application/json.
export const TRANSFER_NAME = 'paketnummer-tour.txt';
export const TRANSFER_ACCEPT = '.txt,text/plain,.json,application/json';

const FORMATS = ['image/png', 'image/jpeg', 'image/webp'] as const;
type ImageType = typeof FORMATS[number];
export type TransferItem = { number: number; blob: Blob };

export const canReceiveTour = (tour?: Tour | null) =>
  !tour || tour.parcels.every((p) => p.status === 'verworfen');

function imageType(bytes: Uint8Array): ImageType {
  if (bytes.length > 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)) return 'image/png';
  if (bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if (bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
  throw new Error('Das Bildformat wird nicht unterstützt. Nutze Screenshots als PNG, JPEG oder WebP.');
}

export async function makeTransfer(tour: Tour, image: (id: string) => Promise<Blob | undefined>) {
  const open = openParcels(tour);
  if (tour.kind !== 'echt' || !open.length) throw new Error('Es gibt keine offenen Pakete zum Teilen.');
  if (open.length > MAX_TRANSFER_ITEMS) throw new Error('Du kannst bis zu 20 offene Pakete in einer Tour teilen.');
  let total = 0;
  const items = [];
  for (const p of open) {
    const blob = await image(p.id);
    if (!blob?.size) throw new Error(`Das Bild für Paket ${p.number} fehlt. Die Tour wurde nicht geteilt.`);
    total += blob.size;
    if (blob.size > MAX_IMAGE_BYTES || total > MAX_TRANSFER_BYTES) {
      throw new Error('Die Bilder sind zu groß. Nutze kleinere Screenshots für die Übergabe.');
    }
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const type = imageType(bytes);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    items.push({ number: p.number, type, data: btoa(binary) });
  }
  return new File([JSON.stringify({ format: 'paketnummer-tour', version: 1, items })], TRANSFER_NAME, {
    type: 'text/plain',
  });
}

export async function readTransfer(file: Blob): Promise<TransferItem[]> {
  const invalid = () => new Error('Das ist keine gültige Paketnummer-Tourdatei.');
  if (file.size > MAX_FILE_BYTES) throw new Error('Die Tourdatei ist zu groß.');
  let input;
  try {
    input = JSON.parse(await file.text());
  } catch {
    throw invalid();
  }
  if (input?.format !== 'paketnummer-tour') throw invalid();
  if (input.version !== 1) throw new Error('Diese Version der Tourdatei wird nicht unterstützt.');
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > MAX_TRANSFER_ITEMS) throw invalid();
  const seen = new Set<number>();
  let total = 0;
  const items: TransferItem[] = [];
  for (const item of input.items) {
    if (!item || !Number.isSafeInteger(item.number) || item.number < 1 || item.number >= Number.MAX_SAFE_INTEGER ||
        seen.has(item.number) || !FORMATS.includes(item.type) || typeof item.data !== 'string' ||
        item.data.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4) throw invalid();
    let decoded;
    try {
      decoded = atob(item.data);
    } catch {
      throw invalid();
    }
    total += decoded.length;
    if (decoded.length > MAX_IMAGE_BYTES || total > MAX_TRANSFER_BYTES) throw new Error('Die Tourdatei ist zu groß.');
    const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0));
    if (imageType(bytes) !== item.type) throw invalid();
    seen.add(item.number);
    items.push({ number: item.number, blob: new Blob([bytes], { type: item.type }) });
  }
  return items.sort((a, b) => a.number - b.number);
}

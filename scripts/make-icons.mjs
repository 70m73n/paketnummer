// Erzeugt die PNG-Icons der App aus der Bildmarke (ohne Zusatzpakete).
// Aufruf: npm run icons
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND, markColourAt, markSvg } from '../packages/brand/mark.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'apps', 'app', 'public', 'icons');
mkdirSync(out, { recursive: true });

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const colours = Object.fromEntries(Object.values(BRAND).map(h => [h, hex(h)]));

function crcTable() {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
}
const TABLE = crcTable();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** size: Kantenlänge; inset: Anteil Rand für maskierbare Icons */
function render(size, inset) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const scale = (size * (1 - 2 * inset)) / 1024;
  const off = size * inset;
  const SS = 4; // Kantenglättung per Supersampling
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const gx = (x + (sx + 0.5) / SS - off) / scale;
          const gy = (y + (sy + 0.5) / SS - off) / scale;
          const col = colours[markColourAt(gx, gy)];
          acc = acc.map((v, i) => v + col[i]);
        }
      }
      const p = y * (size * 4 + 1) + 1 + x * 4;
      raw[p] = Math.round(acc[0] / (SS * SS));
      raw[p + 1] = Math.round(acc[1] / (SS * SS));
      raw[p + 2] = Math.round(acc[2] / (SS * SS));
      raw[p + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const files = [
  ['icon-192.png', 192, 0.06],
  ['icon-512.png', 512, 0.06],
  ['maskable-512.png', 512, 0.16],
  ['apple-touch-icon.png', 180, 0.1],
];
for (const [name, size, inset] of files) {
  writeFileSync(join(out, name), render(size, inset));
  console.log('geschrieben:', join('apps/app/public/icons', name));
}

const logo = markSvg();
for (const path of ['packages/brand/logo.svg','apps/app/public/favicon.svg','apps/landing/public/favicon.svg']) {
  writeFileSync(join(root,path), logo);
}
copyFileSync(join(out,'apple-touch-icon.png'),join(root,'apps','landing','public','apple-touch-icon.png'));

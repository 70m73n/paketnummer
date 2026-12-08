// Beispieltour mit fünf erfundenen Codes. Die Bilder sehen aus wie QR-Codes,
// sind aber keine: Sie lassen sich nicht scannen und tragen sichtbar „Beispiel“.

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
const SERVICES = ['Versanddienst Nord', 'Versanddienst Süd', 'Versanddienst Nord', 'Versanddienst Ost', 'Versanddienst Süd'];

/** Einfacher, reproduzierbarer Zufall, damit jedes Beispiel immer gleich aussieht. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function fakeCodeSvg(letter: string, service: string, seed: number): string {
  const n = 25;
  const cell = 12;
  const size = n * cell;
  const rand = rng(seed);
  const finder = (x: number, y: number) =>
    `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}" fill="#111"/>` +
    `<rect x="${(x + 1) * cell}" y="${(y + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/>` +
    `<rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#111"/>`;
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  let modules = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (inFinder(x, y)) continue;
      if (rand() > 0.52) modules += `M${x * cell} ${y * cell}h${cell}v${cell}h-${cell}z`;
    }
  }
  const pad = 36;
  const w = size + pad * 2;
  const h = size + pad * 2 + 96;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">
<rect width="${w}" height="${h}" fill="#fff"/>
<g transform="translate(${pad} ${pad})">
<path d="${modules}" fill="#111"/>
${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}
<rect x="${size / 2 - 58}" y="${size / 2 - 22}" width="116" height="44" fill="#fff"/>
<text x="${size / 2}" y="${size / 2 + 9}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#111">BEISPIEL</text>
</g>
<text x="${w / 2}" y="${size + pad + 46}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#111">Beispielcode ${letter}</text>
<text x="${w / 2}" y="${size + pad + 78}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" fill="#555">${service} · nicht scannbar</text>
</svg>`;
}

export interface DemoCode {
  letter: string;
  blob: Blob;
}

export function demoCodes(): DemoCode[] {
  return LETTERS.map((letter, i) => ({
    letter,
    blob: new Blob([fakeCodeSvg(letter, SERVICES[i], 7919 * (i + 1))], { type: 'image/svg+xml' }),
  }));
}

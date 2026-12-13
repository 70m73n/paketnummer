import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

const assets = new URL('../../public/', import.meta.url);

describe('Versanddaten im Android-Teilen-Menü', () => {
  it('bewirbt Tourdateien nicht als POST-Ziel', () => {
    const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', assets), 'utf8'));
    const target = manifest.share_target;
    expect(Object.keys(target.params)).toEqual(['files']);
    expect(target.params.files).toHaveLength(1);
    expect(target.params.files[0].name).toBe('code');
    expect(target.params.files[0].accept).toEqual(['image/png', 'image/jpeg', 'image/webp', 'image/*']);
  });
});

describe('TOM10-Icons der Paketnummer-App', () => {
  it('hält Manifest, Browserzeichen, Launcher- und Apple-Icons zusammen', () => {
    const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', assets), 'utf8'));
    expect([manifest.id, manifest.start_url, manifest.scope]).toEqual(['/', '/', '/']);
    const index = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const appleIcon = index.match(/rel="apple-touch-icon" href="([^"]+)"/)?.[1];
    expect(appleIcon).toMatch(/^\/icons\/apple-touch-icon\.png\?v=etikett-1$/);
    expect(manifest.icons).toHaveLength(3);
    for (const icon of manifest.icons) expect(icon.src).toMatch(/\?v=etikett-1$/);
    expect(manifest.theme_color).toBe('#002E22');
    expect(manifest.background_color).toBe('#FCF3E5');
    expect(manifest.share_target.action).toBe('/teilen');
    const favicon = readFileSync(new URL('favicon.svg', assets), 'utf8');
    for (const colour of ['#002E22', '#FCF3E5', '#F8A512']) expect(favicon).toContain(colour);
    expect(favicon).toContain('aria-label="Paketnummer"');
    expect(favicon).toBe(readFileSync(new URL('../../../landing/public/favicon.svg', import.meta.url), 'utf8'));
    expect(favicon).toBe(readFileSync(new URL('../../../../packages/brand/logo.svg', import.meta.url), 'utf8'));

    for (const { src, sizes } of [...manifest.icons, { src: appleIcon!, sizes: '180x180' }]) {
      const png = readFileSync(new URL(src.slice(1).split('?')[0], assets));
      const size = Number(sizes.split('x')[0]);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
      // Der eigene Generator schreibt eine IDAT-Zeile mit Filter 0 je Bildzeile.
      expect(png.toString('ascii', 37, 41)).toBe('IDAT');
      const pixels = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
      expect([...pixels.subarray(1, 5)]).toEqual([0, 46, 34, 255]);
      const inset = src.includes('maskable') ? 0.16 : src.includes('apple') ? 0.1 : 0.06;
      const pixel = (x: number,y: number) => {
        const pos = (i: number) => Math.floor(size * (inset + (1 - 2*inset) * i/1024));
        const start = pos(y) * (size * 4 + 1) + 1 + pos(x) * 4;
        return [...pixels.subarray(start, start + 4)];
      };
      expect(pixel(500,500)).toEqual([252,243,229,255]);
      expect(pixel(708,720)).toEqual([248,165,18,255]);
      expect(pixel(280,350)).toEqual([0,46,34,255]);
    }
  });
});

import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

const assets = new URL('../../public/', import.meta.url);

describe('TOM10-Icons der Paketnummer-App', () => {
  it('hält Manifest, Browserzeichen, Launcher- und Apple-Icons zusammen', () => {
    const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', assets), 'utf8'));
    expect(manifest.theme_color).toBe('#002E22');
    expect(manifest.background_color).toBe('#FCF3E5');
    expect(manifest.share_target.action).toBe('/teilen');
    const favicon = readFileSync(new URL('favicon.svg', assets), 'utf8');
    for (const colour of ['#002E22', '#FCF3E5', '#F8A512']) expect(favicon).toContain(colour);

    for (const { src, sizes } of [...manifest.icons, { src: '/icons/apple-touch-icon.png', sizes: '180x180' }]) {
      const png = readFileSync(new URL(src.slice(1), assets));
      const size = Number(sizes.split('x')[0]);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
      // Der eigene Generator schreibt eine IDAT-Zeile mit Filter 0 je Bildzeile.
      expect(png.toString('ascii', 37, 41)).toBe('IDAT');
      const pixels = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
      expect([...pixels.subarray(1, 5)]).toEqual([0, 46, 34, 255]);
      const centre = Math.floor(size / 2) * (size * 4 + 1) + 1 + Math.floor(size / 2) * 4;
      expect([...pixels.subarray(centre, centre + 4)]).toEqual([248, 165, 18, 255]);
    }
  });
});

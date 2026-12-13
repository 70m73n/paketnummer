/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

/** Erzeugt /sw.js mit der Liste aller gebauten Dateien, damit die App offline startet. */
function serviceWorker(): Plugin {
  const template = fileURLToPath(new URL('./src/sw-template.js', import.meta.url));
  return {
    name: 'paketnummer-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const manifestFile = new URL('./public/manifest.webmanifest', import.meta.url);
      const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as { icons: { src: string }[] };
      const index = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
      const appleIcon = index.match(/rel="apple-touch-icon" href="([^"]+)"/)?.[1];
      if (!appleIcon) throw new Error('Das Apple-Touch-Icon fehlt in index.html.');
      const publicFiles = ['/manifest.webmanifest', '/favicon.svg', ...manifest.icons.map(({ src }) => src), appleIcon];
      const precache = ['/', '/index.html', ...files.map((f) => '/' + f), ...publicFiles];
      const fingerprint = createHash('sha256').update(precache.join('|'));
      for (const file of publicFiles) {
        fingerprint.update(readFileSync(new URL('./public' + file.split('?')[0], import.meta.url)));
      }
      const version = fingerprint.digest('hex').slice(0, 10);
      const source = readFileSync(template, 'utf8')
        .replaceAll('__PRECACHE__', JSON.stringify([...new Set(precache)]))
        .replaceAll('__VERSION__', version);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  plugins: [preact(), serviceWorker()],
  build: { target: 'es2022', sourcemap: false },
  server: { port: 5174 },
  preview: { port: 4174 },
  test: { environment: 'node' },
});

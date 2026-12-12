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
      const publicFiles = [
        'manifest.webmanifest', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
        'icons/maskable-512.png', 'icons/apple-touch-icon.png',
      ];
      const precache = ['/', '/index.html', ...[...files, ...publicFiles].map((f) => '/' + f)];
      const version = createHash('sha256').update(precache.join('|')).digest('hex').slice(0, 10);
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

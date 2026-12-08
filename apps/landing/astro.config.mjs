import { defineConfig } from 'astro/config';

// Adressen der App und des Repositorys. Vor dem Veröffentlichen anpassen
// oder in Vercel als Umgebungsvariablen setzen (PUBLIC_APP_URL, PUBLIC_REPO_URL).
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL ?? 'https://paketnummer.vercel.app',
  trailingSlash: 'never',
  build: { format: 'file' },
  devToolbar: { enabled: false },
});

// Adressen, die vor dem Veröffentlichen feststehen müssen.
// In Vercel als Umgebungsvariablen setzen; die Werte hier sind nur Platzhalter.
export const APP_URL: string = import.meta.env.PUBLIC_APP_URL ?? 'https://paketnummer-app.vercel.app';
export const REPO_URL: string = import.meta.env.PUBLIC_REPO_URL ?? 'https://github.com/';
export const ISSUE_URL: string = REPO_URL.includes('github.com/') && REPO_URL.split('/').length > 4
  ? `${REPO_URL.replace(/\/$/, '')}/issues/new?template=was-hat-gehakt.md`
  : REPO_URL;
export const CONTACT: string | undefined = import.meta.env.PUBLIC_CONTACT_EMAIL;

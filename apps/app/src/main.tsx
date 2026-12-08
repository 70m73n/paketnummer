import { render } from 'preact';
import '@paketnummer/brand/fonts.css';
import '@paketnummer/brand/tokens.css';
import './app.css';
import { App } from './App';

render(<App />, document.getElementById('app')!);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ohne Service Worker funktioniert die App weiter, nur Teilen und Offline-Start fehlen.
    });
  });
}

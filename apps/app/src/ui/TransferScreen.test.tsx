// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import type { Store } from '../lib/store';
import { TransferScreen } from './TransferScreen';

const host = document.createElement('div');
const file = new File(['fiktiv'], 'paketnummer-tour.txt', { type: 'text/plain' });
const store = { exportTour: async () => file, realTour: null } as Store;
function button(label: string) {
  return [...host.querySelectorAll('button')].find((item) => item.textContent?.trim() === label);
}

async function showWithShare(share: (data: ShareData) => Promise<void>) {
  vi.stubGlobal('navigator', { canShare: () => true, share });
  await act(async () => { render(<TransferScreen mode="senden" store={store} onBack={vi.fn()} />, host); });
}

afterEach(() => {
  render(null, host);
  vi.unstubAllGlobals();
});

it('übergibt eine Textdatei an das Teilen-Menü und nicht den Dateiinhalt als Nachricht', async () => {
  const share = vi.fn(async (_: ShareData) => {});
  await showWithShare(share);
  await act(async () => button('Datei teilen')?.click());
  expect(share).toHaveBeenCalledExactlyOnceWith({ files: [file] });
});

it('macht Download zur Hauptaktion, wenn das Handy das Teilen ablehnt', async () => {
  const share = vi.fn(async () => { throw new DOMException('nicht erlaubt', 'NotAllowedError'); });
  await showWithShare(share);
  await act(async () => button('Datei teilen')?.click());
  expect(share).toHaveBeenCalledOnce();
  expect(button('Datei teilen')).toBeUndefined();
  expect(button('Datei herunterladen')?.classList.contains('btn--primary')).toBe(true);
});

it('lässt nach absichtlichem Abbrechen das Teilen verfügbar', async () => {
  const share = vi.fn(async () => { throw new DOMException('Abbruch', 'AbortError'); });
  await showWithShare(share);
  await act(async () => button('Datei teilen')?.click());
  expect(button('Datei teilen')).toBeDefined();
  expect(host.querySelector('[role=alert]')).toBeNull();
});

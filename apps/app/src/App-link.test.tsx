// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';
import { useStore } from './lib/store';
import { addCode, emptyTour } from './lib/tour';

vi.mock('./lib/store', () => ({ useStore: vi.fn(), useImageUrl: vi.fn() }));
const host = document.createElement('div');
const hash = '#tour=v1.' + 'a'.repeat(32) + '.' + 'b'.repeat(43);
const tour = addCode(emptyTour('echt'), { id: 'muster', key: 'fiktiv', keyFromCode: false }).tour;

afterEach(() => {
  render(null, host);
  history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
});

it('erkennt einen Tourlink in einem bereits geöffneten Tab und lädt bei vorhandener Tour nichts', async () => {
  history.replaceState(null, '', '/');
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  vi.mocked(useStore).mockReturnValue({ ready: true, tour, realTour: tour, kind: 'echt' } as ReturnType<typeof useStore>);
  await act(async () => render(<App />, host));
  expect(host.textContent).toContain('Offene Pakete');
  await act(async () => {
    history.replaceState(null, '', '/' + hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  await vi.waitFor(() => {
    expect(host.querySelector('[role=alert]')?.textContent).toContain('schon eine Tour');
    expect(location.hash).toBe('');
  });
  expect(fetcher).not.toHaveBeenCalled();
});

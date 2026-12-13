// @vitest-environment happy-dom
import { render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Store } from '../lib/store';
import { addCode, emptyTour, type Tour } from '../lib/tour';
import { ListScreen } from './ListScreen';
import { InfoScreen } from './InfoScreen';

const host = document.createElement('div');
function makeStore(tour: Tour = emptyTour('echt')): Store {
  return {
    tour, realTour: tour, kind: tour.kind, ready: true, error: null,
    dismissError: vi.fn(), takeImages: vi.fn(async () => []),
    deliver: vi.fn(async () => {}), undo: vi.fn(async () => {}),
    discard: vi.fn(async () => {}), finishTour: vi.fn(async () => {}),
    startDemo: vi.fn(async () => {}), leaveDemo: vi.fn(async () => {}),
    exportTour: vi.fn(async () => new File([], 'tour.json')), importTour: vi.fn(async () => {}),
    hasActive: vi.fn(() => false),
  };
}
function list(store = makeStore(), onShow = vi.fn()) {
  const onInfo = vi.fn(), onTake = vi.fn(), onTransfer = vi.fn();
  render(<ListScreen store={store} busy={false} notice={null}
    onDismissNotice={vi.fn()} onTake={onTake} onShow={onShow} onInfo={onInfo} onTransfer={onTransfer} />, host);
  return { onInfo, onTake, onTransfer };
}
function buttons(label: string) {
  return [...host.querySelectorAll('button')].filter(b =>
    (b.getAttribute('aria-label') ?? b.textContent).trim() === label);
}
afterEach(() => render(null, host));

describe('Paketnummer startet als Werkzeug', () => {
  it('zeigt auf der leeren Arbeitsfläche genau eine Hauptaktion und keine Anleitung', () => {
    const { onInfo, onTake, onTransfer } = list();
    const tourInput = host.querySelector('#tourdatei') as HTMLInputElement;
    const tourPicker = vi.spyOn(tourInput, 'click');
    buttons('Tour übernehmen')[0]?.click();
    expect(tourPicker).toHaveBeenCalledOnce();
    expect(onTransfer).not.toHaveBeenCalled();
    const tourFile = new File(['fiktiv'], 'paketnummer-tour.txt', { type: 'text/plain' });
    Object.defineProperty(tourInput, 'files', { value: [tourFile], configurable: true });
    tourInput.dispatchEvent(new Event('change'));
    expect(onTransfer).toHaveBeenCalledWith('empfangen', tourFile);
    expect(buttons('Tour teilen')).toHaveLength(0);
    expect(host.querySelector('main')?.textContent).toContain('Noch keine Pakete');
    expect(host.querySelector('main .btn--primary')).toBe(buttons('Bild auswählen')[0]);
    expect(buttons('Bild auswählen')).toHaveLength(1);
    expect(host.textContent).not.toContain('3 Handgriffe');
    expect(host.textContent).not.toContain('Erst installieren');
    expect(buttons('Beispieltour starten')).toHaveLength(0);
    const input = host.querySelector('input[type=file]') as HTMLInputElement;
    const picker = vi.spyOn(input, 'click');
    buttons('Bild auswählen')[0]?.click();
    expect(picker).toHaveBeenCalledOnce();
    const image = new File(['fiktiv'], 'beispiel.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [image], configurable: true });
    input.dispatchEvent(new Event('change'));
    expect(onTake).toHaveBeenCalledWith([image]);
    buttons('Hilfe und Datenschutz')[0]?.click();
    expect(onInfo).toHaveBeenCalledOnce();
  });

  it('zeigt vorhandene Nummern direkt und behält die einzelne Importaktion', () => {
    const tour = addCode(emptyTour('echt'), { id: 'muster', key: 'fiktiv', keyFromCode: false }).tour;
    const onShow = vi.fn();
    const { onTransfer } = list(makeStore(tour), onShow);
    buttons('Tour teilen')[0]?.click();
    expect(onTransfer).toHaveBeenCalledWith('senden');
    expect(buttons('Tour übernehmen')).toHaveLength(0);
    expect(host.textContent).not.toContain('Noch keine Pakete');
    expect(buttons('Bild auswählen')).toHaveLength(1);
    buttons('Nummer 1: Code zeigen')[0]?.click();
    expect(onShow).toHaveBeenCalledWith('muster');
  });

  it('teilt oder übernimmt keine Tour im Beispielmodus', () => {
    list(makeStore(emptyTour('beispiel')));
    expect(buttons('Tour übernehmen')).toHaveLength(0);
    const demo = addCode(emptyTour('beispiel'), { id: 'muster', key: 'fiktiv', keyFromCode: false }).tour;
    list(makeStore(demo));
    expect(buttons('Tour teilen')).toHaveLength(0);
  });

  it('hält Anleitung und Beispieltour in der Hilfe erreichbar', () => {
    const onDemo = vi.fn();
    render(<InfoScreen store={makeStore()} onBack={vi.fn()} onDemo={onDemo} />, host);
    expect(host.textContent).toContain('Beim Packen');
    expect(host.textContent).toContain('App installieren');
    buttons('Beispieltour starten')[0]?.click();
    expect(onDemo).toHaveBeenCalledOnce();
  });
});

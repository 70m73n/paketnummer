import { useEffect, useRef } from 'preact/hooks';
import { useImageUrl, type Store, type Taken } from '../lib/store';
import { Icon, Stamp } from './parts';

interface Props {
  store: Store;
  items: Taken[];
  index: number;
  onNext: () => void;
  onDone: () => void;
}

/** „Schreib die 4 auf den Karton.“ Eine Nummer pro Bildschirm, auch wenn mehrere Bilder kamen. */
export function NewScreen({ store, items, index, onNext, onDone }: Props) {
  const item = items[index];
  const url = useImageUrl(item.parcelId);
  const last = index >= items.length - 1;
  const heading = useRef<HTMLHeadingElement>(null);
  const duplicate = item.kind === 'doppelt';
  const delivered = item.status === 'abgegeben';

  useEffect(() => heading.current?.focus(), [index]);

  const next = () => (last ? onDone() : onNext());

  return (
    <div class={`screen newnum${duplicate ? ' newnum--dup' : ''}`}>
      <div class="newnum__label">
        <div class="newnum__head">
          {items.length > 1 ? (
            <span class="kh-feldname">
              Code {index + 1} von {items.length}
            </span>
          ) : (
            <span class="kh-feldname">{duplicate ? 'Schon da' : 'Neue Nummer'}</span>
          )}
          <span class="kh-feldname">Nr.</span>
        </div>

        <h1 class="newnum__say" tabIndex={-1} ref={heading}>
          {duplicate ? (
            delivered ? (
              <>Diesen Code hast du schon abgegeben.</>
            ) : (
              <>Diesen Code hast du schon. Er hat die {item.number}.</>
            )
          ) : (
            <>Schreib die {item.number} auf den Karton in deiner Hand.</>
          )}
        </h1>

        <div class="newnum__num-wrap" aria-hidden="true">
          <span class="kh-ziffer newnum__num">{item.number}</span>
          {delivered && <Stamp />}
        </div>

        <div class="newnum__code">
          {url ? <img src={url} alt={`Geteilter Code für Nummer ${item.number}`} /> : <span class="newnum__ph" />}
          <p>
            {duplicate
              ? 'Es gibt keine zweite Nummer. Die bestehende bleibt.'
              : item.keyFromCode
                ? 'Code gelesen. Teilst du ihn noch einmal, zeigt die App diese Nummer.'
                : 'Code nicht lesbar. Doppelte erkennt die App nur, wenn du dieselbe Datei noch einmal teilst.'}
          </p>
        </div>
      </div>

      <div class="dock dock--stack">
        <button type="button" class="btn btn--primary btn--wide" onClick={next}>
          <Icon name={last ? 'haken' : 'stift'} />
          {last ? (duplicate ? 'Verstanden' : 'Steht auf dem Karton') : `Steht drauf, weiter zu Code ${index + 2}`}
        </button>
        {!duplicate && (
          <button
            type="button"
            class="btn btn--ghost btn--wide"
            onClick={() => {
              store.discard(item.parcelId);
              next();
            }}
          >
            Falsches Bild, verwerfen
          </button>
        )}
      </div>
    </div>
  );
}

// Kleine wiederverwendbare Teile: Bildmarke, Symbole, Stempel, Strichcode.
import type { ComponentChildren, JSX } from 'preact';

export function Mark({ size = 28, title }: { size?: number; title?: string }) {
  return (
    <svg
      viewBox="0 0 1024 1024"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      class="mark"
    >
      <path fill="var(--kh-waldgruen)" d="M134 128H509V237H248V520H134Z" />
      <rect fill="var(--kh-ocker)" x="329" y="347" width="351" height="357" />
      <path fill="var(--kh-waldgruen)" d="M766 520H885V900H509V790H766Z" />
    </svg>
  );
}

type IconName = 'teilen' | 'bild' | 'haken' | 'zurueck' | 'info' | 'schliessen' | 'rueckgaengig' | 'stift';

const PATHS: Record<IconName, JSX.Element> = {
  teilen: (
    <>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="M8.2 10.8 15.8 6.2M8.2 13.2l7.6 4.6" />
    </>
  ),
  bild: (
    <>
      <rect x="3" y="4" width="18" height="16" />
      <path d="m3 16 5-5 4 4 3-3 6 6" />
      <circle cx="15.5" cy="8.5" r="1.5" />
    </>
  ),
  haken: <path d="m4 12.5 5 5L20 6.5" />,
  zurueck: <path d="M15 5 8 12l7 7" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  schliessen: <path d="M6 6l12 12M18 6 6 18" />,
  rueckgaengig: <path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2" />,
  stift: <path d="m4 20 1-5L16 4l4 4L9 19l-5 1ZM13.5 6.5l4 4" />,
};

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      stroke-width="2.25"
      stroke-linecap="square"
      stroke-linejoin="miter"
      aria-hidden="true"
      class="icon"
    >
      {PATHS[name]}
    </svg>
  );
}

/** Stempel „Abgegeben“. */
export function Stamp({ small }: { small?: boolean }) {
  return (
    <span class={small ? 'stamp stamp--small' : 'stamp'} aria-hidden="true">
      Abgegeben
    </span>
  );
}

/** Dekorativer Strichcode aus festen Strichbreiten. */
const BARS = [3, 1, 2, 1, 1, 3, 2, 1, 4, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1];
export function Barcode({ height = 24 }: { height?: number }) {
  let x = 0;
  const rects: JSX.Element[] = [];
  BARS.forEach((w, i) => {
    if (i % 2 === 0) rects.push(<rect key={i} x={x} y="0" width={w} height={height} />);
    x += w;
  });
  return (
    <svg class="barcode" viewBox={`0 0 ${x} ${height}`} preserveAspectRatio="none" height={height} aria-hidden="true">
      <g fill="currentColor">{rects}</g>
    </svg>
  );
}

/** Ein Etikettenfeld mit Bezeichner oben links. */
export function Field({
  name,
  children,
  class: cls = '',
}: {
  name: string;
  children: ComponentChildren;
  class?: string;
}) {
  return (
    <div class={`field ${cls}`}>
      <span class="kh-feldname field__name">{name}</span>
      {children}
    </div>
  );
}

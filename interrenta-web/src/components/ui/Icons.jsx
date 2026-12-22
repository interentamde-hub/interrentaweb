/**
 * Icons.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Familia de íconos propia, dibujada para la marca: trazo fino (1.25),
 * esquinas rectas y un único detalle en dorado (un punto o un trazo) que
 * los hace reconocibles junto a la tipografía Fraunces. Todos heredan el
 * color del texto (currentColor); el acento usa var(--brass).
 * ──────────────────────────────────────────────────────────────────────────────
 */

const ACCENT = "var(--brass)";

function Svg({ size = 20, className = "", children, title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
      aria-hidden={title ? undefined : "true"}
      role={title ? "img" : undefined}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}

/** Flecha larga, como las de una revista. */
export function ArrowLong({ dir = "right", ...p }) {
  return (
    <Svg {...p}>
      {dir === "left" ? (
        <path d="M22 12H3M8 6.5 2.5 12 8 17.5" />
      ) : (
        <path d="M2 12h19M16 6.5l5.5 5.5-5.5 5.5" />
      )}
    </Svg>
  );
}

/** Flecha diagonal: "abrir / ir a". */
export function ArrowOut(p) {
  return (
    <Svg {...p}>
      <path d="M6 18 18 6M8.5 6H18v9.5" />
    </Svg>
  );
}

export function Bed(p) {
  return (
    <Svg {...p}>
      <path d="M2.5 19V6M2.5 15h19v4M21.5 15v-3.5a2.5 2.5 0 0 0-2.5-2.5h-8V15" />
      <rect x="5" y="10" width="3.5" height="2.5" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Bath(p) {
  return (
    <Svg {...p}>
      <path d="M2.5 12.5h19M4 12.5v3a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-3M6 12.5V5.5a2 2 0 0 1 3.8-.9M7 19.5l-1 2M17 19.5l1 2" />
      <circle cx="11" cy="7.5" r="1.1" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

/** Área: esquinas de un plano. */
export function Area(p) {
  return (
    <Svg {...p}>
      <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
      <rect x="9.5" y="9.5" width="5" height="5" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Pin(p) {
  return (
    <Svg {...p}>
      <path d="M12 21.5s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12Z" />
      <circle cx="12" cy="9.5" r="2.2" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Phone(p) {
  return (
    <Svg {...p}>
      <path d="M5 3h4l1.8 4.5-2.3 1.6a11 11 0 0 0 6.4 6.4l1.6-2.3L21 15v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
      <circle cx="18" cy="6" r="1.4" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Mail(p) {
  return (
    <Svg {...p}>
      <rect x="2.5" y="5" width="19" height="14" />
      <path d="m2.5 5 9.5 8 9.5-8" />
      <circle cx="12" cy="13" r="1.1" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Camera(p) {
  return (
    <Svg {...p}>
      <path d="M2.5 7.5h4l2-3h7l2 3h4v12h-19z" />
      <circle cx="12" cy="13" r="3.5" />
      <circle cx="18.5" cy="10" r="0.9" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Search(p) {
  return (
    <Svg {...p}>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m15.5 15.5 6 6" />
      <circle cx="10.5" cy="10.5" r="1.3" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

/** Menú: dos líneas desiguales. */
export function Menu(p) {
  return (
    <Svg {...p}>
      <path d="M3 8.5h18M9 15.5h12" />
      <rect x="3" y="14.6" width="2.2" height="1.8" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Close(p) {
  return (
    <Svg {...p}>
      <path d="M5 5l14 14M19 5 5 19" />
    </Svg>
  );
}

/** Asistente: una chispa de cuatro puntas dentro de un marco de diálogo. */
export function Spark(p) {
  return (
    <Svg {...p}>
      <path d="M3 4h18v13H9l-5 4v-4H3z" />
      <path d="M12 7.2c.4 1.9 1.4 2.9 3.3 3.3-1.9.4-2.9 1.4-3.3 3.3-.4-1.9-1.4-2.9-3.3-3.3 1.9-.4 2.9-1.4 3.3-3.3Z" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Key(p) {
  return (
    <Svg {...p}>
      <circle cx="7.5" cy="12" r="4.5" />
      <path d="M12 12h9.5M18 12v3.5M21 12v2.5" />
      <circle cx="7.5" cy="12" r="1.2" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function House(p) {
  return (
    <Svg {...p}>
      <path d="M3 10.5 12 3l9 7.5M5 9v12h14V9" />
      <rect x="10" y="14" width="4" height="7" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function People(p) {
  return (
    <Svg {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20.5a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6a6.5 6.5 0 0 1 3.5 5.9" />
      <circle cx="9" cy="8" r="1" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Chat(p) {
  return (
    <Svg {...p}>
      <path d="M3 4h18v13H9l-5 4v-4H3z" />
      <path d="M7.5 10.5h9" />
      <rect x="7.5" y="13" width="5" height="1.3" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

/** Avión de papel: compartir. */
export function Send(p) {
  return (
    <Svg {...p}>
      <path d="M21.5 2.5 2.5 10l7 3.5 3.5 7 8.5-18ZM9.5 13.5 21.5 2.5" />
      <rect x="9" y="13" width="1.8" height="1.8" fill={ACCENT} stroke="none" />
    </Svg>
  );
}

export function Pause(p) {
  return (
    <Svg {...p}>
      <path d="M8 5v14M16 5v14" />
    </Svg>
  );
}

export function Play(p) {
  return (
    <Svg {...p}>
      <path d="M7 4.5v15L19.5 12 7 4.5Z" />
    </Svg>
  );
}

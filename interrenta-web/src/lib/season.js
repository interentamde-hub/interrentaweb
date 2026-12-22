/**
 * season.js — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Temporada de fin de año, activada SOLO por la fecha (no hay que acordarse
 * de quitarla):
 *   • "navidad"  → 1 al 31 de diciembre
 *   • "anonuevo" → 1 al 7 de enero (hasta Reyes)
 * El resto del año no hay temporada y la web se ve como siempre.
 *
 * Para revisar cada fase sin esperar la fecha:  ?temporada=navidad | anonuevo | off
 * (se recuerda en la pestaña con sessionStorage).
 * ──────────────────────────────────────────────────────────────────────────────
 */

const PARAM = "temporada";
const STORE_KEY = "ir.temporada";

/** Fase según la fecha (también se usa en el servidor). */
export function seasonForDate(now = new Date()) {
  const m = now.getMonth();
  const d = now.getDate();
  const y = now.getFullYear();
  if (m === 11) return { phase: "navidad", year: y + 1 };
  if (m === 0 && d <= 7) return { phase: "anonuevo", year: y };
  return null;
}

function forcedPhase() {
  if (typeof window === "undefined") return null;
  try {
    const q = new URLSearchParams(window.location.search).get(PARAM);
    if (q) sessionStorage.setItem(STORE_KEY, q);
    return q || sessionStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
}

function resolve() {
  const forced = forcedPhase();
  const now = new Date();
  if (forced === "off") return null;
  if (forced === "navidad") return { phase: "navidad", year: now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear() };
  if (forced === "anonuevo") return { phase: "anonuevo", year: now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear() };
  return seasonForDate(now);
}

function copyFor(s) {
  if (!s) return null;
  const { phase, year } = s;
  if (phase === "navidad") {
    return {
      phase,
      year,
      banner: `Felices fiestas`,
      bannerLong: `Estrena hogar en ${year}`,
      heroTitle: `Empieza el ${year}\nen tu nuevo hogar`,
      heroSub: "Felices fiestas · InterRenta",
      closingSub: "Felices fiestas · Oriente Antioqueño",
      preloader: "Felices fiestas",
      footerTitle: "Felices fiestas",
      footerText: `Gracias por confiar en InterRenta este año. Te deseamos una feliz Navidad y un ${year} lleno de buenos comienzos, ojalá en tu nuevo hogar.`,
    };
  }
  return {
    phase,
    year,
    banner: `Feliz ${year}`,
    bannerLong: "Este año, estrena hogar",
    heroTitle: `Este ${year},\nestrena hogar`,
    heroSub: "Feliz año nuevo · InterRenta",
    closingSub: `Feliz ${year} · Oriente Antioqueño`,
    preloader: `Feliz ${year}`,
    footerTitle: `Feliz ${year}`,
    footerText: `Gracias por confiar en InterRenta. Empezamos el ${year} con ganas de acompañarte a encontrar el hogar que buscas.`,
  };
}

/** Temporada activa en esta visita (o null). Se calcula una vez al cargar. */
export const SEASON = copyFor(resolve());

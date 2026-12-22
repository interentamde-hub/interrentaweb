/**
 * SeasonalChrome.jsx — InterRenta (temporada de fin de año)
 * ──────────────────────────────────────────────────────────────────────────────
 *   • Franja superior (solo en el inicio), sobria: saludo en Bodoni cursiva,
 *     una estrella fina y un enlace. Se recoge al bajar y se puede cerrar
 *     (se recuerda hasta la próxima temporada).
 *   • Ícono de la pestaña con estrella dorada.
 * Expone --ir-top (alto de la franja visible) para que el Navbar y el hero
 * bajen lo justo y nada quede tapado.
 * Solo se monta si hay temporada (lib/season.js) y fuera del admin.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { scrollToEl } from "../../lib/lenis";

const BANNER_H = 38;

function Star() {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0 C12.6 7.6 16.4 11.4 24 12 C16.4 12.6 12.6 16.4 12 24 C11.4 16.4 7.6 12.6 0 12 C7.6 11.4 11.4 7.6 12 0Z" fill="currentColor" />
    </svg>
  );
}

function dismissKey(season) {
  return `ir.franja.${season.phase}.${season.year}`;
}

export default function SeasonalChrome({ season }) {
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(dismissKey(season)) === "1"; } catch { return false; }
  });
  const [scrolledAway, setScrolledAway] = useState(false);
  // Solo en el inicio: las demás páginas tienen elementos pegados arriba.
  const open = pathname === "/" && !dismissed && !scrolledAway;

  useEffect(() => {
    const onScroll = () => setScrolledAway(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--ir-top", open ? `${BANNER_H}px` : "0px");
  }, [open]);

  useEffect(() => () => document.documentElement.style.removeProperty("--ir-top"), []);

  // Ícono de pestaña de temporada
  useEffect(() => {
    const links = [...document.querySelectorAll('link[rel="icon"]')];
    const prev = links.map((l) => l.href);
    links.forEach((l) => { l.href = "/icons/favicon-fiestas.png"; l.type = "image/png"; });
    return () => links.forEach((l, i) => { l.href = prev[i]; });
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(dismissKey(season), "1"); } catch { /* modo privado */ }
  };

  return (
    <div
      role="region"
      aria-label="Saludo de temporada"
      className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center"
      style={{
        height: BANNER_H,
        transform: open ? "translateY(0)" : "translateY(-100%)",
        transition: "transform 0.4s cubic-bezier(.22,1,.36,1)",
        background: "var(--ivory)",
        color: "var(--ink-text)",
      }}
    >
      <p className="flex items-center gap-3 truncate px-12 text-[12.5px]">
        <span style={{ color: "var(--brass-deep)" }}><Star /></span>
        <span className="ir-display text-[16px] italic" style={{ color: "var(--ink-text)" }}>
          {season.banner}
        </span>
        <span className="hidden h-3 w-px sm:inline-block" style={{ background: "var(--ink-line)" }} />
        <span className="hidden sm:inline" style={{ color: "var(--ink-muted)" }}>{season.bannerLong}</span>
        <button
          type="button"
          onClick={() => scrollToEl("#propiedades")}
          data-cursor="hover"
          className="ir-link ml-1 cursor-pointer font-semibold"
          style={{ color: "var(--brass-deep)" }}
        >
          Ver propiedades
        </button>
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Cerrar saludo"
        data-cursor="hover"
        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full"
        style={{ color: "var(--ink-muted)" }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}

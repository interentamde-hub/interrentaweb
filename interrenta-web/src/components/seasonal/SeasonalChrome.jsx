/**
 * SeasonalChrome.jsx — InterRenta (temporada de fin de año)
 * ──────────────────────────────────────────────────────────────────────────────
 *   • Franja superior (solo en el inicio) con el saludo y un enlace a las propiedades. Se recoge
 *     al bajar por la página y se puede cerrar (se recuerda hasta la próxima
 *     temporada).
 *   • Guirnalda de luces doradas que titilan, colgada del borde superior.
 *   • Ícono de la pestaña con estrella dorada.
 * Expone --ir-top (alto de la franja visible) para que el Navbar y el hero
 * bajen lo justo y nada quede tapado.
 * Solo se monta si hay temporada (lib/season.js) y fuera del admin.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { scrollToEl } from "../../lib/lenis";

const BANNER_H = 36;

// Un tramo de 120 px: cable en curva + 3 bombillos (A = dos, B = uno, titilan alternados)
const WIRE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='22'%3E%3Cpath d='M0 2 Q60 18 120 2' fill='none' stroke='%23866a2c' stroke-width='1'/%3E%3C/svg%3E\")";
const BULBS_A =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='22'%3E%3Crect x='28.6' y='7.2' width='2.8' height='2' fill='%23866a2c'/%3E%3Cellipse cx='30' cy='12.4' rx='2.4' ry='3.4' fill='%23ffe9b0'/%3E%3Crect x='88.6' y='7.2' width='2.8' height='2' fill='%23866a2c'/%3E%3Cellipse cx='90' cy='12.4' rx='2.4' ry='3.4' fill='%23f5c451'/%3E%3C/svg%3E\")";
const BULBS_B =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='22'%3E%3Crect x='58.6' y='9.2' width='2.8' height='2' fill='%23866a2c'/%3E%3Cellipse cx='60' cy='14.4' rx='2.4' ry='3.4' fill='%23ffd87a'/%3E%3C/svg%3E\")";

function dismissKey(season) {
  return `ir.franja.${season.phase}.${season.year}`;
}

export default function SeasonalChrome({ season }) {
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(dismissKey(season)) === "1"; } catch { return false; }
  });
  const [scrolledAway, setScrolledAway] = useState(false);
  // La franja va solo en el inicio: las demás páginas tienen elementos
  // pegados arriba (ruta, "Más fotos") que quedarían tapados.
  const open = pathname === "/" && !dismissed && !scrolledAway;

  // La franja se recoge al bajar y vuelve arriba del todo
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

  const goToProperties = () => scrollToEl("#propiedades");

  return (
    <>
      <div
        role="region"
        aria-label="Saludo de temporada"
        className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center"
        style={{
          height: BANNER_H,
          transform: open ? "translateY(0)" : "translateY(-100%)",
          transition: "transform 0.35s ease",
          background: "linear-gradient(90deg, #0b0b0b 0%, #1a1408 50%, #0b0b0b 100%)",
          borderBottom: "1px solid rgba(236,179,55,0.28)",
          fontFamily: "'Inter', sans-serif",
        }}
      >
        <p className="flex items-center gap-2 text-[12.5px] sm:text-[13px] text-[#e9dcc0] px-10 truncate">
          <span aria-hidden="true" className="text-[#ecb337]">✦</span>
          <span className="font-semibold text-[#f5d170]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 15, letterSpacing: "0.02em" }}>
            {season.banner}
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#ecb337]/60">·</span>
          <span className="hidden sm:inline">{season.bannerLong}</span>
          <button
            type="button"
            onClick={goToProperties}
            data-cursor="hover"
            className="ml-1 underline decoration-[#ecb337]/50 underline-offset-4 hover:text-[#f5d170]"
          >
            Ver propiedades
          </button>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Cerrar saludo"
          data-cursor="hover"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-[#9aa0ad] hover:text-white"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>

      {/* Guirnalda: debajo de la franja (o arriba del todo si está recogida) */}
      <div
        aria-hidden="true"
        // En escritorio no hay barra fija: al bajar se desvanece para no
        // quedar colgada sobre el contenido. En móvil sigue en la barra.
        className={`fixed inset-x-0 z-[61] pointer-events-none transition-opacity duration-300 ${scrolledAway ? "lg:opacity-0" : ""}`}
        style={{ top: "var(--ir-top, 0px)", height: 22, transition: "top 0.35s ease, opacity 0.3s ease" }}
      >
        <div className="absolute inset-0" style={{ backgroundImage: WIRE, backgroundRepeat: "repeat-x" }} />
        <div
          className="absolute inset-0 ir-twinkle"
          style={{ backgroundImage: BULBS_A, backgroundRepeat: "repeat-x", filter: "drop-shadow(0 0 3px rgba(255,205,100,0.95))" }}
        />
        <div
          className="absolute inset-0 ir-twinkle ir-twinkle-alt"
          style={{ backgroundImage: BULBS_B, backgroundRepeat: "repeat-x", filter: "drop-shadow(0 0 3px rgba(255,205,100,0.95))" }}
        />
      </div>
    </>
  );
}

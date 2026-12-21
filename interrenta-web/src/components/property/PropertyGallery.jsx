/**
 * PropertyGallery.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Galería de la página de la propiedad:
 *   • Móvil: carrusel que se pasa con el dedo (scroll-snap nativo, fluido).
 *   • Desktop: mosaico (una grande + cuatro pequeñas), estilo portales premium.
 *   • Al tocar cualquier foto: visor a pantalla completa con deslizar, flechas,
 *     teclado (← → Esc) y contador.
 * Sin librerías: scroll-snap del navegador para el gesto de deslizar.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useCallback, useEffect, useRef, useState } from "react";

const SANS = "'Inter', sans-serif";
const SERIF = "'Cormorant Garamond', Georgia, serif";
const GOLD = "#ecb337";

function Chevron({ dir }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "left" ? <path d="m15 18-6-6 6-6" /> : <path d="m9 18 6-6-6-6" />}
    </svg>
  );
}

/** Índice de la diapositiva visible en un carrusel horizontal con scroll-snap. */
function useSnapIndex(ref) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setIndex(Math.round(el.scrollLeft / el.clientWidth)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
    };
  }, [ref]);
  return index;
}

function scrollToSlide(el, i, smooth = true) {
  if (!el) return;
  el.scrollTo({ left: i * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
}

// ── Visor a pantalla completa ────────────────────────────────────────────────
function Lightbox({ photos, start, alt, onClose }) {
  const track = useRef(null);
  const index = useSnapIndex(track);

  useEffect(() => {
    scrollToSlide(track.current, start, false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [start]);

  const go = useCallback((delta) => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth) + delta;
    scrollToSlide(el, Math.max(0, Math.min(photos.length - 1, i)));
  }, [photos.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fotos de la propiedad"
      data-lenis-prevent
      className="fixed inset-0 z-[100] flex flex-col"
      style={{ backgroundColor: "rgba(10,10,10,0.97)" }}
    >
      <div
        className="flex items-center justify-between px-4 sm:px-6 h-14 shrink-0"
        style={{ paddingTop: "env(safe-area-inset-top)", color: "#e2e2e2", fontFamily: SANS }}
      >
        <span className="text-sm tabular-nums">{index + 1} / {photos.length}</span>
        <button
          type="button"
          onClick={onClose}
          data-cursor="hover"
          aria-label="Cerrar"
          className="w-11 h-11 -mr-2 flex items-center justify-center rounded-full hover:bg-white/10"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>

      <div className="relative flex-1 min-h-0">
        <div
          ref={track}
          className="h-full flex overflow-x-auto snap-x snap-mandatory scrollbar-hide overscroll-contain"
        >
          {photos.map((src, i) => (
            <div key={src} className="w-full h-full shrink-0 snap-center flex items-center justify-center p-2 sm:p-8">
              <img
                src={src}
                alt={`${alt} – foto ${i + 1}`}
                loading={Math.abs(i - start) <= 1 ? "eager" : "lazy"}
                decoding="async"
                className="max-w-full max-h-full object-contain select-none"
                draggable="false"
              />
            </div>
          ))}
        </div>

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={index === 0}
              data-cursor="hover"
              aria-label="Foto anterior"
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full items-center justify-center disabled:opacity-0 transition-opacity"
              style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "#fff" }}
            >
              <Chevron dir="left" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={index === photos.length - 1}
              data-cursor="hover"
              aria-label="Foto siguiente"
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full items-center justify-center disabled:opacity-0 transition-opacity"
              style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "#fff" }}
            >
              <Chevron dir="right" />
            </button>
          </>
        )}
      </div>

      {/* Miniaturas (desktop) */}
      {photos.length > 1 && (
        <div className="hidden sm:flex gap-2 justify-center px-6 py-4 overflow-x-auto scrollbar-hide shrink-0">
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => scrollToSlide(track.current, i)}
              data-cursor="hover"
              aria-label={`Ver foto ${i + 1}`}
              className="w-16 h-12 rounded-md overflow-hidden shrink-0 transition-opacity"
              style={{ opacity: i === index ? 1 : 0.45, outline: i === index ? `2px solid ${GOLD}` : "none" }}
            >
              <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <div style={{ height: "env(safe-area-inset-bottom)" }} />
    </div>
  );
}

// ── Galería en la página ─────────────────────────────────────────────────────
export default function PropertyGallery({ photos, alt }) {
  const [open, setOpen] = useState(null); // índice abierto en el visor
  const strip = useRef(null);
  const index = useSnapIndex(strip);

  if (!photos || photos.length < 2) return null;
  const extra = photos.length - 5;

  return (
    <section aria-label="Galería de fotos">
      <div className="flex items-end justify-between gap-4 mb-4">
        <h2 className="text-2xl sm:text-3xl" style={{ color: "#e2e2e2", fontFamily: SERIF, fontWeight: 400 }}>
          Galería
        </h2>
        <button
          type="button"
          onClick={() => setOpen(0)}
          data-cursor="hover"
          className="text-sm font-medium hover:underline"
          style={{ color: GOLD, fontFamily: SANS }}
        >
          Ver las {photos.length} fotos
        </button>
      </div>

      {/* Móvil: carrusel con el dedo */}
      <div className="sm:hidden relative -mx-4">
        <div ref={strip} className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide">
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setOpen(i)}
              className="w-full shrink-0 snap-center px-4"
              aria-label={`Abrir foto ${i + 1}`}
            >
              <img
                src={src}
                alt={`${alt} – foto ${i + 1}`}
                loading={i < 2 ? "eager" : "lazy"}
                decoding="async"
                className="w-full aspect-[4/3] object-cover rounded-2xl"
              />
            </button>
          ))}
        </div>
        <span
          className="absolute bottom-3 right-7 px-2.5 py-1 rounded-full text-xs tabular-nums"
          style={{ backgroundColor: "rgba(0,0,0,0.6)", color: "#fff", fontFamily: SANS }}
        >
          {index + 1} / {photos.length}
        </span>
      </div>

      {/* Desktop: mosaico (1 grande + 4) desde 5 fotos; con menos, una fila */}
      <div
        className={`hidden sm:grid gap-2 rounded-3xl overflow-hidden ${
          photos.length >= 5 ? "grid-cols-4 grid-rows-2 h-[460px]" : "h-[360px]"
        }`}
        style={photos.length < 5 ? { gridTemplateColumns: `repeat(${photos.length}, minmax(0, 1fr))` } : undefined}
      >
        {photos.slice(0, 5).map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setOpen(i)}
            data-cursor="hover"
            aria-label={`Abrir foto ${i + 1}`}
            className={`relative overflow-hidden group ${i === 0 && photos.length >= 5 ? "col-span-2 row-span-2" : ""}`}
          >
            <img
              src={src}
              alt={`${alt} – foto ${i + 1}`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {i === 4 && extra > 0 && (
              <span
                className="absolute inset-0 flex items-center justify-center text-lg font-semibold"
                style={{ backgroundColor: "rgba(0,0,0,0.55)", color: "#fff", fontFamily: SANS }}
              >
                +{extra} fotos
              </span>
            )}
          </button>
        ))}
      </div>

      {open !== null && <Lightbox photos={photos} start={open} alt={alt} onClose={() => setOpen(null)} />}
    </section>
  );
}

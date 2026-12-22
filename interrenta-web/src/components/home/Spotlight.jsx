/**
 * Spotlight.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * "En vitrina": las fichas de los inmuebles destacados colgadas como en el
 * escaparate de una inmobiliaria. Cada ficha es una foto con su rótulo
 * impreso en papel marfil (código, título, precio) y una pinza de latón.
 *   • La ficha del centro está al frente; las vecinas se asoman a los lados.
 *   • Avanza sola mientras está en pantalla (la línea dorada marca el tiempo)
 *     y en la ficha del frente se suceden sus fotos.
 *   • Deslizar, flechas, teclado o tocar una vecina para traerla al frente.
 *   • Se pausa al pasar el mouse o mantener presionado.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useInView, useReducedMotion } from "framer-motion";
import { WhatsAppIcon } from "../ui/BrandIcons";
import { Bed, Bath, Area, Pin, ArrowLong } from "../ui/Icons";
import { whatsappUrl } from "../../lib/contact";
import Reveal from "./Reveal";

const SLIDE_MS = 6500;
const MAX_ITEMS = 6;
const MAX_PHOTOS = 4;
const EASE = [0.22, 1, 0.36, 1];

function nice(s) {
  if (!s) return "";
  const t = String(s).trim();
  if (t !== t.toUpperCase()) return t.charAt(0).toUpperCase() + t.slice(1);
  return t.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

const money = (n) => (n ? `$${Number(n).toLocaleString("es-CO")}` : "Consultar");
const two = (n) => String(n).padStart(2, "0");
const photosOf = (p) => [...new Set([p.cover_url, ...(p.gallery || [])].filter(Boolean))].slice(0, MAX_PHOTOS);

/** Posición en el anillo: 0 = al frente, ±1 vecinas, ±2 al fondo. */
function ringOffset(i, active, n) {
  let d = (i - active) % n;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

/** La ficha impresa. */
function Ficha({ p, photo, front, photoIndex, photoCount }) {
  const isRent = p.contract_type === "arriendo";
  const place = [nice(p.subsector), nice(p.sector)].filter(Boolean).join(", ");
  const facts = [
    p.bedrooms && { Icon: Bed, text: `${p.bedrooms}` },
    p.bathrooms && { Icon: Bath, text: `${p.bathrooms}` },
    p.area && { Icon: Area, text: `${p.area} m²` },
  ].filter(Boolean);

  return (
    <div className="relative">
      {/* Pinza de latón */}
      <span aria-hidden="true" className="absolute -top-3 left-1/2 z-10 h-6 w-12 -translate-x-1/2 rounded-[3px]" style={{ background: "linear-gradient(180deg, #e3c88e, #a88442 60%, #7d6130)", boxShadow: "0 3px 6px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,245,220,0.6)" }}>
        <span className="absolute inset-x-2 top-1/2 h-px" style={{ background: "rgba(60,40,10,0.45)" }} />
      </span>

      <div className="overflow-hidden rounded-[3px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.85)]" style={{ background: "#f6f1e6" }}>
        {/* Foto */}
        <div className="relative aspect-[4/5] overflow-hidden bg-black">
          <AnimatePresence initial={false}>
            <motion.img
              key={photo}
              src={photo}
              alt={front ? `${p.title} – foto ${photoIndex + 1}` : ""}
              draggable={false}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full select-none object-cover"
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: front ? 1.09 : 1.02 }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 0.7 }, scale: { duration: SLIDE_MS / 1000, ease: "linear" } }}
            />
          </AnimatePresence>
          <span
            className="absolute left-3 top-3 rounded-[2px] px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.18em]"
            style={{ background: isRent ? "var(--ivory)" : "var(--brass)", color: "var(--ink)" }}
          >
            {isRent ? "Arriendo" : "Venta"}
          </span>
          {front && photoCount > 1 && (
            <span className="ir-num absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[0.75rem] text-white/90 backdrop-blur-sm">
              {photoIndex + 1}/{photoCount}
            </span>
          )}
        </div>

        {/* Rótulo impreso */}
        <div className="ir-on-ivory relative px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5">
          <div aria-hidden="true" className="pointer-events-none absolute inset-1.5 border" style={{ borderColor: "rgba(138,106,47,0.22)" }} />
          <p className="flex items-center justify-between gap-3 text-[0.66rem] font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--brass-deep)" }}>
            <span className="truncate">{nice(p.property_type) || "Inmueble"} · {nice(p.sector) || "Antioquia"}</span>
            <span className="ir-num flex-shrink-0 tracking-normal">{p.code}</span>
          </p>
          <h3 className="ir-display mt-2 line-clamp-2 h-[2.4em] overflow-hidden text-[1.18rem] leading-[1.2] sm:text-[1.3rem]" style={{ color: "var(--ink-text)" }}>
            {p.title}
          </h3>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1.5 border-t pt-3" style={{ borderColor: "rgba(19,18,16,0.12)" }}>
            <p className="leading-none">
              <span className="ir-num text-[1.35rem] sm:text-[1.5rem]" style={{ color: "var(--ink-text)" }}>{money(p.price)}</span>
              {isRent && p.price ? <span className="ml-1 text-[0.75rem]" style={{ color: "var(--ink-muted)" }}>/mes</span> : null}
            </p>
            {facts.length > 0 && (
              <p className="flex gap-2.5 whitespace-nowrap text-[0.78rem]" style={{ color: "var(--ink-muted)" }}>
                {facts.map(({ Icon, text }) => (
                  <span key={text} className="inline-flex items-center gap-1"><Icon size={14} /> {text}</span>
                ))}
              </p>
            )}
          </div>
          {place && <span className="sr-only">{place}</span>}
        </div>
      </div>
    </div>
  );
}

export default function Spotlight({ properties }) {
  const items = useMemo(
    () =>
      properties
        .filter((p) => p.cover_url && (p.status || "disponible") === "disponible")
        .sort((a, b) => (b.gallery?.length || 0) - (a.gallery?.length || 0) || (b.price || 0) - (a.price || 0))
        .slice(0, MAX_ITEMS)
        .map((p) => ({ p, photos: photosOf(p) })),
    [properties],
  );

  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [photo, setPhoto] = useState(0);
  const [hover, setHover] = useState(false);
  const [held, setHeld] = useState(false);
  const press = useRef(null);
  const swiped = useRef(false);

  const n = items.length;
  const a = Math.min(active, Math.max(0, n - 1));
  const current = items[a];
  const running = inView && !hover && !held && !reduce && n > 1;

  const go = useCallback((i) => {
    if (!n) return;
    setActive(((i % n) + n) % n);
    setPhoto(0);
  }, [n]);

  // Fotos de la ficha del frente: reparten el tiempo de la diapositiva.
  const photoCount = current?.photos.length || 1;
  useEffect(() => {
    if (!running || photoCount < 2) return;
    const t = setTimeout(() => setPhoto((f) => Math.min(f + 1, photoCount - 1)), SLIDE_MS / photoCount);
    return () => clearTimeout(t);
  }, [running, photo, photoCount, a]);

  // Precarga de la siguiente ficha.
  useEffect(() => {
    const next = items[(a + 1) % (n || 1)];
    next?.photos.forEach((src) => { const img = new Image(); img.src = src; });
  }, [a, items, n]);

  if (!current) return null;
  const p = current.p;

  const onPointerDown = (e) => {
    swiped.current = false;
    press.current = { x: e.clientX, y: e.clientY, timer: setTimeout(() => setHeld(true), 250) };
  };
  const onPointerUp = (e) => {
    const st = press.current;
    press.current = null;
    setHeld(false);
    if (!st) return;
    clearTimeout(st.timer);
    const dx = e.clientX - st.x;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - st.y)) {
      swiped.current = true;
      go(a + (dx < 0 ? 1 : -1));
    }
  };
  const onPointerCancel = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
    setHeld(false);
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(a + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(a - 1); }
  };

  const arrow = (dir) => (
    <button
      type="button"
      onClick={() => go(a + (dir === "left" ? -1 : 1))}
      aria-label={dir === "left" ? "Ficha anterior" : "Ficha siguiente"}
      data-cursor="hover"
      className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-white transition-colors duration-300 hover:border-[var(--brass)] hover:bg-[var(--brass)] hover:text-[var(--ink)]"
    >
      <ArrowLong dir={dir} size={19} />
    </button>
  );

  return (
    <section
      ref={ref}
      aria-label="Inmuebles destacados en vitrina"
      aria-roledescription="carrusel"
      className="relative overflow-hidden py-20 sm:py-28"
      style={{ background: "var(--ink)" }}
    >
      {/* Ambiente: la foto del frente, desenfocada, tiñe la vitrina */}
      <AnimatePresence initial={false}>
        <motion.div
          key={`bg-${p.id}`}
          aria-hidden="true"
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.35 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4 }}
          style={{ backgroundImage: `url(${p.cover_url})`, backgroundSize: "cover", backgroundPosition: "center", filter: "blur(80px) saturate(1.15)", scale: 1.3 }}
        />
      </AnimatePresence>
      <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(14,13,11,0.25), rgba(14,13,11,0.95) 75%)" }} />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Reveal><span className="ir-eyebrow" style={{ color: "var(--brass-light)" }}>En vitrina</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-6 text-[2.5rem] text-white sm:text-6xl">
                Las fichas <em>destacadas</em>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-[0.98rem] leading-relaxed text-white/65">
              Como en el escaparate: pasa las fichas, mira las fotos y agenda la visita del que te guste.
            </p>
          </Reveal>
        </div>
      </div>

      {/* Escaparate */}
      <div
        className="relative mt-14 touch-pan-y select-none outline-none sm:mt-16"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; } }}
        aria-label={`Ficha ${a + 1} de ${n}: ${p.title}`}
      >
        {/* Barra del escaparate */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(201,164,92,0.5), transparent)" }} />

        {/* Ficha fantasma: da la altura al escaparate */}
        <div aria-hidden="true" className="invisible mx-auto w-[min(76vw,20rem)] pt-6 sm:w-[21rem] lg:w-[23rem]">
          <div className="aspect-[4/5]" />
          <div className="h-[9.6rem] sm:h-[10.2rem]" />
        </div>

        {items.map(({ p: q, photos }, i) => {
          const off = ringOffset(i, a, n);
          const front = off === 0;
          const far = Math.abs(off) > 2;
          return (
            <motion.div
              key={q.id}
              className="absolute left-1/2 top-6 w-[min(76vw,20rem)] -translate-x-1/2 sm:w-[21rem] lg:w-[23rem]"
              initial={false}
              animate={{
                x: `${off * 96}%`,
                scale: front ? 1 : Math.abs(off) === 1 ? 0.86 : 0.74,
                rotate: reduce ? 0 : front ? 0 : off * 1.6,
                opacity: far ? 0 : front ? 1 : Math.abs(off) === 1 ? 0.55 : 0.25,
                y: front ? 0 : 18,
              }}
              transition={{ duration: reduce ? 0 : 0.8, ease: EASE }}
              style={{ zIndex: 10 - Math.abs(off), pointerEvents: far ? "none" : "auto" }}
            >
              {front ? (
                <Link to={`/propiedades/${q.code}`} data-cursor="hover" aria-label={`Ver ${q.title}`} draggable={false} className="block">
                  <Ficha p={q} photo={photos[Math.min(photo, photos.length - 1)]} front photoIndex={Math.min(photo, photos.length - 1)} photoCount={photos.length} />
                </Link>
              ) : (
                <button type="button" onClick={() => go(i)} tabIndex={-1} aria-label={`Traer al frente: ${q.title}`} data-cursor="hover" className="block w-full text-left">
                  <Ficha p={q} photo={photos[0]} />
                </button>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Mando: flechas, contador, tiempo y acciones */}
      <div className="relative mx-auto mt-12 max-w-3xl px-5 sm:px-8">
        <div className="flex items-center justify-between gap-6">
          {n > 1 ? arrow("left") : <span />}
          <div className="flex-1">
            <p className="ir-num text-center text-[1.05rem] text-white">
              {two(a + 1)} <span className="text-white/40">/ {two(n)}</span>
            </p>
            <span className="relative mt-3 block h-px w-full overflow-hidden bg-white/20">
              <span
                key={`t-${a}`}
                className="absolute inset-y-0 left-0 block"
                onAnimationEnd={() => go(a + 1)}
                style={{
                  background: "var(--brass)",
                  width: reduce || n < 2 ? "100%" : "0%",
                  animation: reduce || n < 2 ? "none" : `irGrow ${SLIDE_MS}ms linear forwards`,
                  animationPlayState: running ? "running" : "paused",
                }}
              />
            </span>
          </div>
          {n > 1 ? arrow("right") : <span />}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-8 flex flex-col items-center gap-5 text-center"
          >
            {(p.subsector || p.sector) && (
              <p className="flex items-center gap-2 text-[0.95rem] text-white/75">
                <Pin size={17} /> {[nice(p.subsector), nice(p.sector)].filter(Boolean).join(", ")}
              </p>
            )}
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                to={`/propiedades/${p.code}`}
                data-cursor="hover"
                className="group inline-flex h-13 items-center justify-center gap-3 rounded-full px-7 py-3.5 font-semibold transition-colors duration-300 hover:bg-[var(--brass-light)]"
                style={{ background: "var(--brass)", color: "var(--ink)" }}
              >
                Ver el inmueble
                <ArrowLong size={19} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <a
                href={whatsappUrl(`Hola Iván, me interesa la propiedad ${p.code}: ${p.title}. ¿Podemos agendar una visita?`)}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="hover"
                className="inline-flex items-center justify-center gap-2.5 rounded-full border border-white/30 px-6 py-3.5 font-medium text-white transition-colors duration-300 hover:border-[var(--brass)] hover:text-[var(--brass-light)]"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                Agendar visita
              </a>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

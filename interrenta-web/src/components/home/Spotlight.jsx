/**
 * Spotlight.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * "En vitrina" como historias: cada inmueble destacado es una historia y
 * cada foto suya un cuadro.
 *   • Fila de burbujas arriba (anillo dorado = aún no vista).
 *   • Visor vertical 9:16 con barras de progreso por foto; en escritorio
 *     se ven las historias vecinas a los lados.
 *   • Toque a la derecha avanza, a la izquierda retrocede, mantener
 *     presionado pausa y deslizar cambia de inmueble. Flechas del teclado.
 *   • Abajo, como respuesta a la historia: "Enviar mensaje a Iván" (WhatsApp)
 *     y compartir.
 * El progreso es una animación CSS: al pausarla se congela y al terminar
 * avanza (sin temporizadores que se desincronicen).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useInView, useReducedMotion } from "framer-motion";
import { WhatsAppIcon } from "../ui/BrandIcons";
import { Bed, Bath, Area, Pin, ArrowLong, ArrowOut, Send, Pause, Play } from "../ui/Icons";
import { whatsappUrl } from "../../lib/contact";
import Reveal from "./Reveal";

const FRAME_MS = 5200;
const MAX_STORIES = 6;
const MAX_FRAMES = 4;
const HOLD_MS = 220;

function nice(s) {
  if (!s) return "";
  const t = String(s).trim();
  if (t !== t.toUpperCase()) return t.charAt(0).toUpperCase() + t.slice(1);
  return t.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

const money = (n) => (n ? `$${Number(n).toLocaleString("es-CO")}` : "Consultar");
const photosOf = (p) => [...new Set([p.cover_url, ...(p.gallery || [])].filter(Boolean))].slice(0, MAX_FRAMES);

/** Burbuja redonda con anillo: dorado si no se ha visto. */
function Bubble({ p, active, seen, onClick, i }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-cursor="hover"
      aria-label={`Ver historia ${i + 1}: ${p.title}`}
      aria-current={active || undefined}
      className="group flex w-[4.6rem] flex-shrink-0 flex-col items-center gap-2 sm:w-[5.4rem]"
    >
      <span
        className={`block rounded-full p-[2.5px] transition-transform duration-300 group-hover:scale-105 ${active ? "scale-105" : ""}`}
        style={{
          background: seen && !active
            ? "rgba(255,255,255,0.22)"
            : "conic-gradient(from 210deg, var(--brass-deep), var(--brass-light), var(--brass), var(--brass-deep))",
        }}
      >
        <span className="block rounded-full p-[2.5px]" style={{ background: "var(--ink)" }}>
          <img
            src={p.cover_url}
            alt=""
            loading="lazy"
            decoding="async"
            className="block h-[3.6rem] w-[3.6rem] rounded-full object-cover sm:h-[4.3rem] sm:w-[4.3rem]"
          />
        </span>
      </span>
      <span className={`w-full truncate text-center text-[0.78rem] ${active ? "text-white" : "text-white/60"}`}>
        {nice(p.sector) || p.code}
      </span>
    </button>
  );
}

/** Historia vecina (solo escritorio): portada atenuada que se puede abrir. */
function SideStory({ p, onClick, side }) {
  if (!p) return <div className="hidden w-[14rem] flex-shrink-0 xl:block" />;
  return (
    <button
      type="button"
      onClick={onClick}
      data-cursor="hover"
      aria-label={`${side === "prev" ? "Historia anterior" : "Siguiente historia"}: ${p.title}`}
      className="group relative hidden aspect-[9/16] w-[14rem] flex-shrink-0 overflow-hidden rounded-[1.1rem] xl:block"
    >
      <img src={p.cover_url} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      <span className="absolute inset-0 bg-black/60 transition-colors duration-500 group-hover:bg-black/40" />
      <span className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3 px-4 text-center">
        <span className="rounded-full p-[2px]" style={{ background: "var(--brass)" }}>
          <img src={p.cover_url} alt="" className="h-14 w-14 rounded-full border-2 object-cover" style={{ borderColor: "var(--ink)" }} />
        </span>
        <span className="text-[0.95rem] font-semibold text-white">{nice(p.sector) || p.code}</span>
        <span className="text-[0.78rem] text-white/70">{p.contract_type === "arriendo" ? "En arriendo" : "En venta"}</span>
      </span>
    </button>
  );
}

export default function Spotlight({ properties }) {
  const stories = useMemo(
    () =>
      properties
        .filter((p) => p.cover_url && (p.status || "disponible") === "disponible")
        .sort((a, b) => (b.gallery?.length || 0) - (a.gallery?.length || 0) || (b.price || 0) - (a.price || 0))
        .slice(0, MAX_STORIES)
        .map((p) => ({ p, photos: photosOf(p) })),
    [properties],
  );

  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.45 });
  const reduce = useReducedMotion();
  const [pos, setPos] = useState({ s: 0, f: 0, dir: 1 });
  const [held, setHeld] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [seen, setSeen] = useState(() => new Set([0]));
  const [toast, setToast] = useState("");
  const press = useRef(null);

  const count = stories.length;
  const s = Math.min(pos.s, Math.max(0, count - 1));
  const story = stories[s];
  const frames = story?.photos.length || 1;
  const f = Math.min(pos.f, frames - 1);
  const running = inView && !held && !stopped && !reduce;

  const goStory = useCallback((next, dir) => {
    if (!count) return;
    const n = (next + count) % count;
    setPos({ s: n, f: 0, dir });
    setSeen((prev) => new Set(prev).add(n));
  }, [count]);

  const forward = useCallback(() => {
    if (f < frames - 1) setPos((q) => ({ ...q, f: f + 1 }));
    else goStory(s + 1, 1);
  }, [f, frames, s, goStory]);

  const back = useCallback(() => {
    if (f > 0) setPos((q) => ({ ...q, f: f - 1 }));
    else goStory(s - 1, -1);
  }, [f, s, goStory]);

  // Precarga la siguiente foto para que el cambio sea instantáneo.
  useEffect(() => {
    if (!story) return;
    const nextSrc = f < frames - 1 ? story.photos[f + 1] : stories[(s + 1) % count]?.photos[0];
    if (nextSrc) { const img = new Image(); img.src = nextSrc; }
  }, [story, f, frames, s, stories, count]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  if (!story) return null;
  const p = story.p;
  const isRent = p.contract_type === "arriendo";
  const place = [nice(p.subsector), nice(p.sector)].filter(Boolean).join(", ");
  const facts = [
    p.bedrooms && { Icon: Bed, text: `${p.bedrooms} hab.` },
    p.bathrooms && { Icon: Bath, text: `${p.bathrooms} baño${Number(p.bathrooms) === 1 ? "" : "s"}` },
    p.area && { Icon: Area, text: `${p.area} m²` },
  ].filter(Boolean);
  const prevStory = count > 2 ? stories[(s - 1 + count) % count].p : null;
  const nextStory = count > 1 ? stories[(s + 1) % count].p : null;

  // Toque: izquierda retrocede, derecha avanza; mantener pausa; deslizar cambia de inmueble.
  const onPointerDown = (e) => {
    press.current = { x: e.clientX, y: e.clientY, t: Date.now(), timer: setTimeout(() => setHeld(true), HOLD_MS) };
  };
  const onPointerUp = (e) => {
    const st = press.current;
    press.current = null;
    if (!st) return;
    clearTimeout(st.timer);
    setHeld(false);
    const dx = e.clientX - st.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - st.y)) {
      goStory(s + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      return;
    }
    if (Date.now() - st.t >= HOLD_MS) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (e.clientX - box.left < box.width * 0.3) back(); else forward();
  };
  const onPointerCancel = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
    setHeld(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); forward(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
    else if (e.key === " ") { e.preventDefault(); setStopped((v) => !v); }
  };

  const share = async () => {
    const url = `${window.location.origin}/propiedades/${p.code}`;
    try {
      if (navigator.share) { await navigator.share({ title: p.title, text: `${p.title} · InterRenta`, url }); return; }
      await navigator.clipboard.writeText(url);
      setToast("Enlace copiado");
    } catch { /* el usuario canceló */ }
  };

  const paused = stopped || held;

  return (
    <section
      ref={ref}
      aria-label="Inmuebles destacados en historias"
      className="relative overflow-hidden py-20 sm:px-8 sm:py-28"
      style={{ background: "var(--ink)" }}
    >
      {/* Ambiente: la foto actual, muy desenfocada, tiñe el fondo */}
      <AnimatePresence initial={false}>
        <motion.div
          key={`bg-${p.id}`}
          aria-hidden="true"
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.45 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2 }}
          style={{ backgroundImage: `url(${p.cover_url})`, backgroundSize: "cover", backgroundPosition: "center", filter: "blur(70px) saturate(1.25)", scale: 1.3 }}
        />
      </AnimatePresence>
      <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(14,13,11,0.3), rgba(14,13,11,0.94) 78%)" }} />

      <div className="relative mx-auto max-w-7xl">
        {/* Encabezado */}
        <div className="flex flex-col gap-5 px-5 sm:px-0 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Reveal><span className="ir-eyebrow" style={{ color: "var(--brass-light)" }}>En vitrina</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-6 text-[2.5rem] text-white sm:text-6xl">
                Mira los <em>destacados</em>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-[0.95rem] leading-relaxed text-white/65">
              <span className="lg:hidden">Toca a los lados para avanzar, mantén presionado para pausar y desliza para cambiar de inmueble.</span>
              <span className="hidden lg:inline">Haz clic a los lados de la historia o usa las flechas del teclado. La barra espaciadora pausa.</span>
            </p>
          </Reveal>
        </div>

        {/* Burbujas */}
        {count > 1 && (
          <div className="mt-10 flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:gap-5 sm:px-0 lg:justify-center [&::-webkit-scrollbar]:hidden">
            {stories.map(({ p: q }, i) => (
              <Bubble key={q.id} p={q} i={i} active={i === s} seen={seen.has(i)} onClick={() => goStory(i, i >= s ? 1 : -1)} />
            ))}
          </div>
        )}

        {/* Visor */}
        <div className="mt-8 flex items-center justify-center gap-6 px-3 sm:mt-10 sm:px-0 xl:gap-10">
          <SideStory p={prevStory} side="prev" onClick={() => goStory(s - 1, -1)} />

          <button
            type="button"
            onClick={back}
            aria-label="Anterior"
            data-cursor="hover"
            className="hidden h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-white/90 text-[var(--ink)] transition-transform hover:scale-105 lg:flex"
          >
            <ArrowLong dir="left" size={18} />
          </button>

          <div className="relative w-full max-w-[26rem]" style={{ perspective: "1400px" }}>
            <AnimatePresence initial={false} mode="popLayout" custom={pos.dir}>
              <motion.article
                key={p.id}
                custom={pos.dir}
                variants={{
                  enter: (d) => (reduce ? { opacity: 0 } : { opacity: 0, rotateY: d > 0 ? 50 : -50, x: d > 0 ? "30%" : "-30%", scale: 0.92 }),
                  center: { opacity: 1, rotateY: 0, x: 0, scale: 1 },
                  exit: (d) => (reduce ? { opacity: 0 } : { opacity: 0, rotateY: d > 0 ? -50 : 50, x: d > 0 ? "-30%" : "30%", scale: 0.92 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                tabIndex={0}
                onKeyDown={onKeyDown}
                aria-roledescription="historia"
                aria-label={`${p.title}, foto ${f + 1} de ${frames}`}
                className="relative mx-auto w-full overflow-hidden rounded-[1.4rem] bg-black shadow-[0_50px_120px_-30px_rgba(0,0,0,0.9)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--brass)]"
                style={{ height: "min(84svh, 46rem, calc((100vw - 1.5rem) * 16 / 9))" }}
              >
                {/* Foto del cuadro */}
                <AnimatePresence initial={false}>
                  <motion.img
                    key={story.photos[f]}
                    src={story.photos[f]}
                    alt={`${p.title} – foto ${f + 1}`}
                    draggable={false}
                    className="absolute inset-0 h-full w-full select-none object-cover"
                    initial={{ opacity: 0, scale: reduce ? 1 : 1.04 }}
                    animate={{ opacity: 1, scale: reduce ? 1 : 1.13 }}
                    exit={{ opacity: 0 }}
                    transition={{ opacity: { duration: 0.5 }, scale: { duration: FRAME_MS / 1000 + 1, ease: "linear" } }}
                  />
                </AnimatePresence>
                <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 20%, transparent 40%, rgba(0,0,0,0.93) 100%)" }} />

                {/* Zona táctil (debajo de los botones) */}
                <div
                  className="absolute inset-0 cursor-pointer touch-pan-y select-none"
                  onPointerDown={onPointerDown}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerCancel}
                  onPointerLeave={onPointerCancel}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-hidden="true"
                />

                {/* Barras de progreso */}
                <div className="pointer-events-none absolute inset-x-3 top-3 flex gap-1">
                  {story.photos.map((src, i) => (
                    <span key={src} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                      <span
                        key={i === f ? `on-${s}-${f}` : "x"}
                        className="absolute inset-y-0 left-0 block rounded-full bg-white"
                        onAnimationEnd={i === f ? forward : undefined}
                        style={{
                          width: i < f || (i === f && reduce) ? "100%" : "0%",
                          animation: i === f && !reduce ? `irGrow ${FRAME_MS}ms linear forwards` : "none",
                          animationPlayState: running ? "running" : "paused",
                        }}
                      />
                    </span>
                  ))}
                </div>

                {/* Cabecera de la historia */}
                <div className="pointer-events-none absolute inset-x-3 top-7 flex items-center gap-2.5">
                  <img src="/icons/icon-192.png" alt="" className="h-9 w-9 rounded-full border border-white/40 bg-white object-contain p-0.5" />
                  <p className="min-w-0 flex-1 truncate text-[0.88rem] leading-tight text-white">
                    <span className="font-semibold">interrenta</span>
                    <span className="text-white/70"> · {nice(p.sector) || "Antioquia"}</span>
                    <span className="block text-[0.72rem] text-white/60">Destacado · {s + 1} de {count}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setStopped((v) => !v)}
                    aria-label={paused ? "Reanudar" : "Pausar"}
                    className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
                  >
                    {paused ? <Play size={17} /> : <Pause size={17} />}
                  </button>
                </div>

                {/* Información + acciones */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-4 sm:px-5 sm:pb-5">
                  <span
                    className="inline-block rounded-full px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em]"
                    style={{ background: "var(--brass)", color: "var(--ink)" }}
                  >
                    {isRent ? "En arriendo" : "En venta"} · {nice(p.property_type) || "Inmueble"}
                  </span>
                  <h3 className="ir-display mt-3 line-clamp-2 text-[1.7rem] leading-[1.05] text-white sm:text-[1.95rem]">{p.title}</h3>
                  {place && (
                    <p className="mt-2 flex items-center gap-1.5 text-[0.9rem] text-white/85"><Pin size={16} /> <span className="truncate">{place}</span></p>
                  )}
                  <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
                    <p className="leading-none">
                      <span className="ir-num text-[1.65rem]" style={{ color: "var(--brass-light)" }}>{money(p.price)}</span>
                      {isRent && p.price ? <span className="ml-1 text-[0.85rem] text-white/60">/ mes</span> : null}
                    </p>
                    {facts.length > 0 && (
                      <p className="flex flex-wrap gap-x-3.5 text-[0.82rem] text-white/80">
                        {facts.map(({ Icon, text }) => (
                          <span key={text} className="inline-flex items-center gap-1.5"><Icon size={15} /> {text}</span>
                        ))}
                      </p>
                    )}
                  </div>

                  {/* "Sticker" de enlace */}
                  <Link
                    to={`/propiedades/${p.code}`}
                    data-cursor="hover"
                    className="pointer-events-auto mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[0.9rem] font-semibold shadow-lg transition-transform duration-300 hover:-translate-y-0.5"
                    style={{ color: "var(--ink)" }}
                  >
                    <ArrowOut size={16} /> Ver el inmueble
                  </Link>

                  {/* Respuesta a la historia */}
                  <div className="pointer-events-auto mt-4 flex items-center gap-2">
                    <a
                      href={whatsappUrl(`Hola Iván, vi en la web la propiedad ${p.code}: ${p.title}. ¿Podemos agendar una visita?`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="hover"
                      className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-white/45 px-4 text-[0.88rem] text-white/85 transition-colors duration-300 hover:border-white hover:bg-white/10"
                    >
                      <WhatsAppIcon className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">Enviar mensaje a Iván…</span>
                    </a>
                    <button
                      type="button"
                      onClick={share}
                      aria-label="Compartir"
                      data-cursor="hover"
                      className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
                    >
                      <Send size={21} />
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {toast && (
                    <motion.span
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-max rounded-full bg-black/75 px-4 py-2 text-sm text-white"
                    >
                      {toast}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.article>
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={forward}
            aria-label="Siguiente"
            data-cursor="hover"
            className="hidden h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-white/90 text-[var(--ink)] transition-transform hover:scale-105 lg:flex"
          >
            <ArrowLong size={18} />
          </button>

          <SideStory p={nextStory} side="next" onClick={() => goStory(s + 1, 1)} />
        </div>
      </div>
    </section>
  );
}

/**
 * Spotlight.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * "En vitrina": los inmuebles destacados a pantalla completa, como la
 * portada de una revista que cambia sola.
 *   • Elige hasta 4 disponibles con foto (los de más fotos y mayor valor).
 *   • Cada uno entra con un acercamiento lento (Ken Burns) y fundido.
 *   • Avanza cada 7 s mientras está en pantalla; se pausa al pasar el mouse.
 *   • Índice abajo con barras de progreso: se puede saltar a cualquiera.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useInView, useReducedMotion } from "framer-motion";
import { WhatsAppIcon } from "../ui/BrandIcons";
import { Bed, Bath, Area, Pin, ArrowLong } from "../ui/Icons";
import { whatsappUrl } from "../../lib/contact";

const DURATION = 7000;

function nice(s) {
  if (!s) return "";
  const t = String(s).trim();
  if (t !== t.toUpperCase()) return t.charAt(0).toUpperCase() + t.slice(1);
  return t.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

const money = (n) => (n ? `$${Number(n).toLocaleString("es-CO")}` : "Consultar");

export default function Spotlight({ properties }) {
  const picks = useMemo(
    () =>
      properties
        .filter((p) => p.cover_url && (p.status || "disponible") === "disponible")
        .sort((a, b) => (b.gallery?.length || 0) - (a.gallery?.length || 0) || (b.price || 0) - (a.price || 0))
        .slice(0, 4),
    [properties],
  );

  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = inView && !paused && picks.length > 1;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % picks.length), DURATION);
    return () => clearTimeout(t);
  }, [running, idx, picks.length]);

  if (picks.length === 0) return null;
  const p = picks[Math.min(idx, picks.length - 1)];
  const isRent = p.contract_type === "arriendo";
  const place = [nice(p.subsector), nice(p.sector)].filter(Boolean).join(", ");
  const facts = [
    p.bedrooms && { Icon: Bed, text: `${p.bedrooms} hab.` },
    p.bathrooms && { Icon: Bath, text: `${p.bathrooms} baños` },
    p.area && { Icon: Area, text: `${p.area} m²` },
  ].filter(Boolean);

  return (
    <section
      ref={ref}
      aria-label="Inmuebles destacados"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full overflow-hidden"
      style={{ height: "max(640px, min(100svh, 940px))", background: "var(--ink)" }}
    >
      {/* Fotos */}
      <AnimatePresence initial={false}>
        <motion.img
          key={p.id}
          src={p.cover_url}
          alt={`${p.title} – ${p.sector || "InterRenta"}`}
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ opacity: 0, scale: reduce ? 1 : 1.14 }}
          animate={{ opacity: 1, scale: reduce ? 1 : 1.02 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 1.2 }, scale: { duration: DURATION / 1000 + 1.5, ease: "linear" } }}
          loading="lazy"
          decoding="async"
        />
      </AnimatePresence>
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: "linear-gradient(100deg, rgba(14,13,11,0.92) 0%, rgba(14,13,11,0.62) 38%, rgba(14,13,11,0.05) 70%), linear-gradient(to top, rgba(14,13,11,0.9) 0%, transparent 40%)" }}
      />

      {/* Rótulo superior */}
      <div className="absolute inset-x-0 top-0 pt-24 sm:pt-28">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
          <span className="ir-eyebrow" style={{ color: "var(--brass-light)" }}>En vitrina</span>
          <span className="ir-num text-[1rem] text-white/70">
            {String(idx + 1).padStart(2, "0")} <span className="text-white/35">/ {String(picks.length).padStart(2, "0")}</span>
          </span>
        </div>
      </div>

      {/* Contenido */}
      <div className="absolute inset-x-0 bottom-0 pb-32 sm:pb-36">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: reduce ? 0 : 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -16 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-3xl"
            >
              <p className="text-[0.78rem] font-semibold uppercase tracking-[0.22em]" style={{ color: "var(--brass-light)" }}>
                {isRent ? "En arriendo" : "En venta"} · {nice(p.property_type) || "Inmueble"}
              </p>
              <h2 className="ir-display mt-5 text-[2.5rem] text-white sm:text-6xl lg:text-[5rem]">
                {p.title}
              </h2>
              {place && (
                <p className="mt-5 flex items-center gap-2 text-[1.02rem] text-white/85">
                  <Pin size={18} /> {place}
                </p>
              )}
              <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-6">
                <p className="leading-none">
                  <span className="ir-num text-[2.6rem] sm:text-[3.2rem]" style={{ color: "var(--brass)" }}>{money(p.price)}</span>
                  {isRent && p.price ? <span className="ml-2 text-white/60">/ mes</span> : null}
                </p>
                {facts.length > 0 && (
                  <p className="flex flex-wrap gap-x-6 gap-y-2 pb-1.5 text-[0.95rem] text-white/80">
                    {facts.map(({ Icon, text }) => (
                      <span key={text} className="inline-flex items-center gap-2"><Icon size={19} /> {text}</span>
                    ))}
                  </p>
                )}
              </div>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  to={`/propiedades/${p.code}`}
                  data-cursor="hover"
                  className="group/btn inline-flex h-13 items-center gap-3 rounded-full px-7 py-3.5 font-semibold transition-colors duration-300 hover:bg-[var(--brass-light)]"
                  style={{ background: "var(--brass)", color: "var(--ink)" }}
                >
                  Ver el inmueble
                  <ArrowLong size={20} className="transition-transform duration-300 group-hover/btn:translate-x-1" />
                </Link>
                <a
                  href={whatsappUrl(`Hola, me interesa la propiedad ${p.code}: ${p.title}. ¿Podemos agendar una visita?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="hover"
                  className="inline-flex items-center gap-2.5 rounded-full border border-white/30 px-6 py-3.5 font-medium text-white transition-colors duration-300 hover:border-[var(--brass)] hover:text-[var(--brass-light)]"
                >
                  <WhatsAppIcon className="h-[18px] w-[18px]" />
                  Agendar visita
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Índice con progreso */}
      {picks.length > 1 && (
        <div className="absolute inset-x-0 bottom-0 pb-8">
          <div className="mx-auto grid max-w-7xl gap-3 px-5 sm:px-8" style={{ gridTemplateColumns: `repeat(${picks.length}, minmax(0, 1fr))` }}>
            {picks.map((q, i) => (
              <button
                key={q.id}
                onClick={() => setIdx(i)}
                data-cursor="hover"
                aria-label={`Ver destacado ${i + 1}: ${q.title}`}
                aria-current={i === idx}
                className="group/tab cursor-pointer text-left"
              >
                <span className="relative block h-px w-full overflow-hidden bg-white/25">
                  <span
                    key={i === idx ? `on-${idx}-${running}` : "off"}
                    className="absolute inset-y-0 left-0 block"
                    style={{
                      background: "var(--brass)",
                      width: i < idx ? "100%" : i === idx ? "100%" : "0%",
                      animation: i === idx && running && !reduce ? `irGrow ${DURATION}ms linear` : "none",
                    }}
                  />
                </span>
                <span className={`mt-3 hidden truncate text-[0.85rem] transition-colors sm:block ${i === idx ? "text-white" : "text-white/50 group-hover/tab:text-white/80"}`}>
                  <span className="ir-num mr-2">{String(i + 1).padStart(2, "0")}</span>
                  {nice(q.sector) || q.code}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

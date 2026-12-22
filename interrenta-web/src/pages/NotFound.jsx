/**
 * NotFound.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * 404 editorial: un "404" gigante relleno con la foto de un inmueble real,
 * salidas claras (inicio, WhatsApp), las zonas y tres inmuebles disponibles,
 * para que quien llegó a un enlace viejo no se vaya sin ver nada.
 * El servidor ya responde 404 a Google; aquí además se marca noindex.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import Navbar from "../components/layout/Navbar";
import SiteFooter from "../components/home/SiteFooter";
import PropertyCard from "../components/property/PropertyCard";
import { WhatsAppIcon } from "../components/ui/BrandIcons";
import { ArrowLong, ArrowOut } from "../components/ui/Icons";
import { whatsappUrl } from "../lib/contact";
import { getLatestAvailable } from "../services/property.service";

const ZONES = [
  { slug: "rionegro", name: "Rionegro" },
  { slug: "el-retiro", name: "El Retiro" },
  { slug: "envigado", name: "Envigado" },
  { slug: "san-vicente", name: "San Vicente de Ferrer" },
];

const EASE = [0.22, 1, 0.36, 1];

export default function NotFound() {
  const reduce = useReducedMotion();
  const [items, setItems] = useState([]);

  useEffect(() => {
    getLatestAvailable(3).then(({ data, error }) => {
      if (!error) setItems(data || []);
    });
  }, []);

  const cover = items.find((p) => p.cover_url)?.cover_url;
  const rise = (d) => ({
    initial: { opacity: 0, y: reduce ? 0 : 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: d, ease: EASE },
  });

  return (
    <div style={{ background: "var(--ink)" }}>
      <Helmet>
        <title>Página no encontrada – InterRenta</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <Navbar />

      <main>
        {/* ── Portada ─────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden px-5 pb-20 pt-32 sm:px-8 sm:pb-28 lg:pt-36">
          <div className="mx-auto max-w-7xl">
            <motion.p {...rise(0)} className="ir-eyebrow">Error 404 · Página no encontrada</motion.p>

            <motion.div
              initial={{ opacity: 0, scale: reduce ? 1 : 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.2, ease: EASE }}
              aria-hidden="true"
              className="ir-display select-none text-[11rem] font-bold leading-[0.85] tracking-[-0.05em] sm:text-[17rem] lg:text-[22rem]"
              style={
                cover
                  ? {
                      backgroundImage: `linear-gradient(rgba(14,13,11,0.15), rgba(14,13,11,0.15)), url(${cover})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      color: "transparent",
                      WebkitTextStroke: "1px rgba(201,164,92,0.5)",
                    }
                  : { color: "transparent", WebkitTextStroke: "1px var(--brass)" }
              }
            >
              404
            </motion.div>

            <div className="mt-4 grid gap-10 lg:grid-cols-12 lg:items-end">
              <motion.h1 {...rise(0.15)} className="ir-display text-[2.6rem] leading-[1.02] sm:text-6xl lg:col-span-7" style={{ color: "var(--text)" }}>
                Esta puerta <em>no lleva a ningún lado</em>.
              </motion.h1>
              <motion.div {...rise(0.25)} className="lg:col-span-5">
                <p className="text-[1.05rem] leading-[1.75]" style={{ color: "var(--muted)" }}>
                  La página o el inmueble que buscas ya no está publicado, o el enlace cambió.
                  Te ayudamos a encontrar algo parecido.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    to="/"
                    data-cursor="hover"
                    className="group inline-flex h-14 items-center justify-center gap-3 rounded-full px-8 font-semibold transition-colors duration-300 hover:bg-[var(--brass-light)]"
                    style={{ background: "var(--brass)", color: "var(--ink)" }}
                  >
                    Volver al inicio
                    <ArrowLong size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                  <a
                    href={whatsappUrl("Hola, entré a un enlace de InterRenta que ya no funciona. ¿Me ayudan a encontrar un inmueble?")}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="hover"
                    className="inline-flex h-14 items-center justify-center gap-2.5 rounded-full border border-white/25 px-7 font-medium transition-colors duration-300 hover:border-[var(--brass)] hover:text-[var(--brass-light)]"
                    style={{ color: "var(--text)" }}
                  >
                    <WhatsAppIcon className="h-[18px] w-[18px]" />
                    Pregúntanos
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── Zonas ───────────────────────────────────────────────────────── */}
        <section className="ir-on-ivory px-5 py-16 sm:px-8 sm:py-24" style={{ background: "var(--ivory)" }}>
          <div className="mx-auto max-w-7xl">
            <span className="ir-eyebrow">Busca por zona</span>
            <ul className="mt-10 grid border-t sm:grid-cols-2" style={{ borderColor: "rgba(19,18,16,0.14)" }}>
              {ZONES.map((z, i) => (
                <li key={z.slug} className={`border-b ${i % 2 === 0 ? "sm:border-r sm:pr-8" : "sm:pl-8"}`} style={{ borderColor: "rgba(19,18,16,0.14)" }}>
                  <Link to={`/${z.slug}`} data-cursor="hover" className="group flex items-center justify-between gap-4 py-6 sm:py-8">
                    <span className="ir-display text-[1.9rem] leading-none transition-all duration-500 group-hover:translate-x-1 group-hover:italic group-hover:text-[var(--brass-deep)] sm:text-[2.6rem]" style={{ color: "var(--ink-text)" }}>
                      {z.name}
                    </span>
                    <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border transition-all duration-300 group-hover:rotate-45 group-hover:border-transparent group-hover:bg-[var(--brass)]" style={{ borderColor: "rgba(19,18,16,0.2)", color: "var(--ink-text)" }}>
                      <ArrowOut size={17} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Disponibles ─────────────────────────────────────────────────── */}
        {items.length > 0 && (
          <section className="px-5 py-20 sm:px-8 sm:py-28" style={{ background: "var(--carbon)" }}>
            <div className="mx-auto max-w-7xl">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="ir-eyebrow">Mientras tanto</span>
                  <h2 className="ir-display mt-7 text-[2.4rem] sm:text-5xl" style={{ color: "var(--text)" }}>
                    Lo más <em>reciente</em>
                  </h2>
                </div>
                <Link to="/#propiedades" data-cursor="hover" className="group inline-flex items-center gap-3 font-medium" style={{ color: "var(--text)" }}>
                  <span className="ir-link">Ver todo el catálogo</span>
                  <ArrowLong size={20} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
              <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((p, i) => (
                  <PropertyCard key={p.code} property={p} index={i} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter compact />
    </div>
  );
}

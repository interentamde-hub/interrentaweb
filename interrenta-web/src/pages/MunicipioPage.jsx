/**
 * MunicipioPage.jsx — InterRenta ("Edición Oriente")
 * ──────────────────────────────────────────────────────────────────────────────
 * Página propia de cada municipio (/rionegro, /el-retiro…):
 *   1. Portada a pantalla completa con la mejor foto de la zona y el nombre
 *      del municipio en Fraunces grande; cifras reales debajo.
 *   2. "Por qué vivir aquí" en papel marfil.
 *   3. Catálogo en cuadrícula con filtro Arriendo / Venta.
 *   4. Otras zonas, como índice.
 *   5. Cierre en verde montaña con el asesor y WhatsApp.
 * Datos: getPropertiesBySector. SEO: municipioSeo (igual que api/page.js).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { getPropertiesBySector } from "../services/property.service";
import Seo from "../components/common/Seo";
import { municipioSeo } from "../lib/seoContent";
import Navbar from "../components/layout/Navbar";
import PropertyCard from "../components/property/PropertyCard";
import Reveal from "../components/home/Reveal";
import SiteFooter from "../components/home/SiteFooter";
import { WhatsAppIcon } from "../components/ui/BrandIcons";
import { ArrowLong, ArrowOut } from "../components/ui/Icons";
import { whatsappUrl } from "../lib/contact";
import { MUNICIPIOS } from "../data/municipios";
import retrato from "../assets/retrato-asesor.webp";

const FILTERS = [
  { key: "all", label: "Todas" },
  { key: "arriendo", label: "Arriendo" },
  { key: "venta", label: "Venta" },
];

const pad = (n) => String(n).padStart(2, "0");
const money = (n) => `$${Number(n).toLocaleString("es-CO")}`;

export default function MunicipioPage({ municipio }) {
  const config = MUNICIPIOS[municipio];
  const reduce = useReducedMotion();
  const [result, setResult] = useState({ key: null, data: [] });
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!config) return;
    let alive = true;
    getPropertiesBySector(config.keyword).then(({ data }) => {
      if (alive) setResult({ key: municipio, data: data || [] });
    });
    return () => { alive = false; };
  }, [config, municipio]);

  const loading = result.key !== municipio;
  const properties = useMemo(() => (loading ? [] : result.data), [loading, result.data]);

  const stats = useMemo(() => {
    const rent = properties.filter((p) => p.contract_type === "arriendo");
    const sale = properties.filter((p) => p.contract_type === "venta");
    const minRent = rent.map((p) => p.price).filter(Boolean).sort((a, b) => a - b)[0];
    return { total: properties.length, rent: rent.length, sale: sale.length, minRent };
  }, [properties]);

  const cover = useMemo(
    () =>
      [...properties]
        .filter((p) => p.cover_url)
        .sort((a, b) => (b.gallery?.length || 0) - (a.gallery?.length || 0))[0]?.cover_url,
    [properties],
  );

  const filtered = filter === "all" ? properties : properties.filter((p) => p.contract_type === filter);

  if (!config) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: "var(--carbon)" }}>
        <p style={{ color: "var(--muted)" }}>Municipio no encontrado.</p>
      </div>
    );
  }

  const name = config.nombre;
  const shortName = config.keyword;
  const others = Object.entries(MUNICIPIOS).filter(([slug]) => slug !== municipio);
  const waSearch = whatsappUrl(`Hola Iván, estoy buscando una propiedad en ${name}.`);

  return (
    <div className="min-h-screen" style={{ background: "var(--carbon)", overflowX: "clip" }}>
      <Seo {...municipioSeo(municipio)} />
      <Navbar />

      {/* ═══ PORTADA ═════════════════════════════════════════════════════════ */}
      <header className="relative w-full overflow-hidden" style={{ height: "max(600px, min(100svh, 900px))", background: "var(--ink)" }}>
        {cover && (
          <motion.img
            src={cover}
            alt={`Propiedades en ${name}`}
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ opacity: 0, scale: reduce ? 1 : 1.12 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ opacity: { duration: 1 }, scale: { duration: 9, ease: [0.22, 1, 0.36, 1] } }}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(19,18,16,1) 0%, rgba(19,18,16,0.6) 40%, rgba(19,18,16,0.25) 70%, rgba(19,18,16,0.6) 100%)" }}
        />

        <div className="absolute inset-x-0 top-0 pt-24 lg:pt-28">
          <nav aria-label="Ruta" className="mx-auto flex max-w-7xl items-center gap-2 px-5 text-[0.85rem] text-white/75 sm:px-8">
            <Link to="/" data-cursor="hover" className="hover:text-[var(--brass-light)]">Inicio</Link>
            <span className="text-white/40">/</span>
            <span>Zonas</span>
            <span className="text-white/40">/</span>
            <span style={{ color: "var(--brass-light)" }}>{name}</span>
          </nav>
        </div>

        <div className="absolute inset-x-0 bottom-0 pb-10 sm:pb-14">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal><span className="ir-eyebrow" style={{ color: "var(--brass-light)" }}>Oriente Antioqueño</span></Reveal>
            <Reveal delay={0.05}>
              <h1 className="ir-display mt-6 text-white" style={{ fontSize: "clamp(3.4rem, 11vw, 9.5rem)", lineHeight: 0.95 }}>
                Vivir en <em>{shortName}</em>
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 max-w-2xl text-[1.05rem] leading-relaxed text-white/80 sm:text-[1.15rem]">{config.descripcion}</p>
            </Reveal>

            {/* Cifras */}
            <Reveal delay={0.15}>
              <dl className="mt-10 grid grid-cols-2 border-t sm:grid-cols-4" style={{ borderColor: "rgba(255,255,255,0.18)" }}>
                {[
                  ["Inmuebles", loading ? "—" : pad(stats.total)],
                  ["En arriendo", loading ? "—" : pad(stats.rent)],
                  ["En venta", loading ? "—" : pad(stats.sale)],
                  ["Canon desde", loading ? "—" : stats.minRent ? money(stats.minRent) : "Consultar"],
                ].map(([k, v], i) => (
                  <div key={k} className={`pt-5 ${["", "border-l pl-5 sm:pl-8", "mt-5 sm:mt-0 sm:border-l sm:pl-8", "mt-5 border-l pl-5 sm:mt-0 sm:pl-8"][i]}`} style={{ borderColor: "rgba(255,255,255,0.18)" }}>
                    <dt className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white/60">{k}</dt>
                    <dd className="ir-num mt-2 text-[1.8rem] leading-none text-white sm:text-[2.2rem]">{v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>
      </header>

      {/* ═══ POR QUÉ VIVIR AQUÍ ═════════════════════════════════════════════ */}
      <section className="ir-on-ivory px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Reveal><span className="ir-eyebrow">La zona</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl">
                Por qué <em>{shortName}</em>
              </h2>
            </Reveal>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal delay={0.1}>
              <p className="ir-display text-[1.5rem] leading-[1.45] sm:text-[1.85rem]" style={{ color: "var(--ink-text)" }}>
                {config.detalle}
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <a href={waSearch} target="_blank" rel="noopener noreferrer" data-cursor="hover" className="ir-link mt-8 inline-flex items-center gap-2 text-[1rem] font-medium" style={{ color: "var(--ink-text)" }}>
                Cuéntanos qué buscas en {shortName}
              </a>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══ CATÁLOGO ═══════════════════════════════════════════════════════ */}
      <section id="propiedades" className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <Reveal><span className="ir-eyebrow">Catálogo</span></Reveal>
              <Reveal delay={0.05}>
                <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl" style={{ color: "var(--text)" }}>
                  Disponibles en <em>{shortName}</em>
                </h2>
              </Reveal>
            </div>
          </div>

          <Reveal delay={0.1}>
            <div role="tablist" aria-label="Tipo de operación" className="mt-12 flex gap-8 border-y py-5" style={{ borderColor: "var(--line)" }}>
              {FILTERS.map((f) => {
                const on = filter === f.key;
                const count = f.key === "all" ? stats.total : f.key === "arriendo" ? stats.rent : stats.sale;
                return (
                  <button
                    key={f.key}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setFilter(f.key)}
                    data-cursor="hover"
                    className="relative cursor-pointer pb-1 text-[0.98rem] transition-colors"
                    style={{ color: on ? "var(--text)" : "var(--muted)" }}
                  >
                    {f.label}
                    {!loading && <sup className="ir-num ml-1 text-[0.7rem]" style={{ color: "var(--brass)" }}>{pad(count)}</sup>}
                    <span className="absolute inset-x-0 -bottom-px h-px origin-left transition-transform duration-300" style={{ background: "var(--brass)", transform: on ? "scaleX(1)" : "scaleX(0)" }} />
                  </button>
                );
              })}
            </div>
          </Reveal>

          <div className="mt-12">
            {loading ? (
              <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="rounded-[3px]" style={{ aspectRatio: "4 / 5", background: "var(--panel)" }} />
                    <div className="mt-5 h-3 w-1/3 rounded" style={{ background: "var(--panel)" }} />
                    <div className="mt-3 h-6 w-4/5 rounded" style={{ background: "var(--panel)" }} />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-10">
                <p className="ir-display max-w-2xl text-[2rem] leading-tight sm:text-[2.6rem]" style={{ color: "var(--text)" }}>
                  Hoy no tenemos {filter === "all" ? "inmuebles publicados" : filter === "arriendo" ? "arriendos publicados" : "ventas publicadas"} en {shortName}, <em className="italic" style={{ color: "var(--brass-light)" }}>pero sí sabemos dónde buscar</em>.
                </p>
                <a href={waSearch} target="_blank" rel="noopener noreferrer" data-cursor="hover" className="mt-9 inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 font-semibold transition-colors hover:bg-[var(--brass-light)]" style={{ background: "var(--brass)", color: "var(--ink)" }}>
                  <WhatsAppIcon className="h-[18px] w-[18px]" />
                  Consultar disponibilidad
                </a>
              </div>
            ) : (
              <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((property, index) => (
                  <Reveal key={property.id} delay={(index % 3) * 0.08}>
                    <PropertyCard property={property} index={index} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══ OTRAS ZONAS ════════════════════════════════════════════════════ */}
      <section className="px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="mx-auto max-w-7xl">
          <Reveal><span className="ir-eyebrow">Otras zonas</span></Reveal>
          <ul className="mt-8 border-t" style={{ borderColor: "var(--line)" }}>
            {others.map(([slug, m]) => (
              <li key={slug} className="border-b" style={{ borderColor: "var(--line)" }}>
                <Link to={`/${slug}`} data-cursor="hover" className="group flex items-center justify-between gap-6 py-6 sm:py-8">
                  <span className="ir-display text-[2.2rem] leading-none transition-all duration-500 group-hover:translate-x-3 group-hover:italic group-hover:text-[var(--brass-light)] sm:text-[3.6rem]" style={{ color: "var(--text)" }}>
                    {m.nombre}
                  </span>
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full border transition-colors duration-300 group-hover:border-[var(--brass)] group-hover:bg-[var(--brass)] group-hover:text-[var(--ink)]" style={{ borderColor: "var(--line)", color: "var(--text)" }}>
                    <ArrowOut size={20} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ═══ CIERRE ═════════════════════════════════════════════════════════ */}
      <section className="px-5 py-20 sm:px-8 sm:py-28" style={{ background: "var(--pine)" }}>
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal><span className="ir-eyebrow" style={{ color: "var(--brass-light)" }}>Hablemos</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl" style={{ color: "var(--text)" }}>
                ¿Buscas en <em>{shortName}</em>?
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 max-w-xl text-[1.05rem] leading-[1.75]" style={{ color: "var(--muted)" }}>
                Dinos qué necesitas: zona, presupuesto y cuándo te mudas. Te mostramos lo disponible y te avisamos cuando llegue algo que encaje contigo.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.15} className="lg:col-span-4 lg:col-start-9">
            <div className="flex items-center gap-4">
              <img src={retrato} alt="" className="h-16 w-16 rounded-full object-cover" style={{ objectPosition: "50% 18%", border: "1.5px solid var(--brass)" }} />
              <div>
                <p className="ir-display text-[1.3rem]" style={{ color: "var(--text)" }}>Iván Darío Toro</p>
                <p className="text-[0.88rem]" style={{ color: "var(--muted)" }}>Asesor inmobiliario</p>
              </div>
            </div>
            <a href={waSearch} target="_blank" rel="noopener noreferrer" data-cursor="hover" className="group mt-7 flex items-center justify-center gap-3 rounded-full py-4 font-semibold transition-colors hover:bg-[var(--brass-light)]" style={{ background: "var(--brass)", color: "var(--ink)" }}>
              <WhatsAppIcon className="h-5 w-5" />
              Escríbeme por WhatsApp
              <ArrowLong size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </Reveal>
        </div>
      </section>

      <SiteFooter compact />
    </div>
  );
}

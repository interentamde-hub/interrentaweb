/**
 * Home.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Inicio en clave editorial ("Edición Oriente"):
 *   Hero cinematográfico → Bienvenida + buscador (marfil) → Catálogo →
 *   Manifiesto y cifras (marfil) → Zonas → Servicios (marfil) → Tu asesor →
 *   El proceso (verde montaña) → Contacto + pie.
 * Tipografía y colores: tokens en index.css (Bodoni Moda + Hanken Grotesk).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { getAllProperties } from "../services/property.service";
import Navbar from "../components/layout/Navbar";
import PropertyCard from "../components/property/PropertyCard";
import CinematicHero from "../components/cinematic/CinematicHero";
import ZonesSection from "../components/sections/ZonesSection";
import HowItWorks from "../components/sections/HowItWorks";
import IntroSearch from "../components/home/IntroSearch";
import Manifesto from "../components/home/Manifesto";
import Services from "../components/home/Services";
import Advisor from "../components/home/Advisor";
import SiteFooter from "../components/home/SiteFooter";
import Reveal from "../components/home/Reveal";
import { openAssistant } from "../components/chat/assistantBus";
import { scrollToEl } from "../lib/lenis";
import logoImage from "../assets/LogointerrentaTransparente.png";
import Seo from "../components/common/Seo";
import { HOME_SEO } from "../lib/seoContent";

const FILTERS = [
  { key: "all", label: "Todas" },
  { key: "arriendo", label: "Arriendo" },
  { key: "venta", label: "Venta" },
];

function Arrow({ dir }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "left" ? <path d="M19 12H5M11 6l-6 6 6 6" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
    </svg>
  );
}

export default function Home() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSearchTerm, setActiveSearchTerm] = useState("");
  const carouselRef = useRef(null);

  useEffect(() => {
    let alive = true;
    getAllProperties().then(({ data }) => {
      if (!alive) return;
      setProperties(data || []);
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  // Llegar con /#seccion desde otra ruta: RouteTransition sube al tope al
  // cambiar de página, así que el ancla se aplica después. Se repite cuando
  // cargan las propiedades porque el carrusel cambia la altura de la página.
  const pendingHash = useRef(window.location.hash);
  useEffect(() => {
    const hash = pendingHash.current;
    if (hash.length < 2) return;
    const t = setTimeout(() => scrollToEl(hash, { immediate: true }), 60);
    if (!loading) pendingHash.current = "";
    return () => clearTimeout(t);
  }, [loading]);

  const handleSearch = useCallback(() => {
    setActiveSearchTerm(searchTerm);
  }, [searchTerm]);

  const filteredProperties = useMemo(() => {
    let result = properties;
    if (filter !== "all") result = result.filter((p) => p.contract_type === filter);
    if (activeSearchTerm) {
      const term = activeSearchTerm.toLowerCase();
      result = result.filter((p) =>
        [p.title, p.sector, p.subsector, p.property_type, p.address, p.code].some((v) =>
          v?.toLowerCase().includes(term),
        ),
      );
    }
    return result;
  }, [properties, filter, activeSearchTerm]);

  // Al cambiar el filtro, el carrusel vuelve al inicio
  useEffect(() => {
    carouselRef.current?.scrollTo({ left: 0 });
  }, [filteredProperties]);

  const scrollCarousel = (direction) => {
    const el = carouselRef.current;
    if (!el) return;
    const card = el.querySelector("[data-card]");
    const step = card ? card.getBoundingClientRect().width + 32 : 400;
    el.scrollBy({ left: direction === "left" ? -step : step, behavior: "smooth" });
  };

  const clearFilters = () => {
    setFilter("all");
    setSearchTerm("");
    setActiveSearchTerm("");
  };

  return (
    // overflow: clip no crea scroll container, así el sticky del hero funciona
    <div className="min-h-screen" style={{ backgroundColor: "var(--carbon)", overflowX: "clip" }}>
      <Seo {...HOME_SEO} />
      <Navbar />

      {/* Hero: scrollytelling en escritorio, video en bucle en móvil */}
      <CinematicHero logoSrc={logoImage} />

      <IntroSearch onAsk={openAssistant} />

      {/* ═══ N.º 02 — CATÁLOGO ═══════════════════════════════════════════════ */}
      <section id="propiedades" className="py-24 [--gutter:1.25rem] sm:py-32 sm:[--gutter:2rem]" style={{ background: "var(--carbon)" }}>
        <div className="mx-auto" style={{ maxWidth: "min(80rem, 100% - 2 * var(--gutter))" }}>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <Reveal><span className="ir-eyebrow">N.º 02 — Catálogo</span></Reveal>
              <Reveal delay={0.05}>
                <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl lg:text-[4.4rem]" style={{ color: "var(--text)" }}>
                  Propiedades <em>disponibles</em>
                </h2>
              </Reveal>
            </div>
            <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9">
              <p className="flex items-baseline gap-3" style={{ color: "var(--muted)" }}>
                <span className="ir-num text-[3.4rem] leading-none" style={{ color: "var(--brass)" }}>
                  {loading ? "—" : String(filteredProperties.length).padStart(2, "0")}
                </span>
                <span className="text-[0.78rem] font-semibold uppercase tracking-[0.22em]">
                  {filteredProperties.length === 1 ? "inmueble" : "inmuebles"}
                  {filter !== "all" || activeSearchTerm ? " con este filtro" : " en catálogo"}
                </span>
              </p>
            </Reveal>
          </div>

          {/* Filtros + búsqueda + flechas */}
          <Reveal delay={0.1}>
            <div className="mt-12 flex flex-col gap-6 border-y py-5 md:flex-row md:items-center md:justify-between" style={{ borderColor: "var(--line)" }}>
              <div role="tablist" aria-label="Tipo de operación" className="flex gap-7">
                {FILTERS.map((f) => {
                  const on = filter === f.key;
                  return (
                    <button
                      key={f.key}
                      role="tab"
                      aria-selected={on}
                      onClick={() => setFilter(f.key)}
                      data-cursor="hover"
                      className="relative cursor-pointer pb-1 text-[0.95rem] transition-colors"
                      style={{ color: on ? "var(--text)" : "var(--muted)" }}
                    >
                      {f.label}
                      <span
                        className="absolute inset-x-0 -bottom-px h-px origin-left transition-transform duration-300"
                        style={{ background: "var(--brass)", transform: on ? "scaleX(1)" : "scaleX(0)" }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4">
                <form
                  onSubmit={(e) => { e.preventDefault(); handleSearch(); }}
                  className="flex flex-1 items-center gap-3 border-b md:w-80 md:flex-none"
                  style={{ borderColor: "var(--line)" }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.6" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      if (!e.target.value) setActiveSearchTerm("");
                    }}
                    placeholder="Buscar zona, tipo o código"
                    aria-label="Buscar propiedades"
                    className="w-full bg-transparent py-2.5 text-[16px] placeholder:text-[var(--muted)] focus:outline-none"
                    style={{ color: "var(--text)" }}
                  />
                </form>
                {!loading && filteredProperties.length > 1 && (
                  <div className="hidden gap-2 md:flex">
                    {["left", "right"].map((d) => (
                      <button
                        key={d}
                        onClick={() => scrollCarousel(d)}
                        aria-label={d === "left" ? "Anterior" : "Siguiente"}
                        data-cursor="hover"
                        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors duration-300 hover:border-[var(--brass)] hover:bg-[var(--brass)] hover:text-[var(--ink)]"
                        style={{ borderColor: "var(--line)", color: "var(--text)" }}
                      >
                        <Arrow dir={d} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </div>

        {/* Carrusel: arranca alineado con el contenido y sale por la derecha */}
        <div className="mt-12">
          {loading ? (
            <div className="mx-auto flex gap-8 overflow-hidden" style={{ maxWidth: "min(80rem, 100% - 2 * var(--gutter))" }}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-[78vw] max-w-[340px] flex-shrink-0 animate-pulse">
                  <div className="rounded-[3px]" style={{ aspectRatio: "4 / 5", background: "var(--panel)" }} />
                  <div className="mt-5 h-3 w-1/3 rounded" style={{ background: "var(--panel)" }} />
                  <div className="mt-3 h-6 w-4/5 rounded" style={{ background: "var(--panel)" }} />
                </div>
              ))}
            </div>
          ) : filteredProperties.length === 0 ? (
            <div className="mx-auto py-16" style={{ maxWidth: "min(80rem, 100% - 2 * var(--gutter))" }}>
              <p className="ir-display text-3xl italic" style={{ color: "var(--text)" }}>
                No encontramos inmuebles con esa búsqueda.
              </p>
              <button onClick={clearFilters} className="ir-link mt-6 cursor-pointer text-[0.95rem]" style={{ color: "var(--brass)" }}>
                Ver todo el catálogo
              </button>
            </div>
          ) : (
            <div
              ref={carouselRef}
              className="scrollbar-hide flex gap-6 overflow-x-auto pb-4 sm:gap-8"
              style={{
                scrollSnapType: "x mandatory",
                WebkitOverflowScrolling: "touch",
                // alinea la primera ficha con el contenido de las demás secciones
                paddingInline: "max(var(--gutter), calc((100% - 80rem) / 2))",
                scrollPaddingInline: "max(var(--gutter), calc((100% - 80rem) / 2))",
              }}
            >
              {filteredProperties.map((property, index) => (
                <div
                  key={property.id}
                  data-card
                  className="w-[78vw] max-w-[340px] flex-shrink-0 sm:w-[300px] lg:w-[340px]"
                  style={{ scrollSnapAlign: "start" }}
                >
                  <PropertyCard property={property} index={index} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Manifesto propertyCount={properties.length} />
      <ZonesSection properties={properties} />
      <Services />
      <Advisor />
      <HowItWorks />
      <SiteFooter />
    </div>
  );
}

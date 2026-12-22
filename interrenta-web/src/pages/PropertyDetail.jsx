/**
 * PropertyDetail.jsx — InterRenta ("Edición Oriente")
 * ──────────────────────────────────────────────────────────────────────────────
 *   • Portada a todo lo ancho con el titular en Fraunces.
 *   • Franja de datos clave (precio, alcobas, baños, área, código) con
 *     líneas finas, como la ficha de una revista.
 *   • Columna principal: galería, descripción y ficha técnica sin cajas.
 *   • Tarjeta de contacto fija a la derecha (escritorio) con el asesor.
 *   • Cierre en papel marfil y el pie del sitio.
 * Datos: getPropertyByCode (sin cambios). SEO: propertySeo (igual que api/page).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getPropertyByCode } from "../services/property.service";
import Navbar from "../components/layout/Navbar";
import PropertyGallery from "../components/property/PropertyGallery";
import Reveal from "../components/home/Reveal";
import SiteFooter from "../components/home/SiteFooter";
import { WhatsAppIcon, InstagramIcon } from "../components/ui/BrandIcons";
import { Camera, Pin, Bed, Bath, Area, ArrowLong } from "../components/ui/Icons";
import Seo from "../components/common/Seo";
import { propertySeo, WA_NUMBER } from "../lib/seoContent";
import retrato from "../assets/retrato-asesor.webp";

const STATUS = {
  disponible: { dot: "#7fb08a", label: "Disponible" },
  reservado: { dot: "#d9a441", label: "Reservado" },
  no_disponible: { dot: "#c46a5a", label: "No disponible" },
};

/** Sectores guardados en MAYÚSCULAS → Tipo título. */
function nice(s) {
  if (!s) return "";
  const t = String(s).trim();
  if (t !== t.toUpperCase()) return t.charAt(0).toUpperCase() + t.slice(1);
  return t.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

const price = (n) => (n ? `$${Number(n).toLocaleString("es-CO")}` : "Consultar");

function Shell({ children }) {
  return (
    <div className="min-h-screen" style={{ background: "var(--carbon)" }}>
      <Navbar />
      {children}
    </div>
  );
}

function ActionLink({ href, primary, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-cursor="hover"
      className={
        primary
          ? "flex items-center justify-center gap-2.5 rounded-full py-3.5 text-[0.98rem] font-semibold transition-colors duration-300 hover:bg-[var(--brass-light)]"
          : "flex items-center justify-center rounded-full border py-3.5 text-[0.98rem] font-medium transition-colors duration-300 hover:border-[var(--brass)] hover:text-[var(--brass-light)]"
      }
      style={primary ? { background: "var(--brass)", color: "var(--ink)" } : { borderColor: "var(--line)", color: "var(--text)" }}
    >
      {children}
    </a>
  );
}

export default function PropertyDetail() {
  const { code } = useParams();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showBar, setShowBar] = useState(false);

  // Barra fija de contacto en móvil, una vez pasada la portada
  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const { data, error: fetchError } = await getPropertyByCode(code);
        if (fetchError) throw fetchError;
        if (!data) throw new Error("Propiedad no encontrada");
        if (active) setProperty(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [code]);

  // ── Cargando: esqueleto con la forma de la página ─────────────────────────
  if (loading) {
    return (
      <Shell>
        <div className="animate-pulse">
          <div style={{ height: "clamp(480px, 78vh, 820px)", background: "var(--panel)" }} />
          <div className="mx-auto mt-10 h-24 max-w-7xl px-5 sm:px-8">
            <div className="h-full rounded" style={{ background: "var(--panel)" }} />
          </div>
        </div>
      </Shell>
    );
  }

  // ── No existe ─────────────────────────────────────────────────────────────
  if (error || !property) {
    return (
      <Shell>
        <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 sm:px-8">
          <span className="ir-eyebrow">Inmueble no disponible</span>
          <h1 className="ir-display mt-7 text-5xl sm:text-6xl" style={{ color: "var(--text)" }}>
            Este inmueble <em>ya no está publicado</em>.
          </h1>
          <p className="mt-6 max-w-lg text-[1.05rem] leading-relaxed" style={{ color: "var(--muted)" }}>
            Puede que ya se haya arrendado o vendido. Mira lo que tenemos disponible hoy.
          </p>
          <Link
            to="/#propiedades"
            data-cursor="hover"
            className="mt-10 inline-flex h-12 w-fit items-center rounded-full px-7 font-semibold transition-colors hover:bg-[var(--brass-light)]"
            style={{ background: "var(--brass)", color: "var(--ink)" }}
          >
            Ver propiedades disponibles
          </Link>
        </div>
      </Shell>
    );
  }

  const status = STATUS[property.status] || STATUS.disponible;
  const isRent = property.contract_type === "arriendo";
  const photos = [...new Set([property.cover_url, ...(property.gallery || [])].filter(Boolean))];
  const hasGallery = photos.length > 1;
  const place = property.address || [nice(property.subsector), nice(property.sector)].filter(Boolean).join(", ");

  const facts = [
    property.bedrooms && { value: property.bedrooms, label: property.bedrooms === 1 ? "Habitación" : "Habitaciones", Icon: Bed },
    property.bathrooms && { value: property.bathrooms, label: property.bathrooms === 1 ? "Baño" : "Baños", Icon: Bath },
    property.area && { value: property.area, label: "m² de área", Icon: Area },
    property.code && { value: property.code, label: "Código" },
  ].filter(Boolean);

  const sheet = [
    property.code && ["Código", property.code],
    property.property_type && ["Tipo", nice(property.property_type)],
    ["Operación", isRent ? "Arriendo" : "Venta"],
    property.sector && ["Sector", nice(property.sector)],
    property.subsector && ["Zona", nice(property.subsector)],
    property.area && ["Área", `${property.area} m²`],
    property.bedrooms && ["Habitaciones", property.bedrooms],
    property.bathrooms && ["Baños", property.bathrooms],
    ["Estado", status.label],
  ].filter(Boolean);

  const wa = (msg) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  const waVisit = wa(`Hola, me interesa la propiedad ${property.code}: ${property.title}. ¿Podemos agendar una visita?`);
  const waInfo = wa(`Hola, me interesa la propiedad ${property.code}: ${property.title}. ¿Me das más información?`);

  const glassBtn =
    "inline-flex flex-shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[0.85rem] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/60 lg:mr-20";
  const glassStyle = { background: "rgba(14,13,11,0.5)", border: "1px solid rgba(255,255,255,0.18)" };

  return (
    <div className="min-h-screen" style={{ background: "var(--carbon)", overflowX: "clip" }}>
      <Seo {...propertySeo(property)} />
      <Navbar />

      {/* ═══ PORTADA ═════════════════════════════════════════════════════════ */}
      <header className="relative w-full overflow-hidden" style={{ height: "clamp(480px, 78vh, 820px)" }}>
        {property.cover_url ? (
          <img
            src={property.cover_url}
            alt={`${property.title} – ${property.sector || "InterRenta"}`}
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
            decoding="async"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
        ) : (
          <div className="absolute inset-0" style={{ background: "var(--panel)" }} />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(19,18,16,1) 0%, rgba(19,18,16,0.55) 38%, rgba(19,18,16,0.1) 65%, rgba(19,18,16,0.55) 100%)" }}
        />

        {/* Ruta + fotos */}
        <div className="absolute inset-x-0 top-0 pt-24 lg:pt-28">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
            <nav aria-label="Ruta" className="flex min-w-0 items-center gap-2 text-[0.85rem] text-white/80">
              <Link to="/" data-cursor="hover" className="hover:text-[var(--brass-light)]">Inicio</Link>
              <span className="text-white/40">/</span>
              <Link to="/#propiedades" data-cursor="hover" className="hover:text-[var(--brass-light)]">Propiedades</Link>
              <span className="text-white/40">/</span>
              <span className="truncate" style={{ color: "var(--brass-light)" }}>{property.code}</span>
            </nav>
            {hasGallery ? (
              <a href="#galeria" data-cursor="hover" className={glassBtn} style={glassStyle}>
                <Camera size={17} />
                {photos.length} fotos
              </a>
            ) : property.instagram_url ? (
              <a href={property.instagram_url} target="_blank" rel="noopener noreferrer" data-cursor="hover" className={glassBtn} style={glassStyle}>
                <InstagramIcon className="h-4 w-4" />
                Más fotos
              </a>
            ) : null}
          </div>
        </div>

        {/* Titular */}
        <div className="absolute inset-x-0 bottom-0 pb-10 sm:pb-14">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.78rem] font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--brass-light)" }}>
                <span>{isRent ? "En arriendo" : "En venta"}</span>
                {property.property_type && (
                  <>
                    <span className="h-px w-6 bg-current opacity-60" />
                    <span>{nice(property.property_type)}</span>
                  </>
                )}
                <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.75rem] normal-case tracking-normal text-white backdrop-blur-md" style={{ background: "rgba(14,13,11,0.5)" }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.dot }} />
                  {status.label}
                </span>
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h1
                className="ir-display mt-5 max-w-4xl text-[2.5rem] sm:text-6xl lg:text-[4.4rem]"
                style={{ color: "#fff", textShadow: "0 2px 30px rgba(0,0,0,0.45)" }}
              >
                {property.title}
              </h1>
            </Reveal>
            {place && (
              <Reveal delay={0.1}>
                <p className="mt-5 flex items-center gap-2 text-[1.02rem] text-white/85">
                  <Pin size={18} className="flex-shrink-0" />
                  {place}
                </p>
              </Reveal>
            )}
          </div>
        </div>
      </header>

      {/* ═══ DATOS CLAVE ═════════════════════════════════════════════════════ */}
      <section className="px-5 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <dl className="grid grid-cols-2 border-y lg:grid-cols-[1.6fr_repeat(4,1fr)]" style={{ borderColor: "var(--line)" }}>
              <div className="col-span-2 border-b py-6 lg:col-span-1 lg:border-b-0 lg:py-8 lg:pr-8" style={{ borderColor: "var(--line)" }}>
                <dt className="text-[0.74rem] font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
                  {isRent ? "Canon mensual" : "Precio de venta"}
                </dt>
                <dd className="mt-2 flex flex-wrap items-baseline gap-x-2">
                  <span className="ir-num text-[2.4rem] leading-none sm:text-[2.7rem]" style={{ color: "var(--brass)" }}>{price(property.price)}</span>
                  {isRent && property.price ? <span className="text-[0.95rem]" style={{ color: "var(--muted)" }}>/ mes</span> : null}
                </dd>
              </div>
              {facts.map((f, i) => (
                <div
                  key={f.label}
                  className={`py-6 lg:border-l lg:px-8 lg:py-8 ${i % 2 === 1 ? "border-l pl-5" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""}`}
                  style={{ borderColor: "var(--line)" }}
                >
                  <dt className="flex items-center gap-2 text-[0.74rem] font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
                    {f.Icon && <f.Icon size={17} className="text-[var(--text)]" />}
                    {f.label}
                  </dt>
                  <dd className="ir-num mt-2 text-[1.9rem] leading-none" style={{ color: "var(--text)" }}>{f.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          {/* En móvil, los botones justo después del precio */}
          <div className="mt-6 grid gap-3 lg:hidden">
            <ActionLink href={waVisit} primary>
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Agendar una visita
            </ActionLink>
            <ActionLink href={waInfo}>Pedir más información</ActionLink>
          </div>
        </div>
      </section>

      {/* ═══ CUERPO ══════════════════════════════════════════════════════════ */}
      <section className="px-5 sm:px-8 py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-20 lg:col-span-8">
            {hasGallery && (
              <div id="galeria" style={{ scrollMarginTop: 96 }}>
                <Reveal><span className="ir-eyebrow">Galería · {photos.length} fotos</span></Reveal>
                <div className="mt-8">
                  <PropertyGallery photos={photos} alt={property.title} />
                </div>
              </div>
            )}

            {property.description && (
              <div>
                <Reveal><span className="ir-eyebrow">Sobre este inmueble</span></Reveal>
                <Reveal delay={0.05}>
                  <p
                    className="mt-8 whitespace-pre-line text-[1.06rem] leading-[1.85] sm:text-[1.12rem]"
                    style={{ color: "var(--text)", opacity: 0.88 }}
                  >
                    {property.description}
                  </p>
                </Reveal>
              </div>
            )}

            <div>
              <Reveal><span className="ir-eyebrow">Ficha técnica</span></Reveal>
              <Reveal delay={0.05}>
                <dl className="mt-8 grid border-t sm:grid-cols-2 sm:gap-x-12" style={{ borderColor: "var(--line)" }}>
                  {sheet.map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-6 border-b py-4" style={{ borderColor: "var(--line)" }}>
                      <dt className="text-[0.95rem]" style={{ color: "var(--muted)" }}>{k}</dt>
                      <dd className="text-right text-[1rem]" style={{ color: "var(--text)" }}>{v}</dd>
                    </div>
                  ))}
                </dl>
              </Reveal>
            </div>
          </div>

          {/* Tarjeta de contacto (escritorio) */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-28">
              <Reveal>
                <div className="rounded-[4px] border p-8" style={{ borderColor: "var(--line)", background: "var(--panel)" }}>
                  <p className="text-[0.74rem] font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
                    {isRent ? "Canon mensual" : "Precio de venta"}
                  </p>
                  <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
                    <span className="ir-num text-[2.3rem] leading-none" style={{ color: "var(--brass)" }}>{price(property.price)}</span>
                    {isRent && property.price ? <span style={{ color: "var(--muted)" }}>/ mes</span> : null}
                  </p>

                  <div className="mt-7 grid gap-3">
                    <ActionLink href={waVisit} primary>
                      <WhatsAppIcon className="h-[18px] w-[18px]" />
                      Agendar una visita
                    </ActionLink>
                    <ActionLink href={waInfo}>Pedir más información</ActionLink>
                  </div>

                  <div className="mt-8 flex items-center gap-4 border-t pt-7" style={{ borderColor: "var(--line)" }}>
                    <img src={retrato} alt="" className="h-14 w-14 flex-shrink-0 rounded-full object-cover" style={{ objectPosition: "50% 18%" }} />
                    <div>
                      <p className="text-[0.78rem] uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>Te atiende</p>
                      <p className="ir-display mt-1 text-[1.2rem]" style={{ color: "var(--text)" }}>Iván Darío Toro</p>
                    </div>
                  </div>
                  <p className="mt-4 text-[0.9rem] leading-relaxed" style={{ color: "var(--muted)" }}>
                    Escríbeme y te respondo personalmente por WhatsApp.
                  </p>
                </div>
              </Reveal>
              <Link to="/#propiedades" data-cursor="hover" className="ir-link-quiet mt-6 inline-block text-[0.92rem]" style={{ color: "var(--muted)" }}>
                ← Ver más propiedades
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* ═══ CIERRE EN MARFIL ════════════════════════════════════════════════ */}
      <section className="ir-on-ivory px-5 sm:px-8 py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Reveal><span className="ir-eyebrow">{property.code}</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl">
                ¿Te imaginas <em>viviendo aquí</em>?
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 max-w-xl text-[1.05rem] leading-[1.75]" style={{ color: "var(--ink-muted)" }}>
                Agenda una visita sin compromiso. Te mostramos el inmueble y te contamos todo lo que hay que saber antes de decidir.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.15} className="lg:col-span-4">
            <a
              href={waVisit}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="flex items-center justify-center gap-2.5 rounded-full py-4 text-[1rem] font-semibold transition-opacity hover:opacity-90"
              style={{ background: "var(--ink-text)", color: "var(--ivory)" }}
            >
              <WhatsAppIcon className="h-5 w-5" />
              Agendar visita por WhatsApp
            </a>
            <Link to="/#propiedades" data-cursor="hover" className="ir-link mt-5 inline-block text-[0.95rem]" style={{ color: "var(--ink-text)" }}>
              o ver más propiedades
            </Link>
          </Reveal>
        </div>
      </section>

      <SiteFooter compact />

      {/* Barra fija de contacto (móvil) */}
      <div
        className="fixed inset-x-0 bottom-0 z-50 border-t px-4 pt-3 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] lg:hidden"
        style={{
          borderColor: "var(--line)",
          background: "rgba(19,18,16,0.94)",
          backdropFilter: "blur(16px)",
          paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          transform: showBar ? "translateY(0)" : "translateY(110%)",
        }}
        aria-hidden={!showBar}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[0.7rem] uppercase tracking-[0.18em]" style={{ color: "var(--muted)" }}>{property.code} · {isRent ? "Canon" : "Precio"}</p>
            <p className="ir-num truncate text-[1.35rem] leading-tight" style={{ color: "var(--brass)" }}>
              {price(property.price)}{isRent && property.price ? <span className="ml-1 text-[0.8rem]" style={{ color: "var(--muted)" }}>/ mes</span> : null}
            </p>
          </div>
          <a
            href={waVisit}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={showBar ? 0 : -1}
            className="flex flex-shrink-0 items-center gap-2 rounded-full px-5 py-3 text-[0.92rem] font-semibold"
            style={{ background: "var(--brass)", color: "var(--ink)" }}
          >
            <WhatsAppIcon className="h-[17px] w-[17px]" />
            Agendar visita
            <ArrowLong size={16} />
          </a>
        </div>
      </div>
    </div>
  );
}

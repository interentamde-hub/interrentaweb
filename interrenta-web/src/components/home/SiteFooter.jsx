/**
 * SiteFooter.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Cierre de la home:
 *   • Llamado final ("Hablemos de tu próximo hogar") con WhatsApp y teléfono.
 *   • En temporada (lib/season.js), una carta de felicitación en papel.
 *   • Pie con el nombre en grande, navegación, zonas y contacto.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { Link, useLocation } from "react-router-dom";
import Reveal from "./Reveal";
import { WhatsAppIcon } from "../ui/BrandIcons";
import { EMAIL, PHONE_DISPLAY, INSTAGRAM_URL, FACEBOOK_URL, whatsappUrl } from "../../lib/contact";
import { SEASON } from "../../lib/season";
import { Phone, Mail } from "../ui/Icons";

const ZONES = [
  ["Rionegro", "/rionegro"],
  ["El Retiro", "/el-retiro"],
  ["Envigado", "/envigado"],
  ["San Vicente", "/san-vicente"],
];

/** Estrella fina de cuatro puntas, el único ornamento de la temporada. */
function Star({ size = 18, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0 C12.6 7.6 16.4 11.4 24 12 C16.4 12.6 12.6 16.4 12 24 C11.4 16.4 7.6 12.6 0 12 C7.6 11.4 11.4 7.6 12 0Z" fill={color} />
    </svg>
  );
}

function SeasonLetter() {
  if (!SEASON) return null;
  return (
    <section className="px-5 sm:px-8 pb-24 sm:pb-32" style={{ background: "var(--ink)" }}>
      <Reveal>
        <div
          className="ir-on-ivory relative mx-auto max-w-3xl px-8 py-14 text-center sm:px-16 sm:py-20"
          style={{ background: "var(--ivory)", boxShadow: "0 40px 80px -40px rgba(0,0,0,0.7)" }}
        >
          {/* Filete doble, como una tarjeta impresa */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-3 border sm:inset-4" style={{ borderColor: "rgba(138,106,47,0.35)" }} />
          <div className="flex items-center justify-center gap-4" style={{ color: "var(--brass-deep)" }}>
            <span className="h-px w-10" style={{ background: "currentColor", opacity: 0.5 }} />
            <span className="text-[1.7rem] leading-none" role="img" aria-label="Árbol de Navidad y casa">🎄🏠</span>
            <span className="h-px w-10" style={{ background: "currentColor", opacity: 0.5 }} />
          </div>
          <p className="mt-6 text-[0.7rem] font-semibold uppercase tracking-[0.3em]" style={{ color: "var(--brass-deep)" }}>
            {SEASON.phase === "navidad" ? `Navidad ${SEASON.year - 1}` : `Año nuevo ${SEASON.year}`}
          </p>
          <h2 className="ir-display mt-5 text-5xl italic sm:text-6xl">{SEASON.footerTitle}</h2>
          <p className="mx-auto mt-7 max-w-lg text-[1.02rem] leading-[1.85]" style={{ color: "var(--ink-muted)" }}>
            {SEASON.footerText}
          </p>
          <p className="ir-display mt-8 text-[1.35rem] italic" style={{ color: "var(--brass-deep)" }}>
            Iván Darío Toro
          </p>
          <p className="mt-1 text-[0.72rem] uppercase tracking-[0.24em]" style={{ color: "var(--ink-muted)" }}>
            y el equipo InterRenta
          </p>
        </div>
      </Reveal>
    </section>
  );
}

/** Ancla de la home: en el inicio desliza; desde otra página vuelve a "/". */
function HomeLink({ id, children }) {
  const { pathname } = useLocation();
  if (pathname === "/") return <a href={`#${id}`} className="ir-link-quiet">{children}</a>;
  return <Link to={`/#${id}`} className="ir-link-quiet">{children}</Link>;
}

/** compact: solo el pie (sin el llamado final ni la carta), para otras páginas. */
export default function SiteFooter({ compact = false }) {
  const year = new Date().getFullYear();
  return (
    <>
      {!compact && (<>
      {/* ── Llamado final ─────────────────────────────────────────────────── */}
      <section id="contacto" className="px-5 sm:px-8 py-24 sm:py-36" style={{ background: "var(--ink)" }}>
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Reveal><span className="ir-eyebrow">Contacto</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-8 text-[3rem] leading-[0.98] sm:text-7xl lg:text-[6.2rem]" style={{ color: "var(--text)" }}>
                Hablemos de <em>tu próximo hogar</em>.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-4">
            <p className="text-[0.98rem] leading-[1.75]" style={{ color: "var(--muted)" }}>
              Escríbenos lo que buscas o el inmueble que quieres arrendar o vender. Respondemos personalmente.
            </p>
            <a
              href={whatsappUrl("Hola, estoy interesado en sus servicios inmobiliarios.")}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="mt-8 inline-flex h-14 w-full items-center justify-center gap-3 rounded-full text-[1rem] font-semibold transition-colors duration-300 hover:bg-[var(--brass-light)] sm:w-auto sm:px-9"
              style={{ background: "var(--brass)", color: "var(--ink)" }}
            >
              <WhatsAppIcon className="h-5 w-5" />
              Escríbenos por WhatsApp
            </a>
            <p className="mt-6 text-[0.92rem]" style={{ color: "var(--muted)" }}>
              o llama al <a href="tel:+573195227378" className="ir-link" style={{ color: "var(--text)" }}>{PHONE_DISPLAY}</a>
            </p>
          </Reveal>
        </div>
      </section>

      <SeasonLetter />
      </>)}

      {/* ── Pie ──────────────────────────────────────────────────────────── */}
      <footer className="px-5 sm:px-8 pt-20 pb-28 sm:pb-12" style={{ background: "var(--ink)", borderTop: "1px solid var(--line)" }}>
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-12">
            <div className="col-span-2 lg:col-span-5">
              <p className="ir-display text-[2.6rem] leading-none" style={{ color: "var(--text)" }}>
                Inter<em>Renta</em>
              </p>
              <p className="mt-5 max-w-xs text-[0.92rem] leading-relaxed" style={{ color: "var(--muted)" }}>
                Conectamos confianza, gestionamos tranquilidad. Bienes raíces en el Oriente Antioqueño.
              </p>
            </div>

            <nav className="lg:col-span-2" aria-label="Secciones">
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em]" style={{ color: "var(--brass)" }}>Explora</p>
              <ul className="mt-5 space-y-3 text-[0.95rem]" style={{ color: "var(--text)" }}>
                <li><HomeLink id="propiedades">Propiedades</HomeLink></li>
                <li><HomeLink id="servicios">Servicios</HomeLink></li>
                <li><Link to="/nosotros" className="ir-link-quiet">Nosotros</Link></li>
                <li><HomeLink id="contacto">Contacto</HomeLink></li>
              </ul>
            </nav>

            <nav className="lg:col-span-2" aria-label="Zonas">
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em]" style={{ color: "var(--brass)" }}>Zonas</p>
              <ul className="mt-5 space-y-3 text-[0.95rem]" style={{ color: "var(--text)" }}>
                {ZONES.map(([n, to]) => (
                  <li key={to}><Link to={to} className="ir-link-quiet">{n}</Link></li>
                ))}
              </ul>
            </nav>

            <div className="col-span-2 lg:col-span-3">
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em]" style={{ color: "var(--brass)" }}>Contacto</p>
              <ul className="mt-5 space-y-3 text-[0.95rem]" style={{ color: "var(--text)" }}>
                <li className="flex items-center gap-2.5"><Phone size={17} className="flex-shrink-0" /><a href={`tel:+573195227378`} className="ir-link-quiet">{PHONE_DISPLAY}</a></li>
                <li className="flex items-center gap-2.5"><Mail size={17} className="flex-shrink-0" /><a href={`mailto:${EMAIL}`} className="ir-link-quiet break-all">{EMAIL}</a></li>
                <li className="flex gap-5 pt-1">
                  <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="ir-link-quiet">Instagram</a>
                  <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className="ir-link-quiet">Facebook</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-16 flex flex-col gap-3 border-t pt-8 text-[0.8rem] sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
            <p className="sm:pl-16">© {year} InterRenta · Oriente Antioqueño, Colombia</p>
            <p className="flex items-center gap-2 sm:pr-20">
              <span style={{ color: "var(--brass)" }}><Star size={10} /></span>
              Rionegro · Llanogrande · El Retiro · Envigado
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

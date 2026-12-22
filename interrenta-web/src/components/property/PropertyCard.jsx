/**
 * PropertyCard.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Ficha editorial: la foto manda (4:5), debajo los datos en tipografía,
 * sin cajas ni emojis. Toda la ficha abre la propiedad; el ícono de
 * WhatsApp consulta directo por ese código.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { Link } from "react-router-dom";
import { WhatsAppIcon } from "../ui/BrandIcons";
import { whatsappUrl } from "../../lib/contact";
import { Bed, Bath, Area, ArrowOut } from "../ui/Icons";

const STATUS = {
  disponible: { label: "Disponible", dot: "#7fb08a" },
  reservado: { label: "Reservado", dot: "#d9a441" },
  no_disponible: { label: "No disponible", dot: "#c46a5a" },
};

function niceType(t) {
  if (!t) return "Inmueble";
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}

/** Sectores guardados en MAYÚSCULAS → Tipo título. */
function niceText(s) {
  if (!s) return "";
  const t = s.trim();
  if (t !== t.toUpperCase()) return t;
  return t.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

function formatPrice(n) {
  if (!n) return "Consultar";
  return `$${Number(n).toLocaleString("es-CO")}`;
}

export default function PropertyCard({ property, index = 0 }) {
  const status = STATUS[property.status] || STATUS.disponible;
  const isRent = property.contract_type === "arriendo";
  const place = [niceText(property.subsector), niceText(property.sector)].filter(Boolean).join(", ");
  const facts = [
    property.bedrooms && { Icon: Bed, text: `${property.bedrooms} hab.` },
    property.bathrooms && { Icon: Bath, text: `${property.bathrooms} ${property.bathrooms === 1 ? "baño" : "baños"}` },
    property.area && { Icon: Area, text: `${property.area} m²` },
  ].filter(Boolean);

  return (
    <article className="group relative">
      <Link
        to={`/propiedades/${property.code}`}
        data-cursor="hover"
        className="block focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brass)]"
      >
        {/* Foto */}
        <div className="relative overflow-hidden rounded-[3px]" style={{ aspectRatio: "4 / 5", background: "var(--panel)" }}>
          {property.cover_url ? (
            <img
              src={property.cover_url}
              alt={`${property.title} – ${property.sector || "InterRenta"}`}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]"
              loading={index < 2 ? "eager" : "lazy"}
              decoding="async"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="ir-display text-5xl italic" style={{ color: "var(--line)" }}>IR</span>
            </div>
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{ background: "linear-gradient(to bottom, rgba(14,13,11,0.5) 0%, transparent 26%, transparent 72%, rgba(14,13,11,0.55) 100%)" }}
          />

          {/* Operación + estado */}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
            <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] backdrop-blur-md" style={{ color: "var(--brass-light)", background: "rgba(14,13,11,0.55)" }}>
              {isRent ? "Arriendo" : "Venta"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-white/90 backdrop-blur-md" style={{ background: "rgba(14,13,11,0.55)" }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.dot }} />
              {status.label}
            </span>
          </div>

          {/* Al pasar el mouse: sello "Ver inmueble" */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 hidden h-28 w-28 -translate-x-1/2 -translate-y-1/2 scale-75 flex-col items-center justify-center gap-1 rounded-full opacity-0 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-100 group-hover:opacity-100 md:flex"
            style={{ background: "rgba(201,164,92,0.92)", color: "var(--ink)", backdropFilter: "blur(4px)" }}
          >
            <ArrowOut size={22} />
            <span className="ir-display text-[1rem] italic">Ver inmueble</span>
          </span>

          {property.code && (
            <span className="ir-num absolute bottom-4 left-4 text-[12px] tracking-[0.16em] text-white/80">
              {property.code}
            </span>
          )}
        </div>

        {/* Datos */}
        <div className="pt-5">
          <p className="truncate text-[11.5px] font-semibold uppercase tracking-[0.22em]" style={{ color: "var(--muted)" }}>
            {niceType(property.property_type)}
            {place && <span className="font-normal normal-case tracking-normal"> · {place}</span>}
          </p>
          <h3
            className="ir-display mt-2 line-clamp-2 text-[1.4rem] leading-[1.18] transition-colors duration-300 group-hover:text-[var(--brass-light)]"
            style={{ color: "var(--text)", minHeight: "2.36em" }}
          >
            {property.title}
          </h3>
          {facts.length > 0 && (
            <p className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13.5px]" style={{ color: "var(--muted)" }}>
              {facts.map(({ Icon, text }) => (
                <span key={text} className="inline-flex items-center gap-1.5">
                  <Icon size={17} className="text-[var(--text)] opacity-80" />
                  {text}
                </span>
              ))}
            </p>
          )}
        </div>
      </Link>

      {/* Precio + consulta */}
      <div className="mt-4 flex items-end justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--line)" }}>
        <p className="leading-none" style={{ color: "var(--brass)" }}>
          <span className="ir-num text-[1.55rem]">{formatPrice(property.price)}</span>
          {isRent && property.price ? (
            <span className="ml-1.5 text-[13px]" style={{ color: "var(--muted)" }}>/ mes</span>
          ) : null}
        </p>
        <a
          href={whatsappUrl(`Hola, me interesa la propiedad ${property.code || ""}: ${property.title}`)}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor="hover"
          aria-label={`Consultar ${property.code || "esta propiedad"} por WhatsApp`}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border transition-colors duration-300 hover:border-[var(--brass)] hover:bg-[var(--brass)] hover:text-[var(--ink)]"
          style={{ borderColor: "var(--line)", color: "var(--brass)" }}
        >
          <WhatsAppIcon className="h-[17px] w-[17px]" />
        </a>
      </div>
    </article>
  );
}

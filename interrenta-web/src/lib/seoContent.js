/**
 * seoContent.js — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Título, descripción, datos estructurados y contenido HTML de cada página,
 * en un solo lugar y sin React. Lo usan:
 *   • las páginas en React (vía <Seo/>), para el navegador;
 *   • api/page.js, que entrega /propiedades/:code y los municipios YA ARMADOS
 *     (Google, WhatsApp y Facebook leen el HTML sin ejecutar JavaScript);
 *   • vite.config.js, que arma la portada al compilar.
 * Así lo que ve Google y lo que ve el visitante siempre coincide.
 *
 * Imports con extensión .js: este archivo también corre en Node.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, truncate, breadcrumbJsonLd } from "./seo.js";
import { MUNICIPIOS } from "../data/municipios.js";

export const WA_NUMBER = "573195227378";
export const PHONE_DISPLAY = "+57 319 522 7378";

const TYPE_LABEL = {
  apartamento: "Apartamento",
  casa: "Casa",
  oficina: "Oficina",
  lote: "Lote",
  local: "Local comercial",
  finca: "Finca",
  bodega: "Bodega",
};

/** Datos del negocio (schema.org). Sin dirección exacta: negocio de área de servicio. */
export const AGENT_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "@id": `${SITE_URL}/#inmobiliaria`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/favicon.png`,
  image: DEFAULT_OG_IMAGE,
  description:
    "Inmobiliaria del Oriente Antioqueño. Arriendo y venta de apartamentos, casas, fincas y locales en Rionegro, El Retiro, La Ceja, Guarne, Marinilla, San Vicente y Envigado.",
  telephone: PHONE_DISPLAY,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Rionegro",
    addressRegion: "Antioquia",
    addressCountry: "CO",
  },
  areaServed: [
    "Rionegro",
    "El Retiro",
    "La Ceja",
    "Guarne",
    "Marinilla",
    "El Carmen de Viboral",
    "San Vicente Ferrer",
    "Envigado",
    "Medellín",
  ].map((name) => ({ "@type": "City", name })),
  sameAs: ["https://www.instagram.com/ivan_toro_interrenta/"],
};

// ── Utilidades ───────────────────────────────────────────────────────────────
export function formatCOP(n) {
  const v = Math.round(Number(n) || 0);
  return "$" + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

function opLabel(p) {
  return p.contract_type === "venta" ? "Venta" : "Arriendo";
}

function typeLabel(p) {
  return TYPE_LABEL[p.property_type] || "Inmueble";
}

// "SAN ANTONIO DE PEREIRA" → "San Antonio de Pereira" (los sectores se guardan en mayúsculas)
const LOWER_WORDS = new Set(["de", "del", "la", "las", "los", "el", "y"]);
function niceName(s) {
  const t = String(s || "").trim();
  if (!t || t !== t.toUpperCase()) return t;
  return t
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && LOWER_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function placeOf(p) {
  return [p.subsector, p.sector].filter(Boolean).map(niceName).join(", ");
}

/** Portada + galería, sin repetidas (máx. 10 para Google). */
export function photosOf(p) {
  return [...new Set([p.cover_url, ...(p.gallery || [])].filter(Boolean))].slice(0, 10);
}

function priceText(p) {
  if (!p.price) return "";
  return formatCOP(p.price) + (p.contract_type === "venta" ? "" : "/mes");
}

// ── Propiedad ────────────────────────────────────────────────────────────────
export function propertySeo(p) {
  const cleanTitle = (p.title || "Propiedad").trim();
  const op = opLabel(p);
  const place = placeOf(p);
  const path = `/propiedades/${p.code}`;

  // "Apartamento en arriendo en San Antonio, Rionegro · 3 hab. · 2 baños · 85 m² · $2.500.000/mes."
  const facts = [
    `${typeLabel(p)} en ${op.toLowerCase()}${place ? ` en ${place}` : " en el Oriente Antioqueño"}`,
    p.bedrooms && `${p.bedrooms} hab.`,
    p.bathrooms && `${p.bathrooms} ${p.bathrooms === 1 ? "baño" : "baños"}`,
    p.area && `${p.area} m²`,
    priceText(p),
  ].filter(Boolean).join(" · ");
  const description = truncate(`${facts}. ${p.description || `Código ${p.code}. InterRenta, inmobiliaria del Oriente Antioqueño.`}`, 160);

  const listing = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: cleanTitle,
    url: `${SITE_URL}${path}`,
    description,
    ...(photosOf(p).length && { image: photosOf(p) }),
    ...(p.created_at && { datePosted: p.created_at }),
    ...(p.price && {
      offers: {
        "@type": "Offer",
        price: p.price,
        priceCurrency: "COP",
        availability:
          p.status === "disponible" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        businessFunction:
          p.contract_type === "venta"
            ? "http://purl.org/goodrelations/v1#Sell"
            : "http://purl.org/goodrelations/v1#LeaseOut",
        seller: { "@id": AGENT_JSON_LD["@id"] },
      },
    }),
    address: {
      "@type": "PostalAddress",
      ...(p.sector && { addressLocality: niceName(p.sector) }),
      addressRegion: "Antioquia",
      addressCountry: "CO",
    },
    ...(p.bedrooms && { numberOfBedrooms: p.bedrooms }),
    ...(p.bathrooms && { numberOfBathroomsTotal: p.bathrooms }),
    ...(p.area && { floorSize: { "@type": "QuantitativeValue", value: p.area, unitCode: "MTK" } }),
  };

  return {
    // Armado con los datos: el título del admin suele ser genérico ("Apartamento en Venta")
    title: `${typeLabel(p)} en ${op.toLowerCase()} en ${place || "el Oriente Antioqueño"} · ${p.code} | InterRenta`,
    description,
    path,
    image: p.cover_url || undefined,
    type: "article",
    jsonLd: [
      listing,
      breadcrumbJsonLd([
        { name: "Inicio", path: "/" },
        { name: "Propiedades", path: "/#propiedades" },
        { name: cleanTitle, path },
      ]),
    ],
  };
}

export function propertyBody(p) {
  const place = placeOf(p);
  const facts = [
    p.bedrooms && `${p.bedrooms} ${p.bedrooms === 1 ? "habitación" : "habitaciones"}`,
    p.bathrooms && `${p.bathrooms} ${p.bathrooms === 1 ? "baño" : "baños"}`,
    p.area && `${p.area} m²`,
  ].filter(Boolean);
  const wa = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    `Hola, me interesa la propiedad ${p.code}: ${p.title}. ¿Podemos agendar una visita?`,
  )}`;
  return `<main>
<nav><a href="/">Inicio</a> / <a href="/#propiedades">Propiedades</a> / ${esc(p.code)}</nav>
<h1>${esc(p.title)}</h1>
<p>${esc(opLabel(p))} · ${esc(typeLabel(p))}${place ? ` · ${esc(place)}` : ""}</p>
${p.price ? `<p><strong>${p.contract_type === "venta" ? "Precio de venta" : "Canon mensual"}: ${esc(priceText(p))}</strong></p>` : ""}
${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="${esc(`${p.title} – ${p.sector || "InterRenta"}`)}" width="1200" height="800" loading="lazy" />` : ""}
${facts.length ? `<ul>${facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
${photosOf(p).slice(1).map((src, i) => `<img src="${esc(src)}" alt="${esc(`${p.title} – foto ${i + 2}`)}" loading="lazy" />`).join("")}
${p.description ? `<h2>Sobre esta propiedad</h2><p>${esc(p.description)}</p>` : ""}
<p>Código ${esc(p.code)}. <a href="${esc(wa)}">Agendar visita por WhatsApp</a> · ${PHONE_DISPLAY}</p>
<p><a href="/">Ver más propiedades en el Oriente Antioqueño</a></p>
</main>`;
}

// ── Municipio ────────────────────────────────────────────────────────────────
export function municipioSeo(slug) {
  const c = MUNICIPIOS[slug];
  if (!c) return null;
  return {
    title: `Propiedades en ${c.nombre} – Arriendo y Venta | InterRenta`,
    description: c.descripcion,
    path: `/${slug}`,
    type: "website",
    jsonLd: [
      breadcrumbJsonLd([
        { name: "Inicio", path: "/" },
        { name: c.nombre, path: `/${slug}` },
      ]),
    ],
  };
}

/** Propiedades del municipio, con el mismo criterio que la página en React. */
export function inMunicipio(slug, p) {
  const c = MUNICIPIOS[slug];
  return !!c && (p.sector || "").toLowerCase().includes(c.keyword.toLowerCase());
}

function propertyList(properties) {
  if (!properties.length) return "";
  return `<ul>${properties
    .map(
      (p) =>
        `<li><a href="/propiedades/${esc(p.code)}">${esc(p.title)}</a> — ${esc(typeLabel(p))} en ${esc(
          opLabel(p).toLowerCase(),
        )}${placeOf(p) ? `, ${esc(placeOf(p))}` : ""}${p.price ? `, ${esc(priceText(p))}` : ""}</li>`,
    )
    .join("")}</ul>`;
}

function municipioLinks() {
  return `<ul>${Object.entries(MUNICIPIOS)
    .map(([slug, c]) => `<li><a href="/${slug}">Propiedades en ${esc(c.nombre)}</a></li>`)
    .join("")}</ul>`;
}

export function municipioBody(slug, properties) {
  const c = MUNICIPIOS[slug];
  return `<main>
<nav><a href="/">Inicio</a> / ${esc(c.nombre)}</nav>
<h1>Propiedades en arriendo y venta en ${esc(c.nombre)}</h1>
<p>${esc(c.descripcion)}</p>
<p>${esc(c.detalle)}</p>
<h2>Inmuebles disponibles en ${esc(c.nombre)}</h2>
${propertyList(properties) || "<p>Escríbenos y te ayudamos a encontrar lo que buscas en la zona.</p>"}
<h2>Otros municipios</h2>
${municipioLinks()}
<p>InterRenta · WhatsApp ${PHONE_DISPLAY}</p>
</main>`;
}

// ── Portada ──────────────────────────────────────────────────────────────────
export const HOME_SEO = {
  title: "InterRenta — Bienes Raíces Oriente Antioqueño | Arriendo y Venta",
  description:
    "Encuentra tu hogar ideal en el Oriente Antioqueño. Arriendo y venta de apartamentos, casas, fincas y locales en Rionegro, El Retiro, La Ceja, Guarne, San Vicente y Envigado.",
  path: "/",
  type: "website",
  jsonLd: [AGENT_JSON_LD],
};

export function homeBody(properties) {
  return `<main>
<h1>InterRenta: inmobiliaria en el Oriente Antioqueño</h1>
<p>Arriendo y venta de apartamentos, casas, fincas, lotes y locales en Rionegro, Llanogrande, El Retiro, La Ceja, Guarne, Marinilla, San Vicente y Envigado. Te acompañamos en todo el proceso.</p>
<h2>Propiedades disponibles</h2>
${propertyList(properties)}
<h2>Busca por municipio</h2>
${municipioLinks()}
<p>Contacto: WhatsApp ${PHONE_DISPLAY} · <a href="/nosotros">Quiénes somos</a></p>
</main>`;
}

// ── Inyección en el HTML de la app ───────────────────────────────────────────
function headTags({ title, description, path, image, type = "website", jsonLd = [] }) {
  const url = `${SITE_URL}${path}`;
  const img = image || DEFAULT_OG_IMAGE;
  const blocks = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
  // data-static-seo: main.jsx los quita al montar y react-helmet pone los suyos
  const m = (attr, key, content) => `<meta data-static-seo ${attr}="${key}" content="${esc(content)}" />`;
  return [
    m("name", "description", description),
    `<link data-static-seo rel="canonical" href="${esc(url)}" />`,
    m("property", "og:title", title),
    m("property", "og:description", description),
    m("property", "og:type", type),
    m("property", "og:url", url),
    m("property", "og:image", img),
    m("property", "og:site_name", SITE_NAME),
    m("property", "og:locale", "es_CO"),
    m("name", "twitter:card", "summary_large_image"),
    m("name", "twitter:title", title),
    m("name", "twitter:description", description),
    m("name", "twitter:image", img),
    ...blocks.map(
      (b) =>
        `<script data-static-seo type="application/ld+json">${JSON.stringify(b).replace(/</g, "\\u003c")}</script>`,
    ),
  ].join("\n    ");
}

/**
 * Devuelve el HTML de la app con el <head> y el contenido de la página.
 * El contenido queda bajo el splash (.boot) y React lo reemplaza al montar.
 */
export function renderHtml(template, seo, bodyHtml = "") {
  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(seo.title)}</title>`)
    .replace(/[ \t]*<script data-static-seo[^>]*>[\s\S]*?<\/script>\s*/g, "")
    .replace(/[ \t]*<(meta|link) data-static-seo[^>]*>\s*/g, "")
    .replace("</head>", `    ${headTags(seo)}\n  </head>`)
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, `<!--seo:start-->${bodyHtml}<!--seo:end-->`);
}

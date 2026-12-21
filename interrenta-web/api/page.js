/* global process */
/**
 * api/page.js — Función serverless de Vercel
 * ──────────────────────────────────────────────────────────────────────────────
 * Entrega /propiedades/:code y las páginas de municipio con el HTML YA ARMADO:
 * título, descripción, foto para compartir, datos estructurados y el texto de
 * la página. Antes todas las URLs devolvían el mismo index.html genérico y
 * Google/WhatsApp/Facebook no veían nada de la propiedad sin ejecutar JS.
 *
 * Es la misma app: el navegador carga el JavaScript de siempre y React
 * reemplaza este contenido al montar.
 *
 * vercel.json: rewrites → /api/page?tipo=propiedad&code=… | tipo=municipio&slug=…
 * Se cachea 5 min en el CDN (cada deploy nuevo lo limpia).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  renderHtml,
  propertySeo,
  propertyBody,
  municipioSeo,
  municipioBody,
  inMunicipio,
} from "../src/lib/seoContent.js";

let templateCache = null;

/** El index.html compilado (con los <script> de la app). */
async function getTemplate(req) {
  if (templateCache) return templateCache;
  // 1) Incluido en la función (vercel.json → functions.includeFiles)
  for (const file of [
    path.join(process.cwd(), "dist", "index.html"),
    path.join(process.cwd(), "interrenta-web", "dist", "index.html"),
  ]) {
    try {
      templateCache = await readFile(file, "utf8");
      return templateCache;
    } catch {
      /* sigue */
    }
  }
  // 2) El mismo archivo servido como estático por este deploy
  const res = await fetch(`https://${req.headers.host}/index.html`);
  if (!res.ok) throw new Error(`index.html: HTTP ${res.status}`);
  templateCache = await res.text();
  return templateCache;
}

async function supabaseGet(query) {
  const url = `${process.env.VITE_SUPABASE_URL}/rest/v1/properties?${query}`;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`Supabase: HTTP ${res.status}`);
  return res.json();
}

function send(res, status, html, cache = true) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader(
    "Cache-Control",
    cache ? "public, max-age=0, s-maxage=300, stale-while-revalidate=86400" : "no-store",
  );
  return res.status(status).send(html);
}

export default async function handler(req, res) {
  const { tipo, code, slug } = req.query;
  let template;
  try {
    template = await getTemplate(req);
  } catch (err) {
    console.error("page: sin plantilla:", err.message);
    return res.status(500).send("Error cargando la página");
  }

  try {
    if (tipo === "propiedad" && /^[A-Za-z0-9_-]{1,40}$/.test(code || "")) {
      const [property] = await supabaseGet(`select=*&code=eq.${encodeURIComponent(code)}&limit=1`);
      if (!property) {
        const html = renderHtml(template, {
          title: "Propiedad no encontrada | InterRenta",
          description: "Esta propiedad ya no está publicada. Mira las demás propiedades de InterRenta en el Oriente Antioqueño.",
          path: `/propiedades/${code}`,
        }).replace("</head>", '    <meta name="robots" content="noindex" />\n  </head>');
        return send(res, 404, html);
      }
      return send(res, 200, renderHtml(template, propertySeo(property), propertyBody(property)));
    }

    // Rutas que no existen: 404 de verdad (antes respondían 200 y Google las
    // marcaba como "soft 404"). React muestra igual su página de no encontrado.
    if (tipo === "noexiste") {
      const html = renderHtml(template, {
        title: "Página no encontrada | InterRenta",
        description: "Esta página no existe. Mira las propiedades de InterRenta en el Oriente Antioqueño.",
        path: "/",
      }).replace("</head>", '    <meta name="robots" content="noindex" />\n  </head>');
      return send(res, 404, html);
    }

    if (tipo === "municipio" && municipioSeo(slug)) {
      const all = await supabaseGet("select=code,title,price,contract_type,property_type,sector,subsector,status&status=neq.no_disponible&order=created_at.desc");
      const list = all.filter((p) => inMunicipio(slug, p));
      return send(res, 200, renderHtml(template, municipioSeo(slug), municipioBody(slug, list)));
    }
  } catch (err) {
    // Si Supabase falla, la app igual funciona: se entrega sin el contenido
    console.error("page:", err.message);
    return send(res, 200, template, false);
  }

  return send(res, 200, template, false);
}

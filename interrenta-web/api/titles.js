/* global process */
/**
 * api/titles.js — Función serverless de Vercel
 * ──────────────────────────────────────────────────────────────────────────────
 * Sugiere títulos para las propiedades, pensados para Google y para el cliente:
 * "Apartamento con terraza de 72 m² en Sajonia, Rionegro".
 *
 * Solo para el admin: exige el token de sesión de Supabase y que el perfil
 * tenga role = 'admin' (así nadie más gasta la cuenta de OpenAI).
 * Si OpenAI no responde, devuelve títulos armados con los datos.
 *
 * POST { properties: [{ code, title, description, property_type, contract_type,
 *        sector, subsector, bedrooms, bathrooms, area }] }  (máx. 40)
 * →    { titles: [{ code, title }], source: "ia" | "datos" }
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { createClient } from "@supabase/supabase-js";

const MODEL = "gpt-4o-mini";
const MAX_PROPERTIES = 40;

const TYPE_LABEL = {
  apartamento: "Apartamento",
  casa: "Casa",
  oficina: "Oficina",
  lote: "Lote",
  local: "Local comercial",
  finca: "Finca",
  bodega: "Bodega",
};

const SYSTEM_PROMPT = `Eres el editor de una inmobiliaria del Oriente Antioqueño (Colombia), InterRenta.
Escribes el TÍTULO de cada inmueble para su página web: debe ayudar a aparecer en Google y atraer al cliente.
Reglas:
- Español de Colombia, entre 35 y 65 caracteres.
- Estructura: [Tipo] + [mejor característica real] + "en" + [Sector/barrio], [Municipio]. Ej: "Apartamento con terraza de 72 m² en Sajonia, Rionegro", "Casa campestre con vista en La María, El Retiro", "Local comercial en arriendo en el centro de Rionegro".
- Incluye "en arriendo" o "en venta" solo si cabe sin pasar de 65 caracteres; si no, prioriza la característica.
- La característica SOLO puede salir de los datos o de la descripción (terraza, piscina, vista, parqueadero, área, estudio, chimenea, jardín, conjunto cerrado…). NUNCA inventes nada.
- Nombres propios con mayúscula inicial (nada de MAYÚSCULAS sostenidas), sin emojis, sin signos de exclamación, sin la palabra "InterRenta", sin precio, sin el código.
- Si el sector y el municipio son el mismo, nómbralo una vez.
Devuelve un título por cada código recibido.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    titles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: { code: { type: "string" }, title: { type: "string" } },
        required: ["code", "title"],
      },
    },
  },
  required: ["titles"],
};

const LOWER = new Set(["de", "del", "la", "las", "los", "el", "y", "en"]);
function niceName(s) {
  const t = String(s || "").trim();
  if (!t || t !== t.toUpperCase()) return t;
  return t
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && LOWER.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Título sin IA, solo con los datos. */
function fallbackTitle(p) {
  const tipo = TYPE_LABEL[p.property_type] || "Inmueble";
  const op = p.contract_type === "venta" ? "en venta" : "en arriendo";
  const sub = niceName(p.subsector);
  const sec = niceName(p.sector);
  const place = [sub, sec].filter((x, i, a) => x && a.findIndex((y) => y?.toLowerCase() === x.toLowerCase()) === i).join(", ");
  const area = p.area ? ` de ${p.area} m²` : "";
  return `${tipo}${area} ${op}${place ? ` en ${place}` : ""}`.slice(0, 80);
}

function clean(p) {
  const str = (v, n) => (v == null ? null : String(v).slice(0, n));
  return {
    code: str(p.code, 20),
    titulo_actual: str(p.title, 120),
    tipo: str(p.property_type, 30),
    operacion: str(p.contract_type, 20),
    municipio: str(p.sector, 60),
    sector: str(p.subsector, 60),
    habitaciones: Number(p.bedrooms) || null,
    banos: Number(p.bathrooms) || null,
    area_m2: Number(p.area) || null,
    descripcion: str(p.description, 900),
  };
}

async function isAdmin(token) {
  if (!token) return false;
  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return false;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  return profile?.role === "admin";
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  try {
    if (!(await isAdmin(token))) return res.status(401).json({ error: "Solo para administradores" });
  } catch {
    return res.status(401).json({ error: "No se pudo verificar la sesión" });
  }

  const list = Array.isArray(req.body?.properties) ? req.body.properties.slice(0, MAX_PROPERTIES) : [];
  const props = list.filter((p) => p && p.code);
  if (!props.length) return res.status(400).json({ error: "No hay propiedades" });

  const fallback = () =>
    res.status(200).json({ titles: props.map((p) => ({ code: p.code, title: fallbackTitle(p) })), source: "datos" });

  if (!process.env.OPENAI_API_KEY) return fallback();

  try {
    const oa = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        max_tokens: 60 * props.length + 100,
        response_format: { type: "json_schema", json_schema: { name: "titulos", strict: true, schema: SCHEMA } },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: JSON.stringify(props.map(clean)) },
        ],
      }),
    });
    if (!oa.ok) throw new Error(`OpenAI HTTP ${oa.status}`);
    const data = await oa.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}");
    const byCode = new Map((parsed.titles || []).map((t) => [t.code, String(t.title || "").trim()]));
    return res.status(200).json({
      titles: props.map((p) => ({ code: p.code, title: byCode.get(p.code) || fallbackTitle(p) })),
      source: "ia",
    });
  } catch (err) {
    console.error("titles:", err.message);
    return fallback();
  }
}

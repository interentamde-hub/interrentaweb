/* global process, Buffer */
/**
 * api/docs.js — Portal de documentación (documentacion.interrenta.com)
 * ──────────────────────────────────────────────────────────────────────────────
 * La persona (vendedor o comprador) entra con su enlace único y sube documentos;
 * los archivos van DIRECTO a Google Drive de InterRenta:
 *
 *   InterRenta · Documentación / IR00012 · <título> / Vendedor | Comprador / …
 *
 * Acciones (?a=…):
 *   GET  link    ?t=token                 → inmueble, respuestas y archivos
 *   POST save    { t, answers }           → guarda lo escrito (borrador)
 *   POST start   { t, item, name, mime, size } → abre la subida en Drive → { upload }
 *   PUT  chunk   ?t&item&upload&start&total   (cuerpo: trozo del archivo, ≤ 3 MB)
 *                → { done:false } o { done:true, file }
 *   POST remove  { t, id }                → quita un archivo (va a la papelera de Drive)
 *   POST submit  { t, answers }           → guarda y deja el resumen en Drive
 *
 * Los archivos pasan en trozos porque Vercel no acepta cuerpos de más de 4,5 MB.
 *
 * Variables de entorno (Vercel):
 *   SUPABASE_SERVICE_ROLE_KEY   llave de servicio de Supabase (solo servidor)
 *   GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN
 *       cliente OAuth de Google y el permiso de la cuenta de Drive de InterRenta
 *       (scope drive.file: la app solo ve lo que ella misma crea).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { createClient } from "@supabase/supabase-js";
import { CHECKLISTS, CENTRALES_TEXT, findItem, isVisible, answerText } from "../src/lib/docsChecklist.js";

const MAX_FILE = 25 * 1024 * 1024; // 25 MB por archivo
const MAX_FILES_PER_ITEM = 10;
const UPLOAD_PREFIX = "https://www.googleapis.com/upload/drive/v3/files?";
const ALLOWED = /^(application\/pdf|image\/(jpeg|png|webp|heic|heif|gif)|application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document))$/i;
const ROOT_NAME = "InterRenta · Documentación";

// ── Supabase (servidor) ──────────────────────────────────────────────────────
function db() {
  return createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

async function getLink(sb, token) {
  if (!/^[a-f0-9]{32}$/.test(token || "")) return null;
  const { data } = await sb
    .from("doc_links")
    .select("id, token, role, active, answers, drive_folder_id, drive_doc_id, submitted_at, property_id, properties(id, code, title, cover_url, sector, subsector, property_type, contract_type)")
    .eq("token", token)
    .maybeSingle();
  if (!data || !data.active || !CHECKLISTS[data.role]) return null;
  return data;
}

async function listFiles(sb, linkId) {
  const { data } = await sb
    .from("doc_files")
    .select("id, item, name, mime, size, created_at")
    .eq("link_id", linkId)
    .order("created_at");
  return data || [];
}

/** Solo guarda respuestas de ítems que existen y no son archivos; texto recortado. */
function cleanAnswers(checklist, input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  for (const section of checklist.sections) {
    for (const item of section.items) {
      if (item.optional && input[`${item.id}__na`] === true) out[`${item.id}__na`] = true;
      if (item.type === "file") continue;
      const v = input[item.id];
      if (item.type === "multi" && Array.isArray(v)) {
        const valid = item.options.map((o) => o.value);
        out[item.id] = v.filter((x) => valid.includes(x)).slice(0, 12);
      } else if (item.type === "choice" && typeof v === "string") {
        if (item.options.some((o) => o.value === v)) out[item.id] = v;
      } else if (typeof v === "string") {
        out[item.id] = v.slice(0, item.long ? 2000 : 300);
      }
    }
  }
  if (input.__autorizacion === true) out.__autorizacion = true;
  if (input.__centrales === true) out.__centrales = true;
  return out;
}

/**
 * Constancia de cada autorización: fecha e IP de cuando se marcó por primera
 * vez. La pone el servidor (el navegador no puede inventarla) y se conserva
 * mientras siga marcada.
 */
function stampConsents(answers, previous, req) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || null;
  for (const key of ["__autorizacion", "__centrales"]) {
    if (!answers[key]) continue;
    if (previous?.[`${key}_at`]) {
      answers[`${key}_at`] = previous[`${key}_at`];
      answers[`${key}_ip`] = previous[`${key}_ip`] ?? null;
    } else {
      answers[`${key}_at`] = new Date().toISOString();
      answers[`${key}_ip`] = ip;
    }
  }
  return answers;
}

const fmtFecha = (iso) =>
  new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "long", timeStyle: "short" });

// ── Google Drive ─────────────────────────────────────────────────────────────
let cachedToken = null;
async function googleToken() {
  if (cachedToken && cachedToken.exp > Date.now() + 60_000) return cachedToken.value;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN || "",
      grant_type: "refresh_token",
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) throw new Error(`Google no dio acceso (${json.error || res.status})`);
  cachedToken = { value: json.access_token, exp: Date.now() + (json.expires_in || 3000) * 1000 };
  return cachedToken.value;
}

async function drive(path, { method = "GET", body, headers = {} } = {}) {
  const token = await googleToken();
  const res = await fetch(`https://www.googleapis.com/drive/v3/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Drive ${res.status}: ${json.error?.message || "error"}`);
  return json;
}

const q = (s) => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

/** Busca una carpeta creada por la app con esas marcas; si no existe, la crea. */
async function ensureFolder(name, marks, parent) {
  const query = [
    "mimeType='application/vnd.google-apps.folder'",
    "trashed=false",
    ...Object.entries(marks).map(([k, v]) => `appProperties has { key='${q(k)}' and value='${q(v)}' }`),
  ].join(" and ");
  const found = await drive(`files?q=${encodeURIComponent(query)}&fields=files(id)&pageSize=1&spaces=drive`);
  if (found.files?.[0]?.id) return found.files[0].id;
  const created = await drive("files?fields=id", {
    method: "POST",
    body: { name, mimeType: "application/vnd.google-apps.folder", appProperties: marks, ...(parent ? { parents: [parent] } : {}) },
  });
  return created.id;
}

const cleanName = (s) => String(s || "").replace(/[\\/:*?"<>|\n\r]+/g, " ").replace(/\s+/g, " ").trim();

/** Carpeta Vendedor/Comprador del inmueble (la crea la primera vez y la recuerda). */
async function roleFolder(sb, link) {
  if (link.drive_folder_id) return link.drive_folder_id;
  const p = link.properties || {};
  const root = await ensureFolder(ROOT_NAME, { ir: "root" });
  const propName = cleanName([p.code, p.title].filter(Boolean).join(" · ")).slice(0, 120) || "Inmueble";
  const prop = await ensureFolder(propName, { ir: "prop", pid: link.property_id }, root);
  const folder = await ensureFolder(CHECKLISTS[link.role].folder, { ir: "role", pid: link.property_id, role: link.role }, prop);
  await sb.from("doc_links").update({ drive_folder_id: folder }).eq("id", link.id);
  return folder;
}

// ── Utilidades HTTP ──────────────────────────────────────────────────────────
function readRaw(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("Trozo demasiado grande"));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Resumen de lo diligenciado como documento de Google, en la carpeta de la persona. */
function summaryHtml(link, checklist, answers, files) {
  const p = link.properties || {};
  const byItem = {};
  for (const f of files) (byItem[f.item] ||= []).push(f.name);
  const fecha = new Date().toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "long", timeStyle: "short" });
  let html = `<h1>InterRenta · ${esc(checklist.label)}</h1>`;
  html += `<p><b>Inmueble:</b> ${esc([p.code, p.title].filter(Boolean).join(" · "))}<br><b>Enviado:</b> ${esc(fecha)}</p>`;
  checklist.sections.forEach((section, i) => {
    html += `<h2>${i + 1}. ${esc(section.title)}</h2><ul>`;
    for (const item of section.items) {
      if (!isVisible(item, answers)) continue;
      let value;
      if (item.type === "file") {
        value = answers[`${item.id}__na`] ? "No aplica" : byItem[item.id]?.length ? `${byItem[item.id].length} archivo(s): ${byItem[item.id].join(", ")}` : "Pendiente";
      } else {
        value = answerText(item, answers) || "Pendiente";
      }
      html += `<li><b>${esc(item.label)}:</b> ${esc(value).replace(/\n/g, "<br>")}</li>`;
    }
    html += `</ul>`;
  });
  if (checklist.consent === "centrales") {
    html += `<h2>Autorización de consulta en centrales de riesgo y tratamiento de datos</h2>`;
    html += CENTRALES_TEXT.map((t) => `<p>${esc(t)}</p>`).join("");
    html += answers.__centrales
      ? `<p><b>AUTORIZÓ</b> expresamente la consulta y el tratamiento de sus datos el ${esc(fmtFecha(answers.__centrales_at || Date.now()))}${answers.__centrales_ip ? ` (IP ${esc(answers.__centrales_ip)})` : ""}.</p>`
      : `<p><b>NO ha autorizado</b> la consulta en centrales de riesgo.</p>`;
  } else {
    html += `<p><i>Autorizó el tratamiento de sus datos personales (Ley 1581 de 2012): ${answers.__autorizacion ? `Sí, el ${esc(fmtFecha(answers.__autorizacion_at || Date.now()))}` : "No"}.</i></p>`;
  }
  return `<html><head><meta charset="utf-8"></head><body>${html}</body></html>`;
}

async function writeSummary(sb, link, checklist, answers, files) {
  const folder = await roleFolder(sb, link);
  const token = await googleToken();
  if (link.drive_doc_id) {
    // El resumen anterior va a la papelera; queda solo el más reciente.
    await drive(`files/${link.drive_doc_id}`, { method: "PATCH", body: { trashed: true } }).catch(() => {});
  }
  const boundary = "ir" + Math.random().toString(36).slice(2);
  const meta = {
    name: `Información diligenciada · ${checklist.label}`,
    mimeType: "application/vnd.google-apps.document",
    parents: [folder],
  };
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
    `--${boundary}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n${summaryHtml(link, checklist, answers, files)}\r\n--${boundary}--`;
  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Drive ${res.status}: ${json.error?.message || "error"}`);
  return json.id;
}

// ── Handler ──────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "El portal todavía no está configurado." });
  }

  const action = String(req.query.a || "");
  const sb = db();

  try {
    // ── Ver el enlace ────────────────────────────────────────────────────────
    if (action === "link" && req.method === "GET") {
      const link = await getLink(sb, String(req.query.t || ""));
      if (!link) return res.status(404).json({ error: "Este enlace no existe o ya no está activo." });
      const files = await listFiles(sb, link.id);
      const p = link.properties || {};
      return res.status(200).json({
        role: link.role,
        answers: link.answers || {},
        submittedAt: link.submitted_at,
        property: {
          code: p.code, title: p.title, cover: p.cover_url, sector: p.sector, subsector: p.subsector,
          type: p.property_type, contract: p.contract_type,
        },
        files,
      });
    }

    // ── Subir un trozo (cuerpo binario: no se toca req.body) ────────────────
    if (action === "chunk" && req.method === "PUT") {
      const link = await getLink(sb, String(req.query.t || ""));
      if (!link) return res.status(404).json({ error: "Enlace no válido" });
      const item = findItem(CHECKLISTS[link.role], String(req.query.item || ""));
      const upload = String(req.query.upload || "");
      const start = Number(req.query.start);
      const total = Number(req.query.total);
      if (!item || item.type !== "file" || !upload.startsWith(UPLOAD_PREFIX) || !Number.isFinite(start) || !(total > 0) || total > MAX_FILE) {
        return res.status(400).json({ error: "Subida no válida" });
      }
      const buf = await readRaw(req, 4 * 1024 * 1024);
      if (!buf.length || start + buf.length > total) return res.status(400).json({ error: "Trozo no válido" });
      const end = start + buf.length - 1;
      const up = await fetch(upload, {
        method: "PUT",
        headers: { "Content-Length": String(buf.length), "Content-Range": `bytes ${start}-${end}/${total}` },
        body: buf,
      });
      if (up.status === 308) return res.status(200).json({ done: false, next: end + 1 });
      const file = await up.json().catch(() => ({}));
      if (!up.ok || !file.id) return res.status(502).json({ error: "Google Drive no recibió el archivo. Intenta de nuevo." });
      const { data: row, error } = await sb
        .from("doc_files")
        .insert({ link_id: link.id, item: item.id, name: file.name, mime: file.mimeType, size: Number(file.size) || total, drive_file_id: file.id })
        .select("id, item, name, mime, size, created_at")
        .single();
      if (error) throw error;
      await sb.from("doc_links").update({ updated_at: new Date().toISOString() }).eq("id", link.id);
      return res.status(200).json({ done: true, file: row });
    }

    if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
    const body = req.body || {};
    const link = await getLink(sb, String(body.t || ""));
    if (!link) return res.status(404).json({ error: "Este enlace no existe o ya no está activo." });
    const checklist = CHECKLISTS[link.role];

    // ── Guardar borrador ─────────────────────────────────────────────────────
    if (action === "save") {
      const answers = stampConsents(cleanAnswers(checklist, body.answers), link.answers, req);
      await sb.from("doc_links").update({ answers, updated_at: new Date().toISOString() }).eq("id", link.id);
      return res.status(200).json({ ok: true });
    }

    // ── Abrir una subida ─────────────────────────────────────────────────────
    if (action === "start") {
      const item = findItem(checklist, String(body.item || ""));
      const size = Number(body.size);
      const mime = String(body.mime || "");
      if (!item || item.type !== "file") return res.status(400).json({ error: "Documento no válido" });
      if (!(size > 0) || size > MAX_FILE) return res.status(400).json({ error: "El archivo pesa más de 25 MB." });
      if (!ALLOWED.test(mime)) return res.status(400).json({ error: "Sube un PDF, una foto (JPG, PNG, HEIC) o un Word." });
      const { count } = await sb.from("doc_files").select("id", { count: "exact", head: true }).eq("link_id", link.id).eq("item", item.id);
      if ((count || 0) >= MAX_FILES_PER_ITEM) return res.status(400).json({ error: "Ya hay demasiados archivos en este documento." });

      const folder = await roleFolder(sb, link);
      const ext = (String(body.name || "").match(/\.[a-z0-9]{2,5}$/i) || [""])[0].toLowerCase();
      const name = cleanName(`${item.label}${count ? ` (${count + 1})` : ""}${ext}`).slice(0, 150);
      const token = await googleToken();
      const init = await fetch(`${UPLOAD_PREFIX}uploadType=resumable&fields=id,name,mimeType,size`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Type": mime,
          "X-Upload-Content-Length": String(size),
        },
        body: JSON.stringify({ name, parents: [folder], description: `Original: ${cleanName(body.name).slice(0, 200)}` }),
      });
      const upload = init.headers.get("location");
      if (!init.ok || !upload) return res.status(502).json({ error: "Google Drive no abrió la subida. Intenta de nuevo." });
      return res.status(200).json({ upload });
    }

    // ── Quitar un archivo ────────────────────────────────────────────────────
    if (action === "remove") {
      const { data: file } = await sb.from("doc_files").select("id, drive_file_id").eq("id", String(body.id || "")).eq("link_id", link.id).maybeSingle();
      if (!file) return res.status(404).json({ error: "Archivo no encontrado" });
      await drive(`files/${file.drive_file_id}`, { method: "PATCH", body: { trashed: true } }).catch(() => {});
      await sb.from("doc_files").delete().eq("id", file.id);
      return res.status(200).json({ ok: true });
    }

    // ── Enviar ───────────────────────────────────────────────────────────────
    if (action === "submit") {
      const answers = stampConsents(cleanAnswers(checklist, body.answers), link.answers, req);
      if (checklist.consent === "centrales" ? !answers.__centrales : !answers.__autorizacion) {
        return res.status(400).json({ error: "Falta la autorización para continuar." });
      }
      const files = await listFiles(sb, link.id);
      const docId = await writeSummary(sb, link, checklist, answers, files);
      const now = new Date().toISOString();
      await sb.from("doc_links").update({ answers, drive_doc_id: docId, submitted_at: now, updated_at: now }).eq("id", link.id);
      return res.status(200).json({ ok: true, submittedAt: now });
    }

    return res.status(400).json({ error: "Acción no válida" });
  } catch (err) {
    console.error("[docs]", action, err?.message || err);
    return res.status(500).json({ error: "Algo falló de nuestro lado. Intenta de nuevo en un momento." });
  }
}

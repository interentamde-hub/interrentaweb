/* global process */
/**
 * Constancia de recibido en PDF del portal de documentos.
 *
 * Se genera en el servidor al enviar: se guarda en la carpeta de Drive de la
 * persona (es el expediente de InterRenta) y la persona la descarga.
 * Fuentes de la marca (Fraunces y Hanken Grotesk, licencia OFL) y logo en
 * api/_assets.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, rgb, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { CENTRALES_TEXT, isVisible, answerText } from "../../src/lib/docsChecklist.js";

// ── Paleta (la misma del portal) ─────────────────────────────────────────────
const C = {
  ink: rgb(0.11, 0.1, 0.086),
  muted: rgb(0.43, 0.4, 0.36),
  line: rgb(0.905, 0.886, 0.847),
  paper: rgb(0.965, 0.957, 0.937),
  accent: rgb(0.541, 0.416, 0.184),
  gold: rgb(0.788, 0.643, 0.361),
  ok: rgb(0.184, 0.42, 0.31),
  white: rgb(1, 1, 1),
};

const W = 595.28; // A4
const H = 841.89;
const M = 48; // margen

const TYPE_LABEL = {
  apartamento: "Apartamento", casa: "Casa", oficina: "Oficina", lote: "Lote",
  local: "Local comercial", finca: "Finca", bodega: "Bodega",
};
const ROLE_ABBR = { vendedor: "VEN", comprador: "COM", arrendatario: "ARR", deudor: "DEU" };

function asset(name) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [path.join(here, "..", "_assets", name), path.join(process.cwd(), "api", "_assets", name)];
  for (const p of candidates) {
    try {
      return fs.readFileSync(p);
    } catch {
      /* siguiente */
    }
  }
  throw new Error(`Falta el archivo ${name}`);
}

export const fmtFecha = (iso) =>
  new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "long", timeStyle: "short" });

export function radicado(link) {
  const code = link.properties?.code || "IR";
  return `${code}-${ROLE_ABBR[link.role] || "DOC"}-${link.id.replace(/-/g, "").slice(0, 5).toUpperCase()}`;
}

/** Foto del inmueble (solo JPG o PNG, que es lo que pdf-lib sabe incrustar). */
export async function fetchCover(url) {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.length > 6 * 1024 * 1024) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8) return { type: "jpg", bytes: buf };
    if (buf[0] === 0x89 && buf[1] === 0x50) return { type: "png", bytes: buf };
  } catch {
    /* sin foto */
  }
  return null;
}

/**
 * @param link       fila de doc_links con properties
 * @param checklist  CHECKLISTS[role]
 * @param answers    respuestas limpias (con __*_at / __*_ip)
 * @param files      archivos [{ item, name, size }]
 * @param cover      resultado de fetchCover
 * @param sentAt     ISO de envío
 */
export async function buildConstancia({ link, checklist, answers, files, cover, sentAt, stats }) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const F = {
    reg: await pdf.embedFont(asset("HankenGrotesk-Regular.ttf"), { subset: true }),
    semi: await pdf.embedFont(asset("HankenGrotesk-SemiBold.ttf"), { subset: true }),
    serif: await pdf.embedFont(asset("Fraunces-Medium.ttf"), { subset: true }),
  };
  const logo = await pdf.embedPng(asset("logo.png"));
  let photo = null;
  if (cover) {
    try {
      photo = cover.type === "jpg" ? await pdf.embedJpg(cover.bytes) : await pdf.embedPng(cover.bytes);
    } catch {
      photo = null;
    }
  }

  const p = link.properties || {};
  const rad = radicado(link);
  pdf.setTitle(`Constancia de recibido ${rad}`);
  pdf.setAuthor("InterRenta");
  pdf.setSubject(checklist.title);
  pdf.setCreator("documentacion.interrenta.com");
  pdf.setCreationDate(new Date(sentAt));

  let page;
  let y;

  // ── Utilidades de texto ────────────────────────────────────────────────────
  const clean = (s) => String(s ?? "").replace(/\t/g, " ").replace(/[^\S\n]+/g, " ");
  function wrap(text, font, size, width) {
    const out = [];
    for (const para of clean(text).split("\n")) {
      let line = "";
      for (const word of para.split(" ")) {
        const test = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(test, size) <= width) line = test;
        else {
          if (line) out.push(line);
          // palabra más larga que la línea: se corta
          let w = word;
          while (font.widthOfTextAtSize(w, size) > width && w.length > 1) {
            let cut = w.length - 1;
            while (cut > 1 && font.widthOfTextAtSize(w.slice(0, cut), size) > width) cut--;
            out.push(w.slice(0, cut));
            w = w.slice(cut);
          }
          line = w;
        }
      }
      out.push(line);
    }
    return out;
  }
  const text = (s, x, yy, font, size, color = C.ink) => page.drawText(clean(s), { x, y: yy, font, size, color });
  const spaced = (s, x, yy, font, size, color, tracking = 1.1) => {
    let cx = x;
    for (const ch of s) {
      page.drawText(ch, { x: cx, y: yy, font, size, color });
      cx += font.widthOfTextAtSize(ch, size) + tracking;
    }
    return cx - x;
  };
  const spacedWidth = (s, font, size, tracking = 1.1) =>
    [...s].reduce((w, ch) => w + font.widthOfTextAtSize(ch, size) + tracking, 0) - tracking;

  function check(x, yy, r, fill) {
    page.drawCircle({ x, y: yy, size: r, color: fill });
    page.drawLine({ start: { x: x - r * 0.45, y: yy + r * 0.02 }, end: { x: x - r * 0.1, y: yy - r * 0.35 }, thickness: 1.3, color: C.white });
    page.drawLine({ start: { x: x - r * 0.1, y: yy - r * 0.35 }, end: { x: x + r * 0.5, y: yy + r * 0.4 }, thickness: 1.3, color: C.white });
  }

  // ── Páginas ────────────────────────────────────────────────────────────────
  function newPage(first) {
    page = pdf.addPage([W, H]);
    if (first) {
      const lh = 58;
      const lw = (logo.width / logo.height) * lh;
      page.drawImage(logo, { x: M - 4, y: H - M - lh + 8, width: lw, height: lh });
      const k = "CONSTANCIA DE RECIBIDO";
      spaced(k, W - M - spacedWidth(k, F.semi, 7.5), H - M - 6, F.semi, 7.5, C.accent);
      const r = `Radicado ${rad}`;
      text(r, W - M - F.semi.widthOfTextAtSize(r, 11), H - M - 22, F.semi, 11);
      const f = fmtFecha(sentAt);
      text(f, W - M - F.reg.widthOfTextAtSize(f, 8.5), H - M - 35, F.reg, 8.5, C.muted);
      page.drawRectangle({ x: M, y: H - M - 62, width: W - 2 * M, height: 1.2, color: C.gold });
      y = H - M - 92;
    } else {
      const lh = 26;
      const lw = (logo.width / logo.height) * lh;
      page.drawImage(logo, { x: M - 2, y: H - M - lh + 6, width: lw, height: lh });
      const r = `Radicado ${rad}`;
      text(r, W - M - F.semi.widthOfTextAtSize(r, 9), H - M - 8, F.semi, 9, C.muted);
      page.drawRectangle({ x: M, y: H - M - 26, width: W - 2 * M, height: 0.6, color: C.line });
      y = H - M - 50;
    }
  }
  const ensure = (h) => {
    if (y - h < M + 40) newPage(false);
  };

  newPage(true);

  // ── Título ─────────────────────────────────────────────────────────────────
  text(checklist.title, M, y, F.serif, 21);
  y -= 18;
  text(
    `${stats.done} de ${stats.total} puntos completados · ${files.length} archivo${files.length === 1 ? "" : "s"} recibido${files.length === 1 ? "" : "s"}`,
    M, y, F.reg, 9.5, C.muted,
  );
  y -= 24;

  // ── Inmueble y remitente ───────────────────────────────────────────────────
  const boxH = 112;
  page.drawRectangle({ x: M, y: y - boxH, width: W - 2 * M, height: boxH, color: C.paper, borderColor: C.line, borderWidth: 0.8 });
  let tx = M + 16;
  if (photo) {
    const ph = boxH - 24;
    const pw = 132;
    // recorte centrado ("cover") con un rectángulo de recorte
    const scale = Math.max(pw / photo.width, ph / photo.height);
    const dw = photo.width * scale;
    const dh = photo.height * scale;
    page.pushOperators(...clipRect(M + 12, y - boxH + 12, pw, ph));
    page.drawImage(photo, { x: M + 12 + (pw - dw) / 2, y: y - boxH + 12 + (ph - dh) / 2, width: dw, height: dh });
    page.pushOperators(...endClip());
    tx = M + 12 + pw + 18;
  }
  const tw = W - M - 16 - tx;
  let ty = y - 24;
  spaced([TYPE_LABEL[p.property_type] || p.property_type, p.code].filter(Boolean).join(" · ").toUpperCase(), tx, ty, F.semi, 7.5, C.muted);
  ty -= 17;
  for (const l of wrap(p.title || "Inmueble", F.serif, 13.5, tw).slice(0, 2)) {
    text(l, tx, ty, F.serif, 13.5);
    ty -= 16;
  }
  const place = [p.subsector, p.sector].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
  if (place) {
    text(place, tx, ty, F.reg, 9, C.muted);
    ty -= 16;
  }
  const who = [answers.nombre, checklist.label].filter(Boolean).join(" · ");
  text("Presentado por", tx, ty - 2, F.reg, 8, C.muted);
  text(who, tx + F.reg.widthOfTextAtSize("Presentado por", 8) + 6, ty - 2, F.semi, 9.5);
  y -= boxH + 28;

  // ── Secciones ──────────────────────────────────────────────────────────────
  const labelW = 205;
  const valX = M + 26 + labelW + 10;
  const valW = W - M - valX;
  const byItem = {};
  for (const f of files) (byItem[f.item] ||= []).push(f);

  checklist.sections.forEach((section, si) => {
    ensure(60);
    page.drawCircle({ x: M + 9, y: y + 3.5, size: 9, color: C.ink });
    const n = String(si + 1);
    text(n, M + 9 - F.semi.widthOfTextAtSize(n, 9) / 2, y + 0.5, F.semi, 9, C.white);
    text(section.title, M + 26, y, F.semi, 12);
    y -= 14;
    page.drawRectangle({ x: M, y, width: W - 2 * M, height: 0.8, color: C.line });
    y -= 16;

    for (const item of section.items) {
      if (!isVisible(item, answers)) continue;
      const na = item.optional && answers[`${item.id}__na`];
      let value;
      let state;
      if (item.type === "file") {
        const list = byItem[item.id] || [];
        if (na) { value = "No aplica"; state = "na"; }
        else if (list.length) { value = list.map((f) => f.name).join("\n"); state = "ok"; }
        else { value = item.optional ? "No enviado" : "Pendiente"; state = "pending"; }
      } else {
        const v = answerText(item, answers);
        if (na) { value = "No aplica"; state = "na"; }
        else if (v) { value = v; state = "ok"; }
        else { value = item.optional ? "Sin respuesta" : "Pendiente"; state = "pending"; }
      }
      const lLines = wrap(item.label, F.semi, 9.5, labelW);
      const vFont = state === "ok" ? F.reg : F.reg;
      const vLines = wrap(value, vFont, 9.5, valW);
      const rowH = Math.max(lLines.length, vLines.length) * 13 + 10;
      ensure(rowH + 4);

      if (state === "ok") check(M + 9, y + 3.2, 6, C.ok);
      else if (state === "na") {
        page.drawCircle({ x: M + 9, y: y + 3.2, size: 6, color: C.paper, borderColor: C.line, borderWidth: 1 });
        page.drawLine({ start: { x: M + 6, y: y + 3.2 }, end: { x: M + 12, y: y + 3.2 }, thickness: 1, color: C.muted });
      } else page.drawCircle({ x: M + 9, y: y + 3.2, size: 6, borderColor: C.gold, borderWidth: 1.2 });

      let ly = y;
      for (const l of lLines) { text(l, M + 26, ly, F.semi, 9.5); ly -= 13; }
      let vy = y;
      const vColor = state === "ok" ? C.ink : state === "na" ? C.muted : C.accent;
      for (const l of vLines) { text(l, valX, vy, F.reg, 9.5, vColor); vy -= 13; }
      y -= rowH;
      page.drawRectangle({ x: M + 26, y: y + 6, width: W - 2 * M - 26, height: 0.5, color: C.line });
      y -= 6;
    }
    y -= 14;
  });

  // ── Autorización ───────────────────────────────────────────────────────────
  const centrales = checklist.consent === "centrales";
  const key = centrales ? "__centrales" : "__autorizacion";
  const paras = centrales
    ? CENTRALES_TEXT
    : ["Autorizo a InterRenta a tratar mis datos personales y los documentos que cargo, únicamente para este proceso, conforme a la Ley 1581 de 2012 y a la política de tratamiento de datos publicada en www.interrenta.com/privacidad."];
  const innerW = W - 2 * M - 34;
  const lines = paras.map((t) => wrap(t, F.reg, 8.6, innerW));
  const status = answers[key]
    ? `AUTORIZADO el ${fmtFecha(answers[`${key}_at`] || sentAt)}${answers[`${key}_ip`] ? ` · IP ${answers[`${key}_ip`]}` : ""}`
    : "NO AUTORIZADO";
  const blockH = 40 + lines.reduce((h, ls) => h + ls.length * 11.5 + 5, 0) + 30;
  ensure(blockH + 10);
  page.drawRectangle({ x: M, y: y - blockH, width: W - 2 * M, height: blockH, color: C.paper });
  page.drawRectangle({ x: M, y: y - blockH, width: 2.5, height: blockH, color: C.accent });
  let cy = y - 22;
  text(centrales ? "Autorización de consulta en centrales de riesgo y tratamiento de datos" : "Autorización de tratamiento de datos personales", M + 18, cy, F.semi, 10.5);
  cy -= 18;
  for (const ls of lines) {
    for (const l of ls) { text(l, M + 18, cy, F.reg, 8.6, C.muted); cy -= 11.5; }
    cy -= 5;
  }
  cy -= 4;
  if (answers[key]) check(M + 24, cy + 3, 5.5, C.ok);
  text(status, M + (answers[key] ? 34 : 18), cy, F.semi, 9, answers[key] ? C.ok : C.accent);
  y -= blockH + 22;

  // ── Nota final ─────────────────────────────────────────────────────────────
  ensure(40);
  for (const l of wrap(`Importante: ${checklist.important} Este documento certifica la información y los archivos recibidos por InterRenta a través de su portal de documentos en la fecha indicada; no constituye aprobación del negocio.`, F.reg, 8.5, W - 2 * M)) {
    text(l, M, y, F.reg, 8.5, C.muted);
    y -= 11.5;
  }

  // ── Pie en todas las páginas ───────────────────────────────────────────────
  const pages = pdf.getPages();
  pages.forEach((pg, i) => {
    pg.drawRectangle({ x: M, y: M - 6, width: W - 2 * M, height: 0.6, color: C.line });
    pg.drawText("InterRenta · Venta y renta de propiedad raíz · comercial@interrenta.com · +57 319 522 7378", {
      x: M, y: M - 20, font: F.reg, size: 7.5, color: C.muted,
    });
    const n = `Página ${i + 1} de ${pages.length}`;
    pg.drawText(n, { x: W - M - F.reg.widthOfTextAtSize(n, 7.5), y: M - 20, font: F.reg, size: 7.5, color: C.muted });
  });

  return pdf.save();
}

// Recorte rectangular (pdf-lib no trae uno de alto nivel)
function clipRect(x, y, w, h) {
  return [pushGraphicsState(), rectangle(x, y, w, h), clip(), endPath()];
}
function endClip() {
  return [popGraphicsState()];
}

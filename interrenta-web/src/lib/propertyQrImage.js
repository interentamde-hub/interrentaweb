/**
 * lib/propertyQrImage.js — InterRenta
 * Genera en el navegador la tarjeta para imprimir y pegar en cada propiedad:
 * aviso (SE ARRIENDA / SE VENDE), logo, QR único que abre /propiedades/<código>,
 * el código y el teléfono.
 *
 * Horizontal 1800×1200 px = 15×10 cm a 300 dpi. Fondo claro: sale bien en
 * impresoras de oficina y gasta poca tinta. El dorado de los textos es más
 * oscuro que el de la web para que no se lave al imprimir.
 */
import QRCode from 'qrcode'
import logoLight from '../assets/logo-interrenta-light.png'
import logoDark from '../assets/LogointerrentaTransparente.png'
import { SITE_URL } from './seo'

export const QR_PHONE = '319 522 7378'

const W = 1800
const H = 1200
const INK = '#161616'
const GREY = '#5a5a5a'
const GOLD = '#d7af4d'       // líneas y acentos
const GOLD_TEXT = '#9c7424'  // texto dorado legible en papel
// La web usa Bodoni Moda + Hanken Grotesk; la tarjeta QR conserva su diseño
// original con Cormorant + Inter, así que carga esas fuentes por su cuenta.
let qrFontsCss = null
function ensureQrFonts() {
  if (qrFontsCss) return qrFontsCss
  const link = document.createElement("link")
  link.rel = "stylesheet"
  link.href = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400&family=Inter:wght@400;500;600&display=swap"
  qrFontsCss = new Promise((resolve) => {
    link.onload = resolve
    link.onerror = resolve
    setTimeout(resolve, 4000)
  })
  document.head.appendChild(link)
  return qrFontsCss
}

const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif"
const SANS = "'Inter', 'Segoe UI', Arial, sans-serif"

const TYPE_LABEL = {
  apartamento: 'Apartamento', casa: 'Casa', oficina: 'Oficina', lote: 'Lote',
  local: 'Local comercial', finca: 'Finca', bodega: 'Bodega',
}

export const propertyUrl = (code) => `${SITE_URL}/propiedades/${encodeURIComponent(code)}`

const headline = (p) =>
  p.contract_type === 'arriendo' ? 'SE ARRIENDA' : p.contract_type === 'venta' ? 'SE VENDE' : 'DISPONIBLE'

const detailLine = (p) => {
  const type = TYPE_LABEL[p.property_type] || p.property_type || ''
  const place = [p.subsector, p.sector].filter(Boolean).join(', ')
  return [type, place].filter(Boolean).join(' · ')
}

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

/** Texto con espaciado entre letras. align: 'left' | 'center'. Devuelve el ancho. */
const spaced = (ctx, text, x, y, spacing, align = 'left') => {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)
  let cx = align === 'center' ? x - total / 2 : x
  const prev = ctx.textAlign
  ctx.textAlign = 'left'
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y)
    cx += widths[i] + spacing
  })
  ctx.textAlign = prev
  return total
}

/** Recorta con "…" para que quepa en maxW. */
const fit = (ctx, text, maxW) => {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

const drawQr = async (ctx, url, x, y, size) => {
  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, url, {
    errorCorrectionLevel: 'M',
    margin: 0,
    width: size,
    color: { dark: '#000000', light: '#ffffff' },
  })
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(qr, x, y, size, size)
  ctx.imageSmoothingEnabled = true
}

const loadFonts = () =>
  ensureQrFonts().then(() => Promise.all([
    document.fonts?.load(`400 120px 'Cormorant Garamond'`),
    document.fonts?.load(`600 40px Inter`),
    document.fonts?.load(`500 40px Inter`),
    document.fonts?.load(`400 40px Inter`),
  ])).catch(() => {})

// ─── Variante "clara": todo blanco, acentos dorados ─────────────────────────
async function drawClara(ctx, p) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  // Marco fino doble
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 3
  ctx.strokeRect(40, 40, W - 80, H - 80)
  ctx.lineWidth = 1
  ctx.strokeRect(54, 54, W - 108, H - 108)

  // Logo
  const logo = await loadImage(logoLight)
  const lw = 280
  ctx.drawImage(logo, 120, 110, lw, (logo.height / logo.width) * lw)

  // Aviso
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = `400 128px ${SERIF}`
  spaced(ctx, headline(p), 112, 555, 5)

  ctx.fillStyle = GREY
  ctx.font = `400 36px ${SANS}`
  ctx.fillText(fit(ctx, detailLine(p), 930), 120, 630)

  ctx.fillStyle = GOLD
  ctx.fillRect(120, 690, 140, 4)

  // Contacto
  ctx.fillStyle = GOLD_TEXT
  ctx.font = `600 28px ${SANS}`
  spaced(ctx, 'INFORMES', 120, 790, 8)
  ctx.fillStyle = INK
  ctx.font = `600 116px ${SANS}`
  ctx.fillText(QR_PHONE, 112, 915)
  ctx.fillStyle = GREY
  ctx.font = `400 36px ${SANS}`
  ctx.fillText('Llamadas y WhatsApp', 120, 975)

  ctx.fillStyle = GOLD_TEXT
  ctx.font = `500 32px ${SANS}`
  spaced(ctx, 'www.interrenta.com', 120, 1080, 2)

  // Divisor vertical
  ctx.fillStyle = GOLD
  ctx.fillRect(1120, 130, 2, H - 260)

  // QR
  const cx = 1440
  ctx.textAlign = 'center'
  ctx.fillStyle = GOLD_TEXT
  ctx.font = `600 30px ${SANS}`
  spaced(ctx, 'ESCANEA Y CONOCE', cx, 215, 7, 'center')
  const size = 500
  await drawQr(ctx, propertyUrl(p.code), cx - size / 2, 280, size)
  ctx.fillStyle = GREY
  ctx.font = `400 32px ${SANS}`
  ctx.fillText('Fotos · precio · ubicación', cx, 860)
  ctx.fillStyle = INK
  ctx.font = `500 40px ${SANS}`
  spaced(ctx, `CÓDIGO ${p.code}`, cx, 950, 6, 'center')
}

// ─── Variante "banda": blanco con franja oscura de marca a la izquierda ─────
async function drawBanda(ctx, p) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  const band = 640
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, band, H)
  ctx.fillStyle = GOLD
  ctx.fillRect(band, 0, 8, H)

  // Logo dorado sobre la franja
  const logo = await loadImage(logoDark)
  const lw = 540
  ctx.drawImage(logo, (band - lw) / 2, 90, lw, (logo.height / logo.width) * lw)

  // Contacto en la franja
  ctx.textAlign = 'center'
  ctx.fillStyle = GOLD
  ctx.font = `600 26px ${SANS}`
  spaced(ctx, 'INFORMES', band / 2, 790, 8, 'center')
  ctx.fillStyle = '#ffffff'
  ctx.font = `600 84px ${SANS}`
  ctx.fillText(QR_PHONE, band / 2, 890)
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.font = `400 32px ${SANS}`
  ctx.fillText('Llamadas y WhatsApp', band / 2, 945)
  ctx.fillStyle = GOLD
  ctx.font = `500 30px ${SANS}`
  spaced(ctx, 'www.interrenta.com', band / 2, 1090, 2, 'center')

  // Aviso
  const left = band + 110
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = `400 128px ${SERIF}`
  spaced(ctx, headline(p), left - 6, 250, 5)
  ctx.fillStyle = GREY
  ctx.font = `400 36px ${SANS}`
  ctx.fillText(fit(ctx, detailLine(p), W - left - 110), left, 320)
  ctx.fillStyle = GOLD
  ctx.fillRect(left, 365, 140, 4)

  // QR + textos al lado
  const size = 600
  const qy = 470
  await drawQr(ctx, propertyUrl(p.code), left, qy, size)
  const tx = left + size + 70
  ctx.fillStyle = GOLD_TEXT
  ctx.font = `600 28px ${SANS}`
  spaced(ctx, 'ESCANEA', tx, qy + 60, 7)
  spaced(ctx, 'Y CONOCE', tx, qy + 102, 7)
  ctx.fillStyle = GREY
  ctx.font = `400 30px ${SANS}`
  ;['Fotos', 'Precio', 'Ubicación', 'Detalles'].forEach((t, i) => ctx.fillText(t, tx, qy + 190 + i * 48))
  ctx.fillStyle = INK
  ctx.font = `500 26px ${SANS}`
  spaced(ctx, 'CÓDIGO', tx, qy + size - 50, 6)
  ctx.font = `600 40px ${SANS}`
  spaced(ctx, p.code, tx, qy + size, 4)
}

const VARIANTS = { clara: drawClara, banda: drawBanda }

/** Devuelve un Blob PNG listo para imprimir. */
export async function createPropertyQrImage(property, { variant = 'clara' } = {}) {
  if (!property?.code) throw new Error('La propiedad no tiene código')
  await loadFonts()
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.textBaseline = 'alphabetic'
  await (VARIANTS[variant] || drawClara)(ctx, property)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/png'),
  )
}

/** Genera la imagen y la descarga como InterRenta-QR-<código>-<variante>.png */
export async function downloadPropertyQrImage(property, options = {}) {
  const blob = await createPropertyQrImage(property, options)
  const name = `InterRenta-QR-${property.code}-${options.variant || 'clara'}.png`

  // En el celular, el menú de compartir deja "Guardar imagen", imprimir o
  // mandarla por WhatsApp; la descarga directa en iOS es incómoda.
  const file = new File([blob], name, { type: 'image/png' })
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Tarjeta QR ${property.code}` })
      return
    } catch (err) {
      if (err?.name === 'AbortError') return // el usuario cerró el menú
      // Si el navegador no deja compartir, sigue con la descarga normal.
    }
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

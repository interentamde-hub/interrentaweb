/**
 * lib/propertyQrImage.js — InterRenta
 * Genera en el navegador la imagen para imprimir y pegar en cada propiedad:
 * logo, QR único que abre /propiedades/<código>, el código y el teléfono.
 * 1200×1800 px = 10×15 cm a ~300 dpi.
 */
import QRCode from 'qrcode'
import logoSrc from '../assets/LogointerrentaTransparente.png'
import { SITE_URL } from './seo'

export const QR_PHONE = '319 522 7378'

const W = 1200
const H = 1800
const BG = '#161616'
const GOLD = '#d7af4d'

export const propertyUrl = (code) => `${SITE_URL}/propiedades/${encodeURIComponent(code)}`

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Espacia letras a mano (letterSpacing de canvas no existe en todos los navegadores). */
const drawSpaced = (ctx, text, cx, y, spacing) => {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)
  let x = cx - total / 2
  ctx.textAlign = 'left'
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y)
    x += widths[i] + spacing
  })
  ctx.textAlign = 'center'
}

/** Devuelve un Blob PNG listo para imprimir. */
export async function createPropertyQrImage(property) {
  if (!property?.code) throw new Error('La propiedad no tiene código')

  const font = "'Inter', 'Segoe UI', Arial, sans-serif"
  await Promise.all([
    document.fonts?.load(`600 40px Inter`),
    document.fonts?.load(`500 40px Inter`),
  ]).catch(() => {})

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Fondo y marco dorado fino
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 4
  roundRect(ctx, 40, 40, W - 80, H - 80, 28)
  ctx.stroke()

  // Logo (1050×600, con márgenes transparentes propios)
  const logo = await loadImage(logoSrc)
  const logoW = 780
  const logoH = (logo.height / logo.width) * logoW
  ctx.drawImage(logo, (W - logoW) / 2, 80, logoW, logoH)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // Indicación
  ctx.fillStyle = GOLD
  ctx.font = `600 34px ${font}`
  drawSpaced(ctx, 'ESCANEA Y CONOCE ESTA PROPIEDAD', W / 2, 600, 6)

  // QR sobre recuadro blanco (el blanco da el margen que necesitan los lectores)
  const card = 740
  const cardX = (W - card) / 2
  const cardY = 650
  ctx.fillStyle = '#ffffff'
  roundRect(ctx, cardX, cardY, card, card, 36)
  ctx.fill()

  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, propertyUrl(property.code), {
    errorCorrectionLevel: 'M',
    margin: 0,
    width: 640,
    color: { dark: '#111111', light: '#ffffff' },
  })
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(qr, cardX + 50, cardY + 50, 640, 640)
  ctx.imageSmoothingEnabled = true

  // Código de la propiedad
  ctx.fillStyle = '#ffffff'
  ctx.font = `500 44px ${font}`
  drawSpaced(ctx, property.code, W / 2, cardY + card + 90, 10)

  // Separador
  ctx.fillStyle = GOLD
  ctx.fillRect(W / 2 - 60, cardY + card + 135, 120, 3)

  // Teléfono
  ctx.fillStyle = GOLD
  ctx.font = `600 104px ${font}`
  ctx.fillText(QR_PHONE, W / 2, cardY + card + 270)

  ctx.fillStyle = 'rgba(255,255,255,0.7)'
  ctx.font = `400 34px ${font}`
  drawSpaced(ctx, 'LLAMADAS Y WHATSAPP', W / 2, cardY + card + 335, 6)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/png'),
  )
}

/** Genera la imagen y la descarga como InterRenta-QR-<código>.png */
export async function downloadPropertyQrImage(property) {
  const blob = await createPropertyQrImage(property)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `InterRenta-QR-${property.code}.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

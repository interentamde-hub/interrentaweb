/**
 * compressImage.js — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Reduce las fotos en el navegador antes de subirlas a Supabase Storage.
 * Una foto de celular (3–8 MB) queda en ~150–400 KB sin diferencia visible en
 * pantalla: lado mayor de 1920 px y WebP (o JPEG si el navegador no sabe
 * escribir WebP, como Safari viejo).
 *
 * Si algo falla (formato que el navegador no decodifica, p. ej. HEIC en
 * Chrome de escritorio), devuelve el archivo original: subir siempre gana
 * a no subir.
 * ──────────────────────────────────────────────────────────────────────────────
 */

const MAX_SIDE = 1920
const QUALITY = 0.8

function loadImage(blob) {
  // createImageBitmap respeta la orientación EXIF con esta opción
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(() => loadWithImg(blob))
  }
  return loadWithImg(blob)
}

function loadWithImg(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')) }
    img.src = url
  })
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * @param {Blob} file  foto original
 * @returns {Promise<{ blob: Blob, ext: string, before: number, after: number, compressed: boolean }>}
 */
export async function compressImage(file) {
  const before = file.size
  const original = { blob: file, ext: extOf(file), before, after: before, compressed: false }
  try {
    const img = await loadImage(file)
    const w = img.width
    const h = img.height
    if (!w || !h) return original

    const scale = Math.min(1, MAX_SIDE / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    if (typeof img.close === 'function') img.close()

    let blob = await toBlob(canvas, 'image/webp', QUALITY)
    let ext = 'webp'
    // Navegadores sin codificador WebP devuelven PNG: mejor JPEG
    if (!blob || blob.type !== 'image/webp') {
      blob = await toBlob(canvas, 'image/jpeg', 0.82)
      ext = 'jpg'
    }
    if (!blob || blob.size >= before) return original
    return { blob, ext, before, after: blob.size, compressed: true }
  } catch {
    return original
  }
}

function extOf(file) {
  const fromName = (file.name || '').split('.').pop()
  if (fromName && fromName.length <= 5 && fromName !== file.name) return fromName.toLowerCase()
  return (file.type || 'image/jpeg').split('/').pop()
}

export function formatBytes(n) {
  if (n >= 1048576) return `${(n / 1048576).toFixed(1).replace('.', ',')} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

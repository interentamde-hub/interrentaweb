/**
 * propertyImages.js — InterRenta
 * Subida de fotos de propiedades a Supabase Storage (bucket "images"),
 * siempre comprimidas antes, y optimización de las portadas ya subidas.
 */

import { supabase } from './supabase'
import { compressImage } from '../lib/compressImage'

const BUCKET = 'images'
const PUBLIC_MARK = `/object/public/${BUCKET}/`

/** Ruta dentro del bucket a partir de la URL pública, o null si no es nuestra. */
export function storagePathFromUrl(url) {
  const i = (url || '').indexOf(PUBLIC_MARK)
  return i === -1 ? null : decodeURIComponent(url.slice(i + PUBLIC_MARK.length).split('?')[0])
}

/** Sube una foto ya comprimida (resultado de compressImage). */
export async function uploadBlob(blob, ext) {
  const filePath = `properties/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(filePath, blob, {
    contentType: blob.type || undefined,
    cacheControl: '31536000',
  })
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(filePath).data.publicUrl
}

/** Comprime y sube una foto. Devuelve la URL pública y los tamaños antes/después. */
export async function uploadPropertyImage(file) {
  const { blob, ext, before, after } = await compressImage(file)
  const url = await uploadBlob(blob, ext)
  return { url, before, after }
}

/** Borra fotos del bucket a partir de sus URLs públicas (sin fallar si no se puede). */
export async function removeStoredImages(urls) {
  const paths = (urls || []).map(storagePathFromUrl).filter(Boolean)
  if (!paths.length) return
  try {
    await supabase.storage.from(BUCKET).remove(paths)
  } catch {
    /* la política del bucket puede no permitir borrar: quedan huérfanas */
  }
}

/** Portadas que vale la pena optimizar: subidas a nuestro bucket y no WebP. */
export function needsOptimizing(property) {
  const path = storagePathFromUrl(property?.cover_url)
  return !!path && !/\.webp$/i.test(path)
}

/**
 * Recomprime las portadas pesadas una por una: baja la original, la comprime,
 * sube la nueva, actualiza la propiedad y, solo entonces, borra la original.
 * onProgress({ done, total, saved, current })
 */
export async function optimizeExistingCovers(properties, onProgress = () => {}) {
  const todo = properties.filter(needsOptimizing)
  let saved = 0
  let done = 0
  const failed = []

  for (const p of todo) {
    onProgress({ done, total: todo.length, saved, current: p.code })
    try {
      const res = await fetch(p.cover_url, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const original = await res.blob()
      const result = await compressImage(new File([original], storagePathFromUrl(p.cover_url), { type: original.type }))
      if (result.compressed) {
        const url = await uploadBlob(result.blob, result.ext)
        const { error } = await supabase.from('properties').update({ cover_url: url }).eq('id', p.id)
        if (error) throw error
        saved += result.before - result.after
        // Si la política del bucket no deja borrar, la original solo queda huérfana
        await supabase.storage.from(BUCKET).remove([storagePathFromUrl(p.cover_url)]).catch(() => {})
      }
    } catch (err) {
      failed.push(`${p.code}: ${err.message}`)
    }
    done += 1
  }
  onProgress({ done, total: todo.length, saved, current: null })
  return { total: todo.length, saved, failed }
}

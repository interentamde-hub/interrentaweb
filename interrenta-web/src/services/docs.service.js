import { supabase } from './supabase'

/** Dirección pública del portal. */
export const DOCS_ORIGIN = 'https://documentacion.interrenta.com'
export const docsUrl = (token) => `${DOCS_ORIGIN}/${token}`
export const driveFolderUrl = (id) => `https://drive.google.com/drive/folders/${id}`

const CHUNK = 3 * 1024 * 1024 // múltiplo de 256 KB, como exige Google

async function call(action, { method = 'POST', body, query = {} } = {}) {
  const params = new URLSearchParams({ a: action, ...query })
  const res = await fetch(`/api/docs?${params}`, {
    method,
    headers: body instanceof Blob ? { 'Content-Type': 'application/octet-stream' } : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || 'No hay conexión. Intenta de nuevo.')
  return json
}

// ── Portal (la persona con su enlace) ────────────────────────────────────────
export const fetchDocLink = (t) => call('link', { method: 'GET', query: { t } })
export const saveDocAnswers = (t, answers) => call('save', { body: { t, answers } })
export const submitDocs = (t, answers) => call('submit', { body: { t, answers } })
export const removeDocFile = (t, id) => call('remove', { body: { t, id } })

/** Sube un archivo en trozos de 3 MB. onProgress(0..1). Devuelve la fila del archivo. */
export async function uploadDocFile(t, item, file, onProgress) {
  const mime = file.type || guessMime(file.name)
  const { upload } = await call('start', { body: { t, item, name: file.name, mime, size: file.size } })
  let start = 0
  for (let attempt = 0; ; ) {
    const end = Math.min(start + CHUNK, file.size)
    try {
      const r = await call('chunk', {
        method: 'PUT',
        body: file.slice(start, end),
        query: { t, item, upload, start: String(start), total: String(file.size) },
      })
      attempt = 0
      if (r.done) {
        onProgress?.(1)
        return r.file
      }
      start = r.next
      onProgress?.(start / file.size)
    } catch (err) {
      if (++attempt > 2) throw err // dos reintentos por trozo (datos móviles)
      await new Promise((ok) => setTimeout(ok, 1200 * attempt))
    }
  }
}

function guessMime(name = '') {
  const ext = name.split('.').pop().toLowerCase()
  return (
    { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }[ext] ||
    'application/octet-stream'
  )
}

// ── Admin (con su sesión de Supabase) ────────────────────────────────────────
export async function getDocLinks(propertyId) {
  const { data, error } = await supabase
    .from('doc_links')
    .select('id, token, role, answers, drive_folder_id, submitted_at, updated_at, created_at, doc_files(id, item)')
    .eq('property_id', propertyId)
    .eq('active', true)
  if (error) throw error
  return data || []
}

export async function createDocLink(propertyId, role) {
  const { data, error } = await supabase
    .from('doc_links')
    .insert({ property_id: propertyId, role })
    .select('id, token, role, answers, drive_folder_id, submitted_at, updated_at, created_at, doc_files(id, item)')
    .single()
  if (error) throw error
  return data
}

/** Desactiva el enlace actual y crea uno nuevo (el viejo deja de funcionar). */
export async function regenerateDocLink(link, propertyId) {
  const { error } = await supabase.from('doc_links').update({ active: false }).eq('id', link.id)
  if (error) throw error
  return createDocLink(propertyId, link.role)
}

import { supabase } from './supabase'

/**
 * Pide a /api/titles títulos sugeridos (IA) para una o varias propiedades.
 * Devuelve { titles: [{ code, title }], source: 'ia' | 'datos' }.
 */
export async function suggestTitles(properties) {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token
  if (!token) throw new Error('Tu sesión expiró. Vuelve a entrar al panel.')

  let res
  try {
    res = await fetch('/api/titles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ properties }),
    })
  } catch {
    throw new Error('Sin conexión. Intenta de nuevo.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `No se pudieron sugerir títulos (HTTP ${res.status})`)
  return body
}

import { useEffect, useState } from 'react'
import { X, Copy, Check, ExternalLink, FolderOpen, RefreshCw, MessageCircle, Loader2, FileDown } from 'lucide-react'
import { CHECKLISTS, progress } from '../../lib/docsChecklist'
import { getDocLinks, createDocLink, regenerateDocLink, docsUrl, driveFolderUrl, DOCS_ORIGIN } from '../../services/docs.service'

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : ''

/**
 * Hoja con el enlace único de documentos de un inmueble para el vendedor o el
 * comprador. Si todavía no existe, lo crea al abrir.
 */
export default function DocsLinkSheet({ property, role, onClose }) {
  const checklist = CHECKLISTS[role]
  const [link, setLink] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | error | working
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const links = await getDocLinks(property.id)
        let current = links.find((l) => l.role === role)
        if (!current) current = await createDocLink(property.id, role)
        if (!alive) return
        setLink(current)
        setStatus('ready')
      } catch (err) {
        if (!alive) return
        setError(
          /role_check/.test(err.message || '')
            ? 'Falta actualizar Supabase para los enlaces de arriendo (supabase/documentacion-arriendo.sql).'
            : /doc_links/.test(err.message || '')
              ? 'Falta crear las tablas del portal en Supabase (supabase/documentacion.sql).'
              : err.message,
        )
        setStatus('error')
      }
    })()
    return () => { alive = false }
  }, [property.id, role])

  const url = link ? docsUrl(link.token) : ''
  const filesByItem = {}
  for (const f of link?.doc_files || []) (filesByItem[f.item] ||= []).push(f)
  const { done, total } = link ? progress(checklist, link.answers || {}, filesByItem) : { done: 0, total: 0 }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copia el enlace:', url)
    }
  }

  const share = () => {
    const msg = checklist.invite(url)
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
  }

  const regenerate = async () => {
    if (!window.confirm('Se creará un enlace nuevo y el actual dejará de funcionar. Los archivos ya subidos siguen en Drive. ¿Continuar?')) return
    setStatus('working')
    try {
      setLink(await regenerateDocLink(link, property.id))
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Documentos · {checklist.label}</h2>
            <p className="text-sm text-gray-500 truncate">{property.code} · {property.title}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="h-10 w-10 shrink-0 grid place-items-center rounded-xl bg-gray-100 hover:bg-gray-200">
            <X size={18} />
          </button>
        </div>

        {status === 'loading' && (
          <div className="py-10 grid place-items-center text-gray-500"><Loader2 className="animate-spin" /></div>
        )}

        {status === 'error' && <p className="rounded-xl bg-red-50 text-red-700 text-sm p-3">{error}</p>}

        {link && status !== 'loading' && status !== 'error' && (
          <>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-gray-500 mb-1">Enlace único para el {checklist.label.toLowerCase()}</p>
              <p className="text-sm font-mono break-all text-gray-900 select-all">{url}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <button onClick={copy} className="h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-gray-800">
                {copied ? <><Check size={17} /> Copiado</> : <><Copy size={17} /> Copiar</>}
              </button>
              <button onClick={share} className="h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-600 text-white text-sm font-medium hover:bg-green-700">
                <MessageCircle size={17} /> WhatsApp
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-gray-200 p-3">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-gray-900">Avance: {done} de {total}</span>
                <span className="text-xs text-gray-500">{(link.doc_files || []).length} archivo(s)</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {link.submitted_at ? `Enviado el ${fmtDate(link.submitted_at)}` : link.updated_at ? `Último movimiento: ${fmtDate(link.updated_at)}` : 'Todavía no ha entrado nadie.'}
              </p>
              {link.submitted_at && (
                <a
                  href={`${DOCS_ORIGIN}/api/docs?a=pdf&t=${link.token}`}
                  className="mt-3 h-10 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-800 hover:bg-gray-50"
                >
                  <FileDown size={16} /> Descargar constancia (PDF)
                </a>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3">
              <a href={url} target="_blank" rel="noreferrer" className="h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gray-100 text-gray-800 text-sm font-medium hover:bg-gray-200">
                <ExternalLink size={16} /> Abrir
              </a>
              {link.drive_folder_id ? (
                <a href={driveFolderUrl(link.drive_folder_id)} target="_blank" rel="noreferrer" className="h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gray-100 text-gray-800 text-sm font-medium hover:bg-gray-200">
                  <FolderOpen size={16} /> Drive
                </a>
              ) : (
                <span title="La carpeta se crea con el primer archivo" className="h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gray-50 text-gray-400 text-sm">
                  <FolderOpen size={16} /> Drive
                </span>
              )}
              <button onClick={regenerate} disabled={status === 'working'} className="h-11 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gray-100 text-gray-800 text-sm font-medium hover:bg-gray-200 disabled:opacity-50">
                <RefreshCw size={16} className={status === 'working' ? 'animate-spin' : ''} /> Nuevo
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

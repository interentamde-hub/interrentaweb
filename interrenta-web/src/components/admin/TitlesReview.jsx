/**
 * TitlesReview.jsx — InterRenta admin
 * Pantalla para mejorar los títulos de todas las propiedades de una vez:
 * la IA sugiere, tú revisas/editas cada uno y aplicas solo los que marques.
 */

import { useEffect, useState } from 'react'
import { Sparkles, X, RotateCcw } from 'lucide-react'
import { suggestTitles } from '../../services/titles'
import { updateProperty } from '../../services/property.service'

const PAYLOAD_KEYS = ['code', 'title', 'description', 'property_type', 'contract_type', 'sector', 'subsector', 'bedrooms', 'bathrooms', 'area']

export default function TitlesReview({ properties, onClose, onApplied }) {
  const [rows, setRows] = useState([]) // { property, suggested, value, checked }
  const [status, setStatus] = useState('loading') // loading | ready | applying | error
  const [error, setError] = useState(null)
  const [source, setSource] = useState(null)
  const [progress, setProgress] = useState('')

  const load = async () => {
    setStatus('loading')
    setError(null)
    try {
      const payload = properties.map((p) => Object.fromEntries(PAYLOAD_KEYS.map((k) => [k, p[k]])))
      const { titles, source: src } = await suggestTitles(payload)
      const byCode = new Map(titles.map((t) => [t.code, t.title]))
      setSource(src)
      setRows(
        properties.map((p) => {
          const suggested = byCode.get(p.code) || p.title
          return { property: p, suggested, value: suggested, checked: suggested.trim() !== (p.title || '').trim() }
        }),
      )
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  useEffect(() => {
    load()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setRow = (i, patch) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)))
  const selected = rows.filter((r) => r.checked && r.value.trim() && r.value.trim() !== (r.property.title || '').trim())

  const apply = async () => {
    setStatus('applying')
    const failed = []
    for (let i = 0; i < selected.length; i++) {
      const r = selected[i]
      setProgress(`Guardando ${i + 1} de ${selected.length}…`)
      const { error: e } = await updateProperty(r.property.id, { title: r.value.trim() })
      if (e) failed.push(`${r.property.code}: ${e.message}`)
    }
    setProgress('')
    if (failed.length) alert(`No se pudieron guardar:\n${failed.join('\n')}`)
    onApplied()
  }

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col sm:bg-black/50 sm:items-center sm:justify-center sm:p-4">
      <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-3xl sm:rounded-2xl flex flex-col overflow-hidden">
        <div className="shrink-0 border-b px-4 py-3 flex items-center justify-between" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2"><Sparkles size={18} className="text-amber-500" /> Mejorar títulos</h2>
            <p className="text-xs text-gray-500">Títulos claros ayudan a aparecer en Google. Revisa, edita y aplica.</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="w-10 h-10 -mr-2 flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100">
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3">
          {status === 'loading' && (
            <div className="py-16 text-center text-gray-500 text-sm">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-3" />
              Escribiendo títulos para {properties.length} propiedades…
            </div>
          )}
          {status === 'error' && (
            <div className="py-10 text-center">
              <p className="text-red-600 text-sm mb-4">{error}</p>
              <button onClick={load} className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-gray-300 text-sm font-medium">
                <RotateCcw size={16} /> Reintentar
              </button>
            </div>
          )}
          {(status === 'ready' || status === 'applying') && (
            <>
              {source === 'datos' && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  La IA no respondió: estos títulos están armados solo con los datos. Puedes editarlos igual.
                </p>
              )}
              {rows.map((r, i) => (
                <div key={r.property.id} className={`rounded-xl border p-3 ${r.checked ? 'border-gray-300' : 'border-gray-200 opacity-60'}`}>
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={r.checked}
                      onChange={(e) => setRow(i, { checked: e.target.checked })}
                      className="mt-1 w-5 h-5 accent-black shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-gray-500">
                        <span className="font-semibold text-amber-600">{r.property.code}</span> · Actual: <span className="line-through">{r.property.title}</span>
                      </p>
                    </div>
                  </label>
                  <input
                    type="text"
                    value={r.value}
                    onChange={(e) => setRow(i, { value: e.target.value, checked: true })}
                    className="mt-2 w-full px-3 py-2.5 text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                  />
                  <div className="flex justify-between mt-1">
                    <span className={`text-[11px] ${r.value.length > 65 ? 'text-amber-600' : 'text-gray-400'}`}>{r.value.length} caracteres{r.value.length > 65 ? ' · Google puede cortarlo' : ''}</span>
                    {r.value !== r.suggested && (
                      <button type="button" onClick={() => setRow(i, { value: r.suggested })} className="text-[11px] text-gray-500 underline">Volver a la sugerencia</button>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="shrink-0 border-t px-4 pt-3 flex gap-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <button onClick={onClose} className="flex-1 h-12 rounded-xl border border-gray-300 text-gray-700">Cancelar</button>
          <button
            onClick={apply}
            disabled={status !== 'ready' || selected.length === 0}
            className="flex-1 h-12 rounded-xl bg-black text-white font-medium disabled:opacity-40"
          >
            {status === 'applying' ? progress : `Aplicar ${selected.length} ${selected.length === 1 ? 'título' : 'títulos'}`}
          </button>
        </div>
      </div>
    </div>
  )
}

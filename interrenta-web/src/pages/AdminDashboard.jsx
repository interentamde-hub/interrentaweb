import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { LogOut, Plus, Search, Pencil, Trash2, QrCode, X, ImageDown, Sparkles, FileUp } from 'lucide-react'
import useAdminAppManifest from '../hooks/useAdminAppManifest'
import { getAllProperties, deleteProperty, updateProperty } from '../services/property.service'
import { supabase } from '../services/supabase'
import AvailabilityDot from '../components/ui/AvailabilityDot'
import PropertyModal from '../components/admin/PropertyModal'
import TitlesReview from '../components/admin/TitlesReview'
import DocsLinkSheet from '../components/admin/DocsLinkSheet'
import { downloadPropertyQrImage } from '../lib/propertyQrImage'
import { needsOptimizing, optimizeExistingCovers, removeStoredImages } from '../services/propertyImages'
import { formatBytes } from '../lib/compressImage'

const QR_VARIANTS = [
  { id: 'clara', label: 'Tarjeta clara', hint: 'Fondo blanco, marco dorado. Gasta poca tinta.' },
  { id: 'banda', label: 'Tarjeta con banda', hint: 'Franja oscura de la marca a la izquierda.' },
]

const STATUS = [
  { id: 'disponible', label: 'Disponible' },
  { id: 'reservado', label: 'Reservado' },
  { id: 'no_disponible', label: 'No disponible' },
]

const TYPE_LABEL = {
  apartamento: 'Apartamento', casa: 'Casa', oficina: 'Oficina', lote: 'Lote',
  local: 'Local comercial', finca: 'Finca', bodega: 'Bodega',
}

// Enlaces del portal de documentos (documentacion.interrenta.com)
const DOC_ROLES = [
  { role: 'vendedor', label: 'Vendedor' },
  { role: 'comprador', label: 'Comprador' },
  { role: 'arrendatario', label: 'Arrendatario', rent: true },
  { role: 'deudor', label: 'Deudor', rent: true },
]

const formatPrice = (n) => (n ? `$${Number(n).toLocaleString('es-CO')}` : '—')

export default function AdminDashboard() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProperty, setEditingProperty] = useState(null)
  const [qrFor, setQrFor] = useState(null) // propiedad con el selector de QR abierto
  const [qrBusy, setQrBusy] = useState(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('todas')
  const [optimizing, setOptimizing] = useState(null) // { done, total, saved, current }
  const [titlesOpen, setTitlesOpen] = useState(false)
  const [docsFor, setDocsFor] = useState(null) // { property, role }: enlace de documentos
  const navigate = useNavigate()
  useAdminAppManifest()

  useEffect(() => {
    loadProperties()
  }, [])

  const loadProperties = async () => {
    setLoading(true)
    const { data } = await getAllProperties()
    setProperties(data || [])
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/panel-ir8x7k2m9z')
  }

  const handleDelete = async (property) => {
    if (!confirm(`¿Seguro que quieres eliminar ${property.code || 'esta propiedad'}?\n${property.title}`)) return
    const { error } = await deleteProperty(property.id)
    if (!error) {
      setProperties((list) => list.filter((p) => p.id !== property.id))
      removeStoredImages([property.cover_url, ...(property.gallery || [])])
    } else {
      alert(`No se pudo eliminar: ${error.message}`)
    }
  }

  const handleQrImage = async (property, variant) => {
    setQrBusy(variant)
    try {
      await downloadPropertyQrImage(property, { variant })
      setQrFor(null)
    } catch (err) {
      alert(`No se pudo generar la imagen QR: ${err.message}`)
    } finally {
      setQrBusy(null)
    }
  }

  const handleEdit = (property) => {
    setEditingProperty(property)
    setModalOpen(true)
  }

  const handleNewProperty = () => {
    setEditingProperty(null)
    setModalOpen(true)
  }

  const handleStatusChange = async (id, newStatus) => {
    const { error } = await updateProperty(id, { status: newStatus })
    if (!error) {
      setProperties((list) => list.map((p) => (p.id === id ? { ...p, status: newStatus } : p)))
    } else {
      alert(`No se pudo cambiar el estado: ${error.message}`)
    }
  }

  const heavyPhotos = useMemo(() => properties.filter(needsOptimizing).length, [properties])

  const handleOptimizePhotos = async () => {
    if (!confirm(`Se van a recomprimir ${heavyPhotos} fotos de portada para que la web cargue más rápido y ocupen menos espacio. Se ven igual. Deja esta pantalla abierta hasta que termine. ¿Continuar?`)) return
    setOptimizing({ done: 0, total: heavyPhotos, saved: 0, current: null })
    try {
      const { total, saved, failed } = await optimizeExistingCovers(properties, setOptimizing)
      await loadProperties()
      alert(
        `Listo: ${total - failed.length} de ${total} fotos optimizadas, se ahorraron ${formatBytes(saved)}.` +
        (failed.length ? `\n\nNo se pudieron optimizar:\n${failed.join('\n')}` : '')
      )
    } finally {
      setOptimizing(null)
    }
  }

  const counts = useMemo(() => {
    const c = { todas: properties.length }
    STATUS.forEach(({ id }) => { c[id] = properties.filter((p) => p.status === id).length })
    return c
  }, [properties])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return properties.filter((p) => {
      if (statusFilter !== 'todas' && p.status !== statusFilter) return false
      if (!q) return true
      return [p.code, p.title, p.sector, p.subsector, p.address]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    })
  }, [properties, query, statusFilter])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
      </div>
    )
  }

  return (
    <div className="ir-admin min-h-screen bg-gray-50 pb-28 sm:pb-10">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* ── Encabezado ─────────────────────────────────────────────────── */}
      <header
        className="bg-white border-b border-gray-200 sticky top-0 z-20"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-gray-900 leading-tight">Panel InterRenta</h1>
            <p className="text-xs text-gray-500">{properties.length} propiedades</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTitlesOpen(true)}
              disabled={!properties.length}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-sm font-medium border border-gray-300 text-gray-800 hover:bg-gray-50 disabled:opacity-40"
            >
              <Sparkles size={16} className="text-amber-500" /> Títulos
            </button>
            <button
              onClick={handleNewProperty}
              className="hidden sm:inline-flex items-center gap-1.5 bg-black text-white px-4 h-10 rounded-xl hover:bg-gray-800 transition-colors text-sm font-medium"
            >
              <Plus size={18} /> Nueva propiedad
            </button>
            <button
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut size={18} /> <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>

        {/* Buscador + filtro por estado */}
        <div className="max-w-5xl mx-auto px-4 pb-3 space-y-2.5">
          <div className="relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por código, título o sector"
              className="w-full h-11 pl-10 pr-10 rounded-xl border border-gray-300 bg-gray-50 text-base focus:outline-none focus:ring-2 focus:ring-black focus:bg-white"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Borrar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-gray-400"
              >
                <X size={18} />
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto -mx-4 px-4 scrollbar-hide">
            {[{ id: 'todas', label: 'Todas' }, ...STATUS].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setStatusFilter(id)}
                className={`shrink-0 h-9 px-3.5 rounded-full text-sm font-medium border transition-colors ${
                  statusFilter === id
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-gray-700 border-gray-300'
                }`}
              >
                {label} <span className="opacity-60">{counts[id]}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ── Lista ─────────────────────────────────────────────────────── */}
      <main className="max-w-5xl mx-auto px-4 py-4 sm:py-6">
        {/* Portadas subidas sin comprimir: una sola vez, con la sesión del admin */}
        {(heavyPhotos > 0 || optimizing) && (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 text-sm text-amber-900">
              {optimizing ? (
                <>
                  <p className="font-medium">Optimizando fotos… {optimizing.done} de {optimizing.total}</p>
                  <p className="text-amber-800/80">Ahorrado hasta ahora: {formatBytes(optimizing.saved)}. No cierres esta pantalla.</p>
                </>
              ) : (
                <>
                  <p className="font-medium">{heavyPhotos} {heavyPhotos === 1 ? 'foto de portada pesa' : 'fotos de portada pesan'} más de lo necesario</p>
                  <p className="text-amber-800/80">Optimizarlas hace que la web cargue más rápido y ocupa menos espacio en Supabase. Se ven igual.</p>
                </>
              )}
            </div>
            <button
              onClick={handleOptimizePhotos}
              disabled={!!optimizing}
              className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-amber-500 text-white font-medium text-sm disabled:opacity-60"
            >
              <ImageDown size={18} /> {optimizing ? 'Optimizando…' : 'Optimizar fotos'}
            </button>
          </div>
        )}
        <div className="grid gap-3 sm:gap-4">
          {visible.map((property) => (
            <article
              key={property.id}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
            >
              <div className="flex gap-3 p-3 sm:p-4">
                <div className="w-24 h-24 sm:w-28 sm:h-28 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                  {property.cover_url ? (
                    <img
                      src={property.cover_url}
                      alt={property.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs text-center px-1">
                      Sin imagen
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wide text-amber-700">
                      {property.code || 'Sin código'}
                    </span>
                    <span className="text-[11px] uppercase tracking-wide text-gray-500">
                      {property.contract_type === 'arriendo' ? 'Arriendo' : property.contract_type === 'venta' ? 'Venta' : ''}
                    </span>
                  </div>
                  <h3 className="font-semibold text-gray-900 leading-snug line-clamp-2 mt-0.5">
                    {property.title}
                  </h3>
                  <p className="text-sm text-gray-500 truncate">
                    {[TYPE_LABEL[property.property_type] || property.property_type, property.sector]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <p className="text-base font-bold text-gray-900 mt-1">
                    {formatPrice(property.price)}
                    <span className="text-xs font-normal text-gray-500 ml-1">
                      {property.contract_type === 'arriendo' ? '/ mes' : ''}
                    </span>
                  </p>
                </div>
              </div>

              {/* Estado + acciones */}
              <div className="border-t border-gray-100 px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 h-10 pl-3 pr-1 rounded-xl border border-gray-300 bg-white w-full sm:w-auto">
                  <AvailabilityDot status={property.status} />
                  <select
                    value={property.status}
                    onChange={(e) => handleStatusChange(property.id, e.target.value)}
                    aria-label="Estado"
                    className="h-full flex-1 bg-transparent text-base sm:text-sm pr-1 focus:outline-none"
                  >
                    {STATUS.map(({ id, label }) => (
                      <option key={id} value={id}>{label}</option>
                    ))}
                  </select>
                </label>

                {/* Enlaces únicos del portal de documentos: venta (ámbar) y arriendo (azul) */}
                <div className="grid grid-cols-2 sm:flex gap-1.5 w-full sm:w-auto">
                  {DOC_ROLES.map(({ role, label, rent }) => (
                    <button
                      key={role}
                      onClick={() => setDocsFor({ property, role })}
                      title={`Enlace de documentos: ${label}`}
                      className={`inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl text-sm font-medium ${rent ? 'text-sky-800 bg-sky-50 hover:bg-sky-100' : 'text-amber-800 bg-amber-50 hover:bg-amber-100'}`}
                    >
                      <FileUp size={17} /> {label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1.5 w-full sm:w-auto sm:ml-auto">
                  <button
                    onClick={() => setQrFor(property)}
                    disabled={!property.code}
                    title={property.code ? 'Tarjeta con QR para imprimir' : 'La propiedad no tiene código'}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl text-sm font-medium text-gray-800 bg-gray-100 hover:bg-gray-200 disabled:opacity-40"
                  >
                    <QrCode size={18} /> QR
                  </button>
                  <button
                    onClick={() => handleEdit(property)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100"
                  >
                    <Pencil size={18} /> Editar
                  </button>
                  <button
                    onClick={() => handleDelete(property)}
                    aria-label="Eliminar"
                    title="Eliminar"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-xl text-red-600 bg-red-50 hover:bg-red-100"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </article>
          ))}

          {properties.length > 0 && visible.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              Ninguna propiedad coincide con la búsqueda.
            </div>
          )}

          {properties.length === 0 && (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
              <p className="text-gray-500 mb-4">No hay propiedades registradas</p>
              <button
                onClick={handleNewProperty}
                className="bg-black text-white px-6 h-11 rounded-xl hover:bg-gray-800 transition-colors"
              >
                Agregar primera propiedad
              </button>
            </div>
          )}
        </div>
      </main>

      {/* ── Botón flotante "nueva" (solo móvil) ──────────────────────── */}
      <button
        onClick={handleNewProperty}
        aria-label="Nueva propiedad"
        className="sm:hidden fixed right-4 z-30 h-14 pl-4 pr-5 rounded-full bg-black text-white shadow-lg flex items-center gap-2 font-medium active:scale-95 transition-transform"
        style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
      >
        <Plus size={22} /> Nueva
      </button>

      {docsFor && (
        <DocsLinkSheet property={docsFor.property} role={docsFor.role} onClose={() => setDocsFor(null)} />
      )}

      {/* ── Selector de tarjeta QR (hoja inferior en móvil) ──────────── */}
      {qrFor && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => !qrBusy && setQrFor(null)} />
          <div
            className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold">Tarjeta QR · {qrFor.code}</h2>
                <p className="text-sm text-gray-500 truncate">{qrFor.title}</p>
              </div>
              <button
                onClick={() => setQrFor(null)}
                disabled={!!qrBusy}
                aria-label="Cerrar"
                className="w-10 h-10 -mr-2 -mt-1 flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>
            <div className="grid gap-2.5">
              {QR_VARIANTS.map(({ id, label, hint }) => (
                <button
                  key={id}
                  onClick={() => handleQrImage(qrFor, id)}
                  disabled={!!qrBusy}
                  className="text-left rounded-2xl border border-gray-200 px-4 py-3.5 hover:border-black disabled:opacity-50 transition-colors"
                >
                  <span className="block font-medium text-gray-900">
                    {qrBusy === id ? 'Generando…' : label}
                  </span>
                  <span className="block text-sm text-gray-500">{hint}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-4">
              15×10 cm listos para imprimir. En el celular se abre el menú para guardar o compartir la imagen.
            </p>
          </div>
        </div>
      )}

      {titlesOpen && (
        <TitlesReview
          properties={properties}
          onClose={() => setTitlesOpen(false)}
          onApplied={() => { setTitlesOpen(false); loadProperties() }}
        />
      )}

      <PropertyModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingProperty(null)
        }}
        onSuccess={loadProperties}
        galleryEnabled={properties.some((p) => 'gallery' in p)}
        property={editingProperty}
      />
    </div>
  )
}

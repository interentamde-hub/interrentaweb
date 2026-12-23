import { useState, useEffect } from 'react'
import { uploadBlob, removeStoredImages } from '../../services/propertyImages'
import { compressImage, formatBytes } from '../../lib/compressImage'
import { suggestTitles } from '../../services/titles'
import { createProperty, updateProperty } from '../../services/property.service'

const initialForm = {
  title: '',
  description: '',
  price: '',
  property_type: 'apartamento',
  contract_type: 'arriendo',
  status: 'disponible',
  sector: '',
  subsector: '',
  bedrooms: '',
  bathrooms: '',
  area: '',
  address: '',
  instagram_url: ''
}

const MAX_GALLERY = 30
let galleryKey = 0

/** Fotos de la galería: las ya subidas ({ url }) y las nuevas ({ file: resultado de compressImage }). */
const toGalleryItems = (urls) => (urls || []).map((url) => ({ key: ++galleryKey, url, preview: url }))

// galleryEnabled: la tabla ya tiene la columna "gallery" (si no, no se envía)
export default function PropertyModal({ isOpen, onClose, onSuccess, property = null, galleryEnabled = false }) {
  const [form, setForm] = useState(property || initialForm)
  // Foto nueva ya comprimida: { blob, ext, before, after, compressed }
  const [image, setImage] = useState(null)
  const [compressing, setCompressing] = useState(false)
  const [gallery, setGallery] = useState([])
  const [galleryBusy, setGalleryBusy] = useState(null) // texto de progreso
  const [titleBusy, setTitleBusy] = useState(false)
  const [titleError, setTitleError] = useState(null)
  const [preview, setPreview] = useState(property?.cover_url || null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const isEditing = !!property

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  useEffect(() => {
    if (property) {
      setForm({ ...initialForm, ...property })
      setPreview(property.cover_url || null)
    } else {
      setForm(initialForm)
      setPreview(null)
    }
    setImage(null)
    setError(null)
    setGallery(toGalleryItems(property?.gallery))
    setGalleryBusy(null)
  }, [property, isOpen])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  // Se comprime al elegirla (no al guardar) para mostrar cuánto se ahorró
  const handleImageChange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setCompressing(true)
    setPreview(URL.createObjectURL(file))
    try {
      setImage(await compressImage(file))
    } finally {
      setCompressing(false)
    }
  }

  const handleSuggestTitle = async () => {
    setTitleBusy(true)
    setTitleError(null)
    try {
      const { titles } = await suggestTitles([{ ...form, code: property?.code || 'NUEVA' }])
      if (titles[0]?.title) setForm((prev) => ({ ...prev, title: titles[0].title }))
    } catch (err) {
      setTitleError(err.message)
    } finally {
      setTitleBusy(false)
    }
  }

  const handleGalleryAdd = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_GALLERY - gallery.length)
    e.target.value = ''
    if (!files.length) return
    for (let i = 0; i < files.length; i++) {
      setGalleryBusy(`Optimizando ${i + 1} de ${files.length}…`)
      const file = await compressImage(files[i])
      setGallery((g) => [...g, { key: ++galleryKey, file, preview: URL.createObjectURL(file.blob) }])
    }
    setGalleryBusy(null)
  }

  const moveGalleryItem = (index, delta) => {
    setGallery((g) => {
      const j = index + delta
      if (j < 0 || j >= g.length) return g
      const next = [...g]
      ;[next[index], next[j]] = [next[j], next[index]]
      return next
    })
  }

  const removeGalleryItem = (index) => setGallery((g) => g.filter((_, i) => i !== index))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      let cover_url = form.cover_url || null

      if (image) {
        cover_url = await uploadBlob(image.blob, image.ext)
      }

      // Galería: sube las nuevas en orden y conserva las ya subidas
      let galleryUrls = null
      if (galleryEnabled) {
        galleryUrls = []
        const pending = gallery.filter((it) => it.file).length
        let uploaded = 0
        for (const it of gallery) {
          if (it.url) { galleryUrls.push(it.url); continue }
          uploaded += 1
          setGalleryBusy(`Subiendo fotos ${uploaded} de ${pending}…`)
          galleryUrls.push(await uploadBlob(it.file.blob, it.file.ext))
        }
        setGalleryBusy(null)
      }

      const propertyData = {
        title: form.title,
        description: form.description,
        cover_url,
        price: parseFloat(form.price) || 0,
        property_type: form.property_type,
        contract_type: form.contract_type,
        status: form.status,
        sector: form.sector || null,
        subsector: form.subsector || null,
        bedrooms: parseInt(form.bedrooms) || null,
        bathrooms: parseInt(form.bathrooms) || null,
        area: parseFloat(form.area) || null,
        address: form.address || null,
        instagram_url: form.instagram_url || null,
        ...(galleryUrls && { gallery: galleryUrls })
      }

      let result
      if (isEditing) {
        result = await updateProperty(property.id, propertyData)
      } else {
        result = await createProperty(propertyData)
      }

      if (result.error) throw result.error

      // Fotos que se quitaron de la galería: se borran del almacenamiento
      if (galleryUrls) {
        const removed = (property?.gallery || []).filter((u) => !galleryUrls.includes(u))
        if (removed.length) removeStoredImages(removed)
      }

      onSuccess()
      onClose()
    } catch (err) {
      setError(err.message)
      setGalleryBusy(null)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 sm:overflow-y-auto">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="flex min-h-full items-stretch sm:items-center justify-center sm:p-4">
        <div className="ir-admin relative bg-white w-full sm:max-w-2xl sm:rounded-2xl shadow-xl h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="shrink-0 bg-white border-b px-4 sm:px-6 py-3 sm:py-4 flex justify-between items-center sm:rounded-t-2xl z-10" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
            <h2 className="text-lg sm:text-xl font-semibold">
              {isEditing ? 'Editar Propiedad' : 'Nueva Propiedad'}
            </h2>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="w-10 h-10 -mr-2 flex items-center justify-center rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Form con scroll */}
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
            {/* Código generado (solo lectura si está editando) */}
            {isEditing && property.code && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Código</label>
                <input
                  type="text"
                  value={property.code}
                  disabled
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
                />
              </div>
            )}

            {/* Imagen */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Imagen de portada</label>
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:border-gray-400 transition-colors">
                {preview ? (
                  <div className="relative">
                    <img src={preview} alt="Preview" className="w-full h-48 sm:h-40 object-cover rounded-lg" />
                    {(compressing || image?.compressed) && (
                      <p className="mt-2 text-xs text-gray-500">
                        {compressing
                          ? 'Optimizando foto…'
                          : `Foto optimizada: ${formatBytes(image.before)} → ${formatBytes(image.after)}`}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => { setImage(null); setPreview(null); setForm(p => ({...p, cover_url: null})) }}
                      aria-label="Quitar imagen" className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer block py-4">
                    <svg className="w-10 h-10 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm text-gray-500">Toca para subir una foto</span>
                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                  </label>
                )}
              </div>
            </div>

            {/* Galería */}
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Galería de fotos {gallery.length > 0 && <span className="text-gray-400 font-normal">({gallery.length})</span>}
                </label>
                {galleryBusy && <span className="text-xs text-gray-500">{galleryBusy}</span>}
              </div>
              {galleryEnabled ? (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {gallery.map((it, i) => (
                      <div key={it.key} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                        <img src={it.preview} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                        <span className="absolute top-1 left-1 bg-black/60 text-white text-[11px] px-1.5 rounded">{i + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeGalleryItem(i)}
                          aria-label={`Quitar foto ${i + 1}`}
                          className="absolute top-1 right-1 w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <div className="absolute bottom-1 inset-x-1 flex justify-between">
                          <button type="button" onClick={() => moveGalleryItem(i, -1)} disabled={i === 0} aria-label="Mover antes"
                            className="w-7 h-7 rounded-full bg-white/90 text-gray-800 flex items-center justify-center disabled:opacity-0">‹</button>
                          <button type="button" onClick={() => moveGalleryItem(i, 1)} disabled={i === gallery.length - 1} aria-label="Mover después"
                            className="w-7 h-7 rounded-full bg-white/90 text-gray-800 flex items-center justify-center disabled:opacity-0">›</button>
                        </div>
                      </div>
                    ))}
                    {gallery.length < MAX_GALLERY && (
                      <label className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-gray-400">
                        <svg className="w-7 h-7 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeWidth={1.8} d="M12 5v14M5 12h14" /></svg>
                        <span className="text-xs">Agregar fotos</span>
                        <input type="file" accept="image/*" multiple onChange={handleGalleryAdd} className="hidden" disabled={!!galleryBusy} />
                      </label>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5">
                    Puedes elegir varias a la vez. Se optimizan solas. Usa ‹ › para ordenarlas. La portada va aparte, arriba.
                  </p>
                </>
              ) : (
                <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  La galería se activa cuando se agregue la columna &quot;gallery&quot; en Supabase.
                </p>
              )}
            </div>

            {/* Título */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">Título *</label>
                <button
                  type="button"
                  onClick={handleSuggestTitle}
                  disabled={titleBusy}
                  className="inline-flex items-center gap-1 text-sm font-medium text-amber-600 hover:text-amber-700 disabled:opacity-50"
                >
                  ✨ {titleBusy ? 'Pensando…' : 'Sugerir'}
                </button>
              </div>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent"
                placeholder="Ej: Apartamento con terraza en Sajonia, Rionegro"
              />
              {titleError ? (
                <p className="text-xs text-red-600 mt-1">{titleError}</p>
              ) : (
                <p className="text-xs text-gray-500 mt-1">
                  Tipo + lo mejor que tiene + sector. Llena primero los datos y la descripción para que la sugerencia sea mejor.
                </p>
              )}
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent resize-none"
                placeholder="Describe la propiedad..."
              />
            </div>

            {/* Grid de campos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Precio *</label>
                <input
                  type="number"
                  inputMode="numeric"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de contrato</label>
                <select
                  name="contract_type"
                  value={form.contract_type}
                  onChange={handleChange}
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value="arriendo">Arriendo</option>
                  <option value="venta">Venta</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de inmueble</label>
                <select
                  name="property_type"
                  value={form.property_type}
                  onChange={handleChange}
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value="apartamento">Apartamento</option>
                  <option value="casa">Casa</option>
                  <option value="oficina">Oficina</option>
                  <option value="lote">Lote</option>
                  <option value="local">Local comercial</option>
                  <option value="finca">Finca</option>
                  <option value="bodega">Bodega</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value="disponible">Disponible</option>
                  <option value="reservado">Reservado</option>
                  <option value="no_disponible">No disponible</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sector</label>
                <input 
                  type="text" 
                  name="sector" 
                  value={form.sector} 
                  onChange={handleChange}
                  placeholder="Ej: Rionegro"
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subsector</label>
                <input 
                  type="text" 
                  name="subsector" 
                  value={form.subsector} 
                  onChange={handleChange}
                  placeholder="Ej: Llanogrande"
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Habitaciones</label>
                <input 
                  type="number" 
                  inputMode="numeric" 
                  name="bedrooms" 
                  value={form.bedrooms} 
                  onChange={handleChange}
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Baños</label>
                <input 
                  type="number" 
                  inputMode="numeric" 
                  name="bathrooms" 
                  value={form.bathrooms} 
                  onChange={handleChange}
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Área (m²)</label>
                <input 
                  type="number" 
                  inputMode="decimal" 
                  step="any" 
                  name="area" 
                  value={form.area} 
                  onChange={handleChange}
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
                <input 
                  type="text" 
                  name="address" 
                  value={form.address} 
                  onChange={handleChange}
                  placeholder="Dirección completa"
                  className="w-full px-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent" 
                />
              </div>
            </div>

            {/* Instagram URL - Nuevo campo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                URL de Instagram (galería de fotos)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </span>
                <input
                  type="url"
                  name="instagram_url"
                  value={form.instagram_url}
                  onChange={handleChange}
                  placeholder="https://www.instagram.com/p/..."
                  className="w-full pl-12 pr-4 py-3 sm:py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Pega el enlace de Instagram donde están las fotos adicionales de esta propiedad
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            </div>

            {/* Botones: fijos abajo, fuera del área con scroll */}
            <div
              className="shrink-0 border-t bg-white px-4 sm:px-6 pt-3 flex gap-3"
              style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
            >
              <button 
                type="button" 
                onClick={onClose}
                className="flex-1 px-6 py-3 sm:py-2.5 text-base border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={loading || compressing || !!galleryBusy}
                className="flex-1 px-6 h-12 bg-black text-white rounded-xl hover:bg-gray-800 disabled:opacity-50 font-medium"
              >
                {loading ? (galleryBusy || 'Guardando...') : (isEditing ? 'Actualizar' : 'Crear')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
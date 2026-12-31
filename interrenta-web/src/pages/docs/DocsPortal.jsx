import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Check, FileText, Loader2, Lock, Trash2, Upload, AlertCircle, MessageCircle, ShieldCheck } from 'lucide-react'
import logo from '../../assets/LogointerrentaTransparente.png'
import { CHECKLISTS, CENTRALES_TEXT, isVisible, isDone, progress, missingRequired } from '../../lib/docsChecklist'
import { fetchDocLink, saveDocAnswers, submitDocs, uploadDocFile, removeDocFile } from '../../services/docs.service'
import { whatsappUrl } from '../../lib/contact'
import './docs.css'

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.doc,.docx,application/pdf,image/*'
const TYPE_LABEL = {
  apartamento: 'Apartamento', casa: 'Casa', oficina: 'Oficina', lote: 'Lote',
  local: 'Local comercial', finca: 'Finca', bodega: 'Bodega',
}

const fmtSize = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/** Token: documentacion.interrenta.com/<token> o /documentos/<token> */
function tokenFromPath(pathname) {
  const m = pathname.match(/^\/(?:documentos\/)?([a-f0-9]{32})\/?$/i)
  return m ? m[1].toLowerCase() : null
}

export default function DocsPortal() {
  const token = useMemo(() => tokenFromPath(window.location.pathname), [])
  const [state, setState] = useState({ status: token ? 'loading' : 'invalid' })
  const [answers, setAnswers] = useState({})
  const [files, setFiles] = useState([])
  const [uploads, setUploads] = useState([]) // { key, item, name, progress, error }
  const [saveState, setSaveState] = useState('idle')
  const [submit, setSubmit] = useState({ status: 'idle' })
  const dirty = useRef(false)
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    if (!token) return
    fetchDocLink(token)
      .then((data) => {
        setAnswers(data.answers || {})
        setFiles(data.files || [])
        setState({ status: 'ready', data })
        if (data.submittedAt) setSubmit({ status: 'done', at: data.submittedAt })
      })
      .catch((err) => setState({ status: 'invalid', message: err.message }))
  }, [token])

  // Guardado automático de lo escrito (borrador)
  useEffect(() => {
    if (!dirty.current) return
    setSaveState('saving')
    const id = setTimeout(() => {
      saveDocAnswers(token, answers)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('error'))
    }, 900)
    return () => clearTimeout(id)
  }, [answers, token])

  const setAnswer = useCallback((key, value) => {
    dirty.current = true
    setAnswers((a) => ({ ...a, [key]: value }))
  }, [])

  const filesByItem = useMemo(() => {
    const out = {}
    for (const f of files) (out[f.item] ||= []).push(f)
    return out
  }, [files])

  const addFiles = (item, list) => {
    for (const file of Array.from(list || [])) {
      const key = `${Date.now()}-${Math.random()}`
      if (file.size > 25 * 1024 * 1024) {
        setUploads((u) => [...u, { key, item, name: file.name, progress: 0, error: 'Pesa más de 25 MB.' }])
        continue
      }
      setUploads((u) => [...u, { key, item, name: file.name, progress: 0 }])
      // Una subida a la vez: así las carpetas de Drive se crean una sola vez.
      queue.current = queue.current.then(async () => {
        try {
          const row = await uploadDocFile(token, item, file, (p) =>
            setUploads((u) => u.map((x) => (x.key === key ? { ...x, progress: p } : x))),
          )
          setFiles((f) => [...f, row])
          setUploads((u) => u.filter((x) => x.key !== key))
        } catch (err) {
          setUploads((u) => u.map((x) => (x.key === key ? { ...x, error: err.message } : x)))
        }
      })
    }
  }

  const removeFile = async (file) => {
    if (!window.confirm(`¿Quitar "${file.name}"?`)) return
    setFiles((f) => f.filter((x) => x.id !== file.id))
    try {
      await removeDocFile(token, file.id)
    } catch (err) {
      setFiles((f) => [...f, file])
      window.alert(err.message)
    }
  }

  if (state.status === 'loading') {
    return (
      <Shell>
        <div className="grid min-h-[70svh] place-items-center text-[var(--muted)]">
          <Loader2 className="animate-spin" size={28} aria-label="Cargando" />
        </div>
      </Shell>
    )
  }

  if (state.status === 'invalid') {
    return (
      <Shell>
        <div className="mx-auto max-w-md px-6 py-24 text-center">
          <p className="ir-eyebrow justify-center">Portal de documentos</p>
          <h1 className="ir-display mt-5 text-4xl text-[var(--text)]">
            Este enlace <em>no está activo</em>.
          </h1>
          <p className="mt-5 text-[var(--muted)] leading-relaxed">
            {state.message && !/no existe/.test(state.message) ? state.message : 'Puede que haya cambiado o que tenga un error. Pídele a tu asesor de InterRenta el enlace vigente.'}
          </p>
          <a
            href={whatsappUrl('Hola, necesito el enlace para cargar los documentos de mi negocio.')}
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-[var(--brass)] px-6 font-semibold text-[var(--ink)]"
          >
            <MessageCircle size={18} /> Escribir al asesor
          </a>
        </div>
      </Shell>
    )
  }

  const { data } = state
  const checklist = CHECKLISTS[data.role]
  const p = data.property || {}
  const { done, total } = progress(checklist, answers, filesByItem)
  const pct = total ? Math.round((done / total) * 100) : 0
  const uploading = uploads.some((u) => !u.error)

  const handleSubmit = async () => {
    const missing = missingRequired(checklist, answers, filesByItem)
    const centrales = checklist.consent === 'centrales'
    if (centrales ? !answers.__centrales : !answers.__autorizacion) {
      setSubmit({
        status: 'error',
        message: centrales
          ? 'Para enviar, confirma la autorización de consulta en centrales de riesgo.'
          : 'Para enviar, marca la autorización de tratamiento de datos.',
      })
      document.getElementById(centrales ? 'centrales' : 'autorizacion')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (missing.length && !window.confirm(`Faltan ${missing.length} dato(s) obligatorio(s). Puedes enviar ahora y completarlos después con este mismo enlace. ¿Enviar de todas formas?`)) {
      document.getElementById(`item-${missing[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setSubmit({ status: 'sending' })
    try {
      const r = await submitDocs(token, answers)
      setSubmit({ status: 'done', at: r.submittedAt, fresh: true })
    } catch (err) {
      setSubmit({ status: 'error', message: err.message })
    }
  }

  return (
    <Shell>
      <Helmet>
        <title>{`Documentos · ${checklist.label} · ${p.code || 'InterRenta'}`}</title>
      </Helmet>

      {/* ── Inmueble ─────────────────────────────────────────────────── */}
      <section className="relative">
        <div className="relative mx-auto max-w-3xl px-4 pt-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-[var(--carbon)]">
            {p.cover ? (
              <img src={p.cover} alt={p.title || 'Inmueble'} className="h-64 w-full object-cover sm:h-80" />
            ) : (
              <div className="h-48 w-full bg-[radial-gradient(circle_at_30%_20%,#2a2620,#131210)]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--ink)] via-[var(--ink)]/55 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brass)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
                {checklist.label}
              </span>
              <h1 className="ir-display mt-3 text-[1.85rem] text-white sm:text-[2.6rem]">{p.title || 'Tu inmueble'}</h1>
              <p className="mt-2 text-sm text-white/75">
                {[TYPE_LABEL[p.type] || p.type, p.subsector || p.sector, p.code].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Saludo ───────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-5 pt-10 sm:px-8">
        <p className="ir-eyebrow">{checklist.title}</p>
        <p className="ir-display mt-4 text-2xl text-[var(--text)] sm:text-3xl">Cordial saludo.</p>
        <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">{checklist.intro}</p>
        <ul className="mt-5 grid gap-2 text-sm text-[var(--muted)] sm:grid-cols-3">
          <li className="docs-tip"><Upload size={16} /> Toca cada caja y sube una foto o un PDF.</li>
          <li className="docs-tip"><Check size={16} /> Lo que escribes se guarda solo.</li>
          <li className="docs-tip"><Lock size={16} /> Este enlace es solo para ti.</li>
        </ul>
      </section>

      {/* ── Avance (fijo arriba) ─────────────────────────────────────── */}
      <div className="sticky top-0 z-20 mt-8 border-y border-white/10 bg-[var(--ink)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-5 py-3 sm:px-8">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-semibold text-[var(--text)]">{done} de {total} listos</span>
              <span className="text-[var(--muted)]">
                {saveState === 'saving' ? 'Guardando…' : saveState === 'saved' ? 'Guardado' : saveState === 'error' ? 'Sin conexión: reintenta' : ''}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-[var(--brass)] transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Secciones ────────────────────────────────────────────────── */}
      <div className="ir-on-ivory docs-paper">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          {checklist.sections.map((section, si) => (
            <section key={section.id} className="mb-10">
              <div className="mb-4 flex items-baseline gap-3 px-1">
                <span className="ir-display text-3xl text-[var(--brass-deep)]">{String(si + 1).padStart(2, '0')}</span>
                <h2 className="ir-display text-2xl text-[var(--ink-text)] sm:text-[1.7rem]">{section.title}</h2>
              </div>
              <div className="grid gap-3">
                {section.items.filter((item) => isVisible(item, answers)).map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    answers={answers}
                    setAnswer={setAnswer}
                    files={filesByItem[item.id] || []}
                    uploads={uploads.filter((u) => u.item === item.id)}
                    done={isDone(item, answers, filesByItem)}
                    onAdd={(list) => addFiles(item.id, list)}
                    onRemove={removeFile}
                    onDismiss={(key) => setUploads((u) => u.filter((x) => x.key !== key))}
                  />
                ))}
              </div>
            </section>
          ))}

          {/* ── Autorización de centrales de riesgo (arriendo) ─────────── */}
          {checklist.consent === 'centrales' && (
            <section className="mb-10">
              <div className="mb-4 flex items-baseline gap-3 px-1">
                <span className="ir-display text-3xl text-[var(--brass-deep)]">{String(checklist.sections.length + 1).padStart(2, '0')}</span>
                <h2 className="ir-display text-2xl text-[var(--ink-text)] sm:text-[1.7rem]">Autorización de consulta</h2>
              </div>
              <div id="centrales" className="docs-consent">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--brass)]/15 text-[var(--brass-light)]">
                    <ShieldCheck size={22} />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brass-light)]">Centrales de riesgo y Habeas Data</p>
                    <p className="text-sm text-[var(--muted)]">Datacrédito Experian · TransUnion (CIFIN)</p>
                  </div>
                </div>
                <div className="mt-5 space-y-3 text-[0.95rem] leading-relaxed text-[var(--text)]/90">
                  {CENTRALES_TEXT.map((t) => <p key={t.slice(0, 24)}>{t}</p>)}
                </div>
                <p className="ir-display mt-6 text-xl text-[var(--text)]">
                  Por favor, confírmenos expresamente si autoriza esta consulta y el tratamiento de sus datos personales.
                </p>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!!answers.__centrales}
                  onClick={() => setAnswer('__centrales', !answers.__centrales)}
                  className={`docs-consent-btn ${answers.__centrales ? 'is-on' : ''}`}
                >
                  <span className="docs-consent-box">{answers.__centrales && <Check size={18} strokeWidth={3} />}</span>
                  <span className="text-left">
                    <b className="block">Sí, autorizo</b>
                    <span className="text-sm opacity-80">la consulta en centrales de riesgo y el tratamiento de mis datos personales</span>
                  </span>
                </button>
                {answers.__centrales && answers.__centrales_at && (
                  <p className="mt-3 text-xs text-[var(--muted)]">
                    Autorizado el {new Date(answers.__centrales_at).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })}.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* ── Envío ─────────────────────────────────────────────────── */}
          <section className="rounded-[1.5rem] border border-[var(--brass-deep)]/30 bg-white/70 p-5 sm:p-7">
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              <b className="text-[var(--ink-text)]">Importante:</b> {checklist.important}
            </p>
            {checklist.consent !== 'centrales' && (
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[var(--ink-text)]">
              <input
                id="autorizacion"
                type="checkbox"
                className="docs-check mt-0.5"
                checked={!!answers.__autorizacion}
                onChange={(e) => setAnswer('__autorizacion', e.target.checked)}
              />
              <span>
                Autorizo a InterRenta a tratar mis datos personales y los documentos que cargo, únicamente para este
                proceso de compraventa, conforme a la Ley 1581 de 2012 y a la{' '}
                <a href="https://www.interrenta.com/privacidad" target="_blank" rel="noreferrer" className="font-semibold text-[var(--brass-deep)] underline underline-offset-2">
                  política de tratamiento de datos
                </a>.
              </span>
            </label>
            )}

            {submit.status === 'error' && (
              <p className="mt-4 flex items-center gap-2 text-sm font-medium text-red-700">
                <AlertCircle size={16} /> {submit.message}
              </p>
            )}
            {submit.status === 'done' && (
              <div className="mt-5 rounded-2xl bg-[var(--pine)] p-4 text-sm text-[var(--text)]">
                <p className="flex items-center gap-2 font-semibold">
                  <Check size={18} className="text-[var(--brass-light)]" />
                  {submit.fresh ? '¡Recibido! Gracias por tu colaboración.' : 'Ya enviaste tu información.'}
                </p>
                <p className="mt-1 text-[var(--muted)]">
                  Tu asesor la revisará y te contactará. Si te falta algo, vuelve a este mismo enlace, complétalo y envía
                  otra vez.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submit.status === 'sending' || uploading}
              className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-8 text-base font-semibold text-[var(--ivory)] transition hover:bg-black disabled:opacity-50 sm:w-auto"
            >
              {submit.status === 'sending' ? (
                <><Loader2 size={18} className="animate-spin" /> Enviando…</>
              ) : uploading ? (
                <><Loader2 size={18} className="animate-spin" /> Esperando que terminen las subidas…</>
              ) : submit.status === 'done' ? (
                'Enviar de nuevo con los cambios'
              ) : (
                'Enviar a InterRenta'
              )}
            </button>
          </section>
        </div>
      </div>
    </Shell>
  )
}

function Shell({ children }) {
  return (
    <div className="docs-root min-h-svh bg-[var(--ink)] text-[var(--text)]">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <title>Documentos · InterRenta</title>
      </Helmet>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4 sm:px-8">
        <img src={logo} alt="InterRenta" className="h-14 w-auto object-contain" />
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
          <Lock size={13} /> Enlace privado
        </span>
      </header>
      {children}
      <footer className="mx-auto max-w-3xl px-5 py-10 text-center text-xs leading-relaxed text-[var(--muted)] sm:px-8">
        <p className="ir-display text-base text-[var(--text)]">InterRenta</p>
        <p className="mt-1">Venta y renta de propiedad raíz · Acompañamiento y gestión inmobiliaria profesional.</p>
        <a href={whatsappUrl('Hola, tengo una duda con el portal de documentos.')} className="mt-3 inline-flex items-center gap-1.5 text-[var(--brass-light)] underline-offset-4 hover:underline">
          <MessageCircle size={14} /> ¿Dudas? Escríbele a tu asesor
        </a>
      </footer>
    </div>
  )
}

function ItemCard({ item, answers, setAnswer, files, uploads, done, onAdd, onRemove, onDismiss }) {
  const na = !!answers[`${item.id}__na`]
  const inputRef = useRef(null)
  const [over, setOver] = useState(false)

  return (
    <div id={`item-${item.id}`} className={`docs-card ${done ? 'is-done' : ''}`}>
      <div className="flex items-start gap-3">
        <span className={`docs-tick ${done ? 'is-on' : ''}`} aria-hidden="true">{done && <Check size={14} strokeWidth={3} />}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug text-[var(--ink-text)]">
            {item.label}
            {item.optional && <span className="ml-2 text-xs font-normal text-[var(--ink-muted)]">si aplica</span>}
          </p>
          {item.hint && <p className="mt-0.5 text-sm leading-snug text-[var(--ink-muted)]">{item.hint}</p>}
        </div>
      </div>

      {!na && (
        <div className="mt-3 sm:pl-9">
          {item.type === 'file' && (
            <>
              {files.length > 0 && (
                <ul className="mb-2 grid gap-1.5">
                  {files.map((f) => (
                    <li key={f.id} className="docs-file">
                      <FileText size={16} className="shrink-0 text-[var(--brass-deep)]" />
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="shrink-0 text-xs text-[var(--ink-muted)]">{f.size ? fmtSize(f.size) : ''}</span>
                      <button type="button" onClick={() => onRemove(f)} aria-label={`Quitar ${f.name}`} className="docs-icon-btn">
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {uploads.map((u) => (
                <div key={u.key} className={`docs-file mb-1.5 ${u.error ? 'is-error' : ''}`}>
                  {u.error ? <AlertCircle size={16} className="shrink-0" /> : <Loader2 size={16} className="shrink-0 animate-spin text-[var(--brass-deep)]" />}
                  <span className="min-w-0 flex-1 truncate">{u.error ? `${u.name}: ${u.error}` : u.name}</span>
                  {u.error ? (
                    <button type="button" onClick={() => onDismiss(u.key)} className="text-xs font-semibold underline">Cerrar</button>
                  ) : (
                    <span className="shrink-0 text-xs tabular-nums">{Math.round(u.progress * 100)}%</span>
                  )}
                  {!u.error && <span className="docs-bar" style={{ width: `${Math.max(4, u.progress * 100)}%` }} />}
                </div>
              ))}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setOver(true) }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); onAdd(e.dataTransfer.files) }}
                className={`docs-drop ${over ? 'is-over' : ''}`}
              >
                <Upload size={18} />
                <span>{files.length ? 'Agregar otro archivo' : 'Subir foto o PDF'}</span>
              </button>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                multiple={item.multiple}
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => { onAdd(e.target.files); e.target.value = '' }}
              />
            </>
          )}

          {item.type === 'text' && (
            item.long ? (
              <textarea
                rows={3}
                value={answers[item.id] || ''}
                onChange={(e) => setAnswer(item.id, e.target.value)}
                className="docs-input min-h-[5.5rem] resize-y py-3"
                aria-label={item.label}
              />
            ) : (
              <input
                type={item.input || 'text'}
                inputMode={item.input === 'tel' ? 'tel' : undefined}
                autoComplete={{ nombre: 'name', telefono: 'tel', correo: 'email', direccion: 'street-address' }[item.id]}
                value={answers[item.id] || ''}
                onChange={(e) => setAnswer(item.id, e.target.value)}
                className="docs-input"
                aria-label={item.label}
              />
            )
          )}

          {(item.type === 'choice' || item.type === 'multi') && (
            <div className="flex flex-wrap gap-2" role={item.type === 'choice' ? 'radiogroup' : 'group'} aria-label={item.label}>
              {item.options.map((o) => {
                const current = answers[item.id]
                const on = item.type === 'choice' ? current === o.value : Array.isArray(current) && current.includes(o.value)
                const toggle = () => {
                  if (item.type === 'choice') return setAnswer(item.id, o.value)
                  const list = Array.isArray(current) ? current : []
                  // "Ninguna" excluye a las demás
                  let next = on ? list.filter((x) => x !== o.value) : [...list, o.value]
                  if (!on && o.value === 'ninguna') next = ['ninguna']
                  else if (!on) next = next.filter((x) => x !== 'ninguna')
                  setAnswer(item.id, next)
                }
                return (
                  <button
                    key={o.value}
                    type="button"
                    role={item.type === 'choice' ? 'radio' : 'checkbox'}
                    aria-checked={on}
                    onClick={toggle}
                    className={`docs-pill ${on ? 'is-on' : ''}`}
                  >
                    {on && <Check size={14} strokeWidth={3} />}
                    {o.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {item.optional && (
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--ink-muted)] sm:ml-9">
          <input
            type="checkbox"
            className="docs-check"
            checked={na}
            onChange={(e) => setAnswer(`${item.id}__na`, e.target.checked)}
          />
          No aplica en mi caso
        </label>
      )}
    </div>
  )
}

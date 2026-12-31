import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Check, FileText, Loader2, Lock, Trash2, UploadCloud, AlertCircle, MessageCircle, ShieldCheck, MapPin, Save, Download } from 'lucide-react'
import logo from '../../assets/logo-interrenta-light.png'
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
        if (data.submittedAt) setSubmit({ status: 'done', at: data.submittedAt, pdf: data.constancia })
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
        <div className="grid min-h-[60svh] place-items-center text-[var(--d-muted)]">
          <Loader2 className="animate-spin" size={26} aria-label="Cargando" />
        </div>
      </Shell>
    )
  }

  if (state.status === 'invalid') {
    return (
      <Shell>
        <div className="mx-auto max-w-md px-6 py-20 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-[var(--d-line)] bg-white text-[var(--d-accent)]">
            <Lock size={22} />
          </span>
          <h1 className="docs-title mt-6 text-[1.9rem]">Este enlace no está activo</h1>
          <p className="mt-3 leading-relaxed text-[var(--d-muted)]">
            {state.message && !/no existe/.test(state.message)
              ? state.message
              : 'Es posible que haya sido reemplazado o que esté incompleto. Solicite a su asesor de InterRenta el enlace vigente.'}
          </p>
          <a
            href={whatsappUrl('Hola, necesito el enlace para cargar los documentos de mi negocio.')}
            className="docs-btn mt-8"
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
  const centrales = checklist.consent === 'centrales'
  const place = [p.subsector, p.sector].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ')

  const sectionStats = checklist.sections.map((section) => {
    const items = section.items.filter((item) => isVisible(item, answers))
    return { id: section.id, title: section.title, total: items.length, done: items.filter((i) => isDone(i, answers, filesByItem)).length }
  })

  const handleSubmit = async () => {
    const missing = missingRequired(checklist, answers, filesByItem)
    if (centrales ? !answers.__centrales : !answers.__autorizacion) {
      setSubmit({
        status: 'error',
        message: centrales
          ? 'Para enviar, confirme la autorización de consulta en centrales de riesgo.'
          : 'Para enviar, marque la autorización de tratamiento de datos.',
      })
      document.getElementById(centrales ? 'centrales' : 'autorizacion')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (missing.length && !window.confirm(`Faltan ${missing.length} dato(s) obligatorio(s). Puede enviar ahora y completarlos después con este mismo enlace. ¿Enviar de todas formas?`)) {
      document.getElementById(`item-${missing[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setSubmit({ status: 'sending' })
    try {
      const r = await submitDocs(token, answers)
      setSubmit({ status: 'done', at: r.submittedAt, fresh: true, pdf: true })
      // La constancia se descarga sola; también queda el botón por si el navegador la bloquea.
      const a = document.createElement('a')
      a.href = pdfUrl
      a.download = ''
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (err) {
      setSubmit({ status: 'error', message: err.message })
    }
  }

  const pdfUrl = `/api/docs?a=pdf&t=${token}`

  const saveLabel =
    saveState === 'saving' ? 'Guardando…' : saveState === 'saved' ? 'Cambios guardados' : saveState === 'error' ? 'Sin conexión' : 'Guardado automático'

  return (
    <Shell>
      <Helmet>
        <title>{`${checklist.title} · ${p.code || 'InterRenta'}`}</title>
      </Helmet>

      {/* ── Avance fijo (móvil) ─────────────────────────────────────── */}
      <div className="docs-mobilebar lg:hidden">
        <div className="flex items-center justify-between text-[0.78rem]">
          <span className="font-semibold text-[var(--d-ink)]">{done} de {total} completados</span>
          <span className={`inline-flex items-center gap-1 ${saveState === 'error' ? 'text-red-700' : 'text-[var(--d-muted)]'}`}>
            <Save size={12} /> {saveLabel}
          </span>
        </div>
        <div className="docs-track mt-2"><div className="docs-fill" style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-[19.5rem_minmax(0,1fr)] lg:gap-12 lg:pt-10">
        {/* ── Panel del inmueble ──────────────────────────────────── */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="docs-panel overflow-hidden">
            <div className="flex gap-4 p-3 lg:block lg:p-0">
              <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-[var(--d-bg)] lg:h-48 lg:w-full lg:rounded-none">
                {p.cover ? (
                  <img src={p.cover} alt={p.title || 'Inmueble'} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-[var(--d-muted)]"><MapPin size={22} /></div>
                )}
              </div>
              <div className="min-w-0 self-center lg:p-5 lg:pb-4">
                <p className="docs-kicker">{[TYPE_LABEL[p.type] || p.type, p.code].filter(Boolean).join(' · ')}</p>
                <h1 className="docs-title mt-1 text-[1.15rem] leading-snug lg:text-[1.35rem]">{p.title || 'Inmueble'}</h1>
                {place && (
                  <p className="mt-1 flex items-center gap-1 text-[0.85rem] text-[var(--d-muted)]">
                    <MapPin size={13} className="shrink-0" /> {place}
                  </p>
                )}
              </div>
            </div>

            {/* Avance (escritorio) */}
            <div className="hidden border-t border-[var(--d-line)] p-5 lg:block">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[var(--d-ink)]">Avance</span>
                <span className="text-sm tabular-nums text-[var(--d-muted)]">{done} de {total}</span>
              </div>
              <div className="docs-track mt-2.5"><div className="docs-fill" style={{ width: `${pct}%` }} /></div>
              <ol className="mt-5 grid gap-1">
                {sectionStats.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#sec-${s.id}`} className="docs-navlink">
                      <span className={`docs-step ${s.total && s.done === s.total ? 'is-done' : ''}`}>
                        {s.total && s.done === s.total ? <Check size={12} strokeWidth={3} /> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{s.title}</span>
                      <span className="tabular-nums text-xs text-[var(--d-muted)]">{s.done}/{s.total}</span>
                    </a>
                  </li>
                ))}
                {centrales && (
                  <li>
                    <a href="#centrales" className="docs-navlink">
                      <span className={`docs-step ${answers.__centrales ? 'is-done' : ''}`}>
                        {answers.__centrales ? <Check size={12} strokeWidth={3} /> : checklist.sections.length + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate">Autorización de consulta</span>
                    </a>
                  </li>
                )}
              </ol>
              <p className={`mt-4 flex items-center gap-1.5 text-xs ${saveState === 'error' ? 'text-red-700' : 'text-[var(--d-muted)]'}`}>
                <Save size={13} /> {saveLabel}
              </p>
            </div>
          </div>

          <a href={whatsappUrl(`Hola, tengo una duda con el portal de documentos del inmueble ${p.code || ''}.`)} className="docs-help mt-3 hidden lg:flex">
            <MessageCircle size={16} />
            <span>¿Tiene dudas? <b>Escriba a su asesor</b></span>
          </a>
        </aside>

        {/* ── Formulario ─────────────────────────────────────────── */}
        <main className="min-w-0">
          <header className="max-w-2xl">
            <p className="docs-kicker text-[var(--d-accent)]">{checklist.title}</p>
            <h2 className="docs-title mt-2 text-[1.75rem] sm:text-[2.1rem]">Cordial saludo.</h2>
            <p className="mt-3 leading-relaxed text-[var(--d-muted)]">{checklist.intro}</p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.85rem] text-[var(--d-ink)]">
              <li className="docs-note"><UploadCloud size={16} /> Foto o PDF, hasta 25 MB</li>
              <li className="docs-note"><Save size={16} /> Lo que escribe se guarda solo</li>
              <li className="docs-note"><Lock size={16} /> Enlace personal y confidencial</li>
            </ul>
          </header>

          <div className="mt-10 grid gap-8">
            {checklist.sections.map((section, si) => {
              const stat = sectionStats[si]
              return (
                <section key={section.id} id={`sec-${section.id}`} className="docs-section">
                  <div className="docs-section-head">
                    <span className="docs-num">{si + 1}</span>
                    <h3 className="min-w-0 flex-1 text-[1.05rem] font-semibold tracking-[-0.01em] text-[var(--d-ink)] sm:text-[1.15rem]">{section.title}</h3>
                    <span className="text-xs tabular-nums text-[var(--d-muted)]">{stat.done}/{stat.total}</span>
                  </div>
                  <div className="docs-panel divide-y divide-[var(--d-line)]">
                    {section.items.filter((item) => isVisible(item, answers)).map((item) => (
                      <ItemRow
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
              )
            })}

            {/* ── Autorización de centrales de riesgo (arriendo) ──── */}
            {centrales && (
              <section id="centrales" className="docs-section">
                <div className="docs-section-head">
                  <span className="docs-num">{checklist.sections.length + 1}</span>
                  <h3 className="min-w-0 flex-1 text-[1.05rem] font-semibold tracking-[-0.01em] text-[var(--d-ink)] sm:text-[1.15rem]">Autorización de consulta</h3>
                </div>
                <div className="docs-panel docs-consent">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--d-accent-bg)] text-[var(--d-accent)]">
                      <ShieldCheck size={20} />
                    </span>
                    <div>
                      <p className="font-semibold text-[var(--d-ink)]">Centrales de riesgo y Habeas Data</p>
                      <p className="text-sm text-[var(--d-muted)]">Datacrédito Experian · TransUnion (CIFIN) · Ley 1581 de 2012 y Ley 1266 de 2008</p>
                    </div>
                  </div>
                  <div className="docs-legal mt-5">
                    {CENTRALES_TEXT.map((t) => <p key={t.slice(0, 24)}>{t}</p>)}
                  </div>
                  <p className="mt-5 font-medium text-[var(--d-ink)]">
                    Por favor, confírmenos expresamente si autoriza esta consulta y el tratamiento de sus datos personales.
                  </p>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={!!answers.__centrales}
                    onClick={() => setAnswer('__centrales', !answers.__centrales)}
                    className={`docs-agree ${answers.__centrales ? 'is-on' : ''}`}
                  >
                    <span className="docs-box">{answers.__centrales && <Check size={15} strokeWidth={3} />}</span>
                    <span className="text-left leading-snug">
                      <b className="block font-semibold">Sí, autorizo</b>
                      <span className="text-sm text-[var(--d-muted)]">la consulta en centrales de riesgo y el tratamiento de mis datos personales.</span>
                    </span>
                  </button>
                  {answers.__centrales && answers.__centrales_at && (
                    <p className="mt-2 text-xs text-[var(--d-muted)]">
                      Autorizado el {new Date(answers.__centrales_at).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })}.
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* ── Envío ─────────────────────────────────────────────── */}
            <section className="docs-panel p-5 sm:p-7">
              <p className="text-sm leading-relaxed text-[var(--d-muted)]">
                <b className="font-semibold text-[var(--d-ink)]">Importante.</b> {checklist.important}
              </p>
              {!centrales && (
                <div
                  id="autorizacion"
                  role="checkbox"
                  tabIndex={0}
                  aria-checked={!!answers.__autorizacion}
                  onClick={() => setAnswer('__autorizacion', !answers.__autorizacion)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setAnswer('__autorizacion', !answers.__autorizacion) }
                  }}
                  className={`docs-agree ${answers.__autorizacion ? 'is-on' : ''}`}
                >
                  <span className="docs-box">{answers.__autorizacion && <Check size={15} strokeWidth={3} />}</span>
                  <span className="text-left text-sm leading-relaxed text-[var(--d-ink)]">
                    Autorizo a InterRenta a tratar mis datos personales y los documentos que cargo, únicamente para este
                    proceso, conforme a la Ley 1581 de 2012 y a la{' '}
                    <a
                      href="https://www.interrenta.com/privacidad"
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="font-semibold text-[var(--d-accent)] underline underline-offset-2"
                    >
                      política de tratamiento de datos
                    </a>.
                  </span>
                </div>
              )}

              {submit.status === 'error' && (
                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-red-700">
                  <AlertCircle size={16} className="shrink-0" /> {submit.message}
                </p>
              )}
              {submit.status === 'done' && (
                <div className="docs-success mt-5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--d-ok)] text-white">
                    <Check size={18} strokeWidth={3} />
                  </span>
                  <div className="text-sm">
                    <p className="font-semibold text-[var(--d-ink)]">
                      {submit.fresh ? 'Información recibida. Gracias por su colaboración.' : 'Su información ya fue enviada.'}
                    </p>
                    <p className="mt-0.5 leading-relaxed text-[var(--d-muted)]">
                      Su asesor la revisará y se pondrá en contacto. Si le falta algo, puede completarlo con este mismo
                      enlace y enviar de nuevo.
                    </p>
                    {submit.pdf && (
                      <a href={pdfUrl} download className="docs-pdf">
                        <Download size={16} /> Descargar constancia (PDF)
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[var(--d-muted)] sm:max-w-[16rem]">
                  {done} de {total} completados. Puede enviar y completar lo pendiente después.
                </p>
                <button type="button" onClick={handleSubmit} disabled={submit.status === 'sending' || uploading} className="docs-btn">
                  {submit.status === 'sending' ? (
                    <><Loader2 size={18} className="animate-spin" /> Enviando…</>
                  ) : uploading ? (
                    <><Loader2 size={18} className="animate-spin" /> Terminando subidas…</>
                  ) : submit.status === 'done' ? (
                    'Enviar actualización'
                  ) : (
                    'Enviar a InterRenta'
                  )}
                </button>
              </div>
            </section>
          </div>
        </main>
      </div>
    </Shell>
  )
}

function Shell({ children }) {
  return (
    <div className="docs-root flex min-h-svh flex-col">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="theme-color" content="#ffffff" />
        <title>Documentos · InterRenta</title>
      </Helmet>
      <header className="docs-topbar">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <img src={logo} alt="InterRenta" className="h-11 w-auto" />
          <div className="flex items-center gap-4 text-[0.8rem] text-[var(--d-muted)]">
            <span className="hidden font-medium text-[var(--d-ink)] sm:inline">Portal de documentos</span>
            <span className="hidden h-4 w-px bg-[var(--d-line)] sm:inline-block" />
            <span className="inline-flex items-center gap-1.5"><Lock size={13} /> Conexión segura</span>
          </div>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-[var(--d-line)] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[var(--d-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p><b className="font-semibold text-[var(--d-ink)]">InterRenta</b> · Venta y renta de propiedad raíz</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <a href="https://www.interrenta.com/privacidad" target="_blank" rel="noreferrer" className="hover:text-[var(--d-ink)]">Privacidad</a>
            <a href="https://www.interrenta.com/terminos" target="_blank" rel="noreferrer" className="hover:text-[var(--d-ink)]">Términos</a>
            <a href={whatsappUrl('Hola, tengo una duda con el portal de documentos.')} className="hover:text-[var(--d-ink)]">Ayuda por WhatsApp</a>
          </p>
        </div>
      </footer>
    </div>
  )
}

function ItemRow({ item, answers, setAnswer, files, uploads, done, onAdd, onRemove, onDismiss }) {
  const na = !!answers[`${item.id}__na`]
  const inputRef = useRef(null)
  const [over, setOver] = useState(false)

  return (
    <div id={`item-${item.id}`} className="docs-item">
      <div className="flex items-start gap-3">
        <span className={`docs-status ${done ? 'is-done' : ''}`} aria-label={done ? 'Completado' : 'Pendiente'}>
          {done && <Check size={12} strokeWidth={3.2} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug text-[var(--d-ink)]">
            {item.label}
            {item.optional && <span className="docs-tag">Si aplica</span>}
          </p>
          {item.hint && <p className="mt-0.5 text-[0.85rem] leading-snug text-[var(--d-muted)]">{item.hint}</p>}

          {!na && (
            <div className="mt-3">
              {item.type === 'file' && (
                <>
                  {(files.length > 0 || uploads.length > 0) && (
                    <ul className="mb-2 grid gap-1.5">
                      {files.map((f) => (
                        <li key={f.id} className="docs-file">
                          <FileText size={16} className="shrink-0 text-[var(--d-accent)]" />
                          <span className="min-w-0 flex-1 truncate">{f.name}</span>
                          <span className="shrink-0 text-xs tabular-nums text-[var(--d-muted)]">{f.size ? fmtSize(f.size) : ''}</span>
                          <button type="button" onClick={() => onRemove(f)} aria-label={`Quitar ${f.name}`} className="docs-icon-btn">
                            <Trash2 size={15} />
                          </button>
                        </li>
                      ))}
                      {uploads.map((u) => (
                        <li key={u.key} className={`docs-file ${u.error ? 'is-error' : ''}`}>
                          {u.error ? <AlertCircle size={16} className="shrink-0" /> : <Loader2 size={16} className="shrink-0 animate-spin text-[var(--d-accent)]" />}
                          <span className="min-w-0 flex-1 truncate">{u.error ? `${u.name}: ${u.error}` : u.name}</span>
                          {u.error ? (
                            <button type="button" onClick={() => onDismiss(u.key)} className="px-2 text-xs font-semibold underline">Cerrar</button>
                          ) : (
                            <span className="shrink-0 pr-2 text-xs tabular-nums">{Math.round(u.progress * 100)}%</span>
                          )}
                          {!u.error && <span className="docs-bar" style={{ width: `${Math.max(4, u.progress * 100)}%` }} />}
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setOver(true) }}
                    onDragLeave={() => setOver(false)}
                    onDrop={(e) => { e.preventDefault(); setOver(false); onAdd(e.dataTransfer.files) }}
                    className={`docs-drop ${over ? 'is-over' : ''}`}
                  >
                    <UploadCloud size={18} className="shrink-0" />
                    <span className="font-semibold">{files.length ? 'Agregar otro archivo' : 'Seleccionar archivo'}</span>
                    <span className="hidden text-[var(--d-muted)] sm:inline">o arrástrelo aquí</span>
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
                        className={`docs-option ${on ? 'is-on' : ''}`}
                      >
                        <span className={`docs-option-mark ${item.type === 'choice' ? 'is-radio' : ''}`}>
                          {on && (item.type === 'choice' ? <span className="docs-dot" /> : <Check size={11} strokeWidth={3.2} />)}
                        </span>
                        {o.label}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {item.optional && (
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-[0.85rem] text-[var(--d-muted)]">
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
      </div>
    </div>
  )
}

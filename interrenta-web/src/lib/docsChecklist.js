/**
 * Lo que se le pide a cada persona en el portal de documentación
 * (documentacion.interrenta.com). Lo usan el portal (src/pages/docs) y el
 * servidor (api/docs.js) para validar y armar el resumen que va a Drive.
 *
 * Tipos de ítem:
 *   file   → caja para subir archivos (multiple: varios archivos)
 *   text   → campo de texto (long: área de varias líneas; input: tel, email, date…)
 *   choice → opciones de una sola respuesta
 *   multi  → opciones de varias respuestas
 * optional: muestra "No aplica" y no cuenta como pendiente si se marca.
 * showIf:   { otroItem: [valores] } solo aparece si ese otro ítem tiene uno de esos valores.
 */

const ESTADO_CIVIL = [
  { value: 'soltero', label: 'Soltero(a)' },
  { value: 'casado', label: 'Casado(a)' },
  { value: 'union', label: 'Unión marital de hecho' },
  { value: 'divorciado', label: 'Divorciado(a) o separado(a)' },
  { value: 'viudo', label: 'Viudo(a)' },
]
const CON_PAREJA = { estado_civil: ['casado', 'union'] }

const PERSONAL = {
  id: 'personal',
  title: 'Documentación personal',
  items: [
    { id: 'cedula', type: 'file', multiple: true, required: true, label: 'Cédula de ciudadanía', hint: 'Por ambas caras. Puedes subir dos fotos o un solo PDF.' },
    { id: 'estado_civil', type: 'choice', required: true, label: 'Estado civil', options: ESTADO_CIVIL },
    { id: 'nombre', type: 'text', required: true, label: 'Nombre completo' },
    { id: 'telefono', type: 'text', input: 'tel', required: true, label: 'Teléfono' },
    { id: 'correo', type: 'text', input: 'email', required: true, label: 'Correo electrónico' },
    { id: 'direccion', type: 'text', required: true, label: 'Dirección de residencia' },
    { id: 'conyuge', type: 'text', long: true, required: true, showIf: CON_PAREJA, label: 'Datos del cónyuge o compañero(a) permanente', hint: 'Nombre completo, cédula y teléfono.' },
    { id: 'cedula_conyuge', type: 'file', multiple: true, optional: true, showIf: CON_PAREJA, label: 'Cédula del cónyuge o compañero(a)', hint: 'Por ambas caras, si debe firmar o dar su consentimiento.' },
  ],
}

export const CHECKLISTS = {
  vendedor: {
    role: 'vendedor',
    label: 'Vendedor',
    title: 'Documentos para la venta del inmueble',
    intro:
      'Con el propósito de avanzar de manera organizada y segura en el proceso de compraventa de su inmueble, agradecemos su colaboración con los siguientes documentos e información.',
    sections: [
      PERSONAL,
      {
        id: 'inmueble',
        title: 'Documentación del inmueble',
        items: [
          { id: 'tradicion', type: 'file', multiple: true, required: true, label: 'Certificado de tradición y libertad', hint: 'Actualizado, de no más de 30 días.' },
          { id: 'escritura', type: 'file', multiple: true, required: true, label: 'Escritura pública de adquisición', hint: 'La escritura con la que usted adquirió el inmueble.' },
          { id: 'predial', type: 'file', multiple: true, required: true, label: 'Impuesto predial del año vigente', hint: 'El recibo y el soporte de pago.' },
          { id: 'paz_salvo_admin', type: 'file', multiple: true, optional: true, label: 'Paz y salvo de administración', hint: 'Si el inmueble pertenece a propiedad horizontal (conjunto o edificio).' },
          { id: 'parqueadero_info', type: 'text', long: true, optional: true, label: 'Parqueadero y cuarto útil', hint: 'Cuéntenos si están incluidos en la negociación, cuántos y su ubicación.' },
          { id: 'matriculas_independientes', type: 'file', multiple: true, optional: true, label: 'Matrículas independientes de parqueadero y cuarto útil', hint: 'Solo si tienen matrícula inmobiliaria propia.' },
        ],
      },
      {
        id: 'juridica',
        title: 'Información jurídica y administrativa',
        items: [
          {
            id: 'limitaciones', type: 'multi', required: true, label: '¿El inmueble tiene alguna de estas limitaciones?',
            options: [
              { value: 'ninguna', label: 'Ninguna' },
              { value: 'hipoteca', label: 'Hipoteca' },
              { value: 'embargo', label: 'Embargo' },
              { value: 'patrimonio', label: 'Patrimonio de familia' },
              { value: 'afectacion', label: 'Afectación a vivienda familiar' },
              { value: 'usufructo', label: 'Usufructo' },
              { value: 'otra', label: 'Otra' },
            ],
          },
          { id: 'limitaciones_detalle', type: 'text', long: true, required: true, showIf: { limitaciones: ['hipoteca', 'embargo', 'patrimonio', 'afectacion', 'usufructo', 'otra'] }, label: 'Cuéntenos el detalle', hint: 'Por ejemplo: con qué banco está la hipoteca y el saldo aproximado.' },
          {
            id: 'ocupacion', type: 'choice', required: true, label: '¿Cómo se encuentra el inmueble hoy?',
            options: [
              { value: 'desocupado', label: 'Desocupado' },
              { value: 'propietario', label: 'Lo habita el propietario' },
              { value: 'arrendado', label: 'Arrendado' },
              { value: 'otro', label: 'Ocupado por otra persona' },
            ],
          },
          { id: 'ocupacion_detalle', type: 'text', long: true, required: true, showIf: { ocupacion: ['arrendado', 'otro'] }, label: 'Detalle de la ocupación', hint: 'Hasta cuándo va el contrato o cuándo quedaría libre.' },
          {
            id: 'deudas', type: 'choice', required: true, label: '¿Hay deudas pendientes de administración, servicios públicos o impuestos?',
            options: [
              { value: 'no', label: 'No, todo está al día' },
              { value: 'si', label: 'Sí' },
            ],
          },
          { id: 'deudas_detalle', type: 'text', long: true, required: true, showIf: { deudas: ['si'] }, label: '¿Cuáles y por qué valor aproximado?' },
          { id: 'cert_bancaria', type: 'file', multiple: true, optional: true, label: 'Certificación bancaria', hint: 'De la cuenta donde desea recibir el pago de la compraventa, cuando sea necesaria.' },
        ],
      },
      {
        id: 'negociacion',
        title: 'Información para la negociación',
        items: [
          { id: 'precio', type: 'text', required: true, label: 'Precio de venta acordado', hint: 'En pesos colombianos.' },
          { id: 'condiciones', type: 'text', long: true, optional: true, label: 'Condiciones especiales de la negociación' },
          { id: 'fecha_entrega', type: 'text', input: 'date', required: true, label: 'Fecha estimada de entrega del inmueble' },
          { id: 'disponibilidad_firma', type: 'text', long: true, required: true, label: 'Disponibilidad para firma de promesa y escritura', hint: 'Días y horarios en que puede firmar.' },
        ],
      },
    ],
  },

  comprador: {
    role: 'comprador',
    label: 'Comprador',
    title: 'Documentos para la compra del inmueble',
    intro:
      'Con el propósito de avanzar de manera organizada y segura en el proceso de compraventa, agradecemos su colaboración con los siguientes documentos e información.',
    sections: [
      PERSONAL,
      {
        id: 'pago',
        title: 'Forma de pago y soportes',
        items: [
          {
            id: 'forma_pago', type: 'multi', required: true, label: '¿Cómo realizará el pago?',
            options: [
              { value: 'propios', label: 'Recursos propios' },
              { value: 'credito', label: 'Crédito hipotecario' },
              { value: 'leasing', label: 'Leasing habitacional' },
              { value: 'cesantias', label: 'Cesantías o subsidio' },
              { value: 'venta', label: 'Venta de otro inmueble' },
            ],
          },
          { id: 'carta_credito', type: 'file', multiple: true, required: true, showIf: { forma_pago: ['credito', 'leasing'] }, label: 'Carta de aprobación del crédito o leasing', hint: 'La que entrega el banco con el monto aprobado.' },
          { id: 'soporte_recursos', type: 'file', multiple: true, optional: true, label: 'Soporte de los recursos', hint: 'Certificación bancaria o extracto que muestre los recursos propios.' },
          { id: 'origen_fondos', type: 'text', long: true, required: true, label: 'Origen de los fondos', hint: 'Por ejemplo: salario, ahorros, venta de un inmueble, herencia.' },
          { id: 'rut', type: 'file', multiple: true, optional: true, label: 'RUT', hint: 'Si es independiente o compra a nombre de una empresa.' },
        ],
      },
      {
        id: 'negociacion',
        title: 'Información para la negociación',
        items: [
          { id: 'precio', type: 'text', required: true, label: 'Precio de compra acordado', hint: 'En pesos colombianos.' },
          { id: 'plan_pagos', type: 'text', long: true, required: true, label: 'Plan de pagos', hint: 'Valor de la separación o arras, pagos y fechas.' },
          { id: 'a_nombre_de', type: 'text', long: true, optional: true, label: '¿A nombre de quién se hará la escritura?', hint: 'Si es a nombre de otra persona o de varias, indíquelo.' },
          { id: 'condiciones', type: 'text', long: true, optional: true, label: 'Condiciones especiales de la negociación' },
          { id: 'fecha_entrega', type: 'text', input: 'date', required: true, label: 'Fecha deseada de entrega del inmueble' },
          { id: 'disponibilidad_firma', type: 'text', long: true, required: true, label: 'Disponibilidad para firma de promesa y escritura', hint: 'Días y horarios en que puede firmar.' },
        ],
      },
    ],
  },
}

export const ROLES = ['vendedor', 'comprador']

/** El ítem aplica con las respuestas actuales (showIf). */
export function isVisible(item, answers) {
  if (!item.showIf) return true
  return Object.entries(item.showIf).every(([key, values]) => {
    const v = answers?.[key]
    if (Array.isArray(v)) return v.some((x) => values.includes(x))
    return values.includes(v)
  })
}

/** ¿El ítem ya está resuelto? files = { itemId: [archivos] } */
export function isDone(item, answers, files) {
  if (item.optional && answers?.[`${item.id}__na`]) return true
  if (item.type === 'file') return (files?.[item.id]?.length || 0) > 0
  const v = answers?.[item.id]
  if (Array.isArray(v)) return v.length > 0
  return typeof v === 'string' && v.trim().length > 0
}

/** Ítems visibles que cuentan para el avance: los obligatorios y los opcionales. */
export function progress(checklist, answers, files) {
  let total = 0
  let done = 0
  for (const section of checklist.sections) {
    for (const item of section.items) {
      if (!isVisible(item, answers)) continue
      total++
      if (isDone(item, answers, files)) done++
    }
  }
  return { total, done }
}

/** Faltantes obligatorios (para avisar antes de enviar). */
export function missingRequired(checklist, answers, files) {
  const out = []
  for (const section of checklist.sections) {
    for (const item of section.items) {
      if (item.required && isVisible(item, answers) && !isDone(item, answers, files)) out.push(item)
    }
  }
  return out
}

export function findItem(checklist, itemId) {
  for (const section of checklist.sections) {
    const item = section.items.find((i) => i.id === itemId)
    if (item) return item
  }
  return null
}

/** Texto legible de una respuesta (para el resumen en Drive y el admin). */
export function answerText(item, answers) {
  if (item.optional && answers?.[`${item.id}__na`]) return 'No aplica'
  const v = answers?.[item.id]
  if (item.type === 'choice') return item.options.find((o) => o.value === v)?.label || ''
  if (item.type === 'multi') {
    return (Array.isArray(v) ? v : []).map((x) => item.options.find((o) => o.value === x)?.label || x).join(', ')
  }
  return typeof v === 'string' ? v.trim() : ''
}

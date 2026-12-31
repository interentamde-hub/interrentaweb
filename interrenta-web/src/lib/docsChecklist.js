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

const RUT = { id: 'rut', type: 'file', multiple: true, optional: true, label: 'RUT', hint: 'Actualizado. Si es independiente o actúa a nombre de una empresa.' }
const OTROS = { id: 'otros', type: 'file', multiple: true, optional: true, label: 'Otros documentos', hint: 'Cualquier otro documento que quiera enviarnos para este proceso.' }

/** Autorización de consulta en centrales de riesgo (arrendatario y deudor). */
export const CENTRALES_TEXT = [
  'Con el propósito de avanzar con el proceso de firma del contrato solicito amablemente su autorización para realizar la consulta de su información en las centrales de riesgo y centrales de información financiera, crediticia, comercial y de servicios, tales como Datacrédito Experian y TransUnion (CIFIN).',
  'Esta consulta tiene como finalidad verificar y analizar su perfil financiero y capacidad de cumplimiento, como parte del proceso de selección previo a la aprobación y eventual firma del contrato de arrendamiento.',
  'De igual manera, solicitamos su autorización para el tratamiento de sus datos personales, conforme a la Ley 1581 de 2012, la Ley 1266 de 2008 y demás normas concordantes sobre protección de datos personales y Habeas Data.',
  'Sus datos serán utilizados exclusivamente para los fines relacionados con el estudio de arrendamiento y serán tratados bajo criterios de confidencialidad y seguridad.',
  'Al aceptar, usted manifiesta que conoce sus derechos a consultar, actualizar y rectificar sus datos personales, solicitar información sobre su tratamiento y ejercer los demás derechos establecidos en la legislación vigente.',
]

const FIRMA = 'Inter Renta\nVenta y renta de propiedad raíz.'

/** Arriendo: lo mismo para el arrendatario y el deudor solidario. */
const rentalSections = () => [
  {
    id: 'personal',
    title: 'Documentación personal',
    items: [
      { id: 'cedula', type: 'file', multiple: true, required: true, label: 'Copia de la cédula', hint: 'Por ambas caras. Puede subir dos fotos o un solo PDF.' },
      { id: 'nombre', type: 'text', required: true, label: 'Nombre completo' },
      { id: 'telefono', type: 'text', input: 'tel', required: true, label: 'Teléfono' },
      { id: 'correo', type: 'text', input: 'email', required: true, label: 'Correo electrónico' },
    ],
  },
  {
    id: 'ingresos',
    title: 'Ingresos y soportes',
    items: [
      {
        id: 'actividad', type: 'choice', required: true, label: '¿Cuál es su actividad económica?',
        options: [
          { value: 'empleado', label: 'Empleado(a)' },
          { value: 'independiente', label: 'Independiente' },
          { value: 'pensionado', label: 'Pensionado(a)' },
          { value: 'empresa', label: 'Empresa (persona jurídica)' },
        ],
      },
      { id: 'carta_laboral', type: 'file', multiple: true, required: true, showIf: { actividad: ['empleado'] }, label: 'Carta laboral', hint: 'Con cargo, salario, tipo de contrato y antigüedad. De no más de 30 días.' },
      { id: 'extractos', type: 'file', multiple: true, required: true, label: 'Extractos bancarios del último trimestre', hint: 'Los de los últimos tres meses.' },
      RUT,
      { id: 'declaracion_renta', type: 'file', multiple: true, optional: true, label: 'Declaración de renta', hint: 'La del último año, si declara.' },
      { id: 'camara_comercio', type: 'file', multiple: true, optional: true, label: 'Certificado de existencia y representación legal', hint: 'Cámara de Comercio, de no más de 30 días. Si es empresa o tiene negocio registrado.' },
      OTROS,
    ],
  },
  {
    id: 'referencias',
    title: 'Referencias',
    items: [
      { id: 'ref_laboral', type: 'text', long: true, required: true, label: 'Referencia laboral', hint: 'Nombre, empresa, cargo y teléfono.' },
      { id: 'ref_familiar', type: 'text', long: true, required: true, label: 'Referencia familiar', hint: 'Nombre, parentesco y teléfono. Que no viva con usted.' },
    ],
  },
]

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
    folder: 'Vendedor',
    consent: 'datos',
    important: 'La documentación será utilizada exclusivamente para las verificaciones y trámites relacionados con el proceso de compraventa.',
    invite: (url) =>
      `Cordial saludo.\n\nCon el propósito de avanzar de manera organizada y segura en el proceso de venta de su inmueble, quisiera solicitarle amablemente la documentación necesaria para realizar las respectivas verificaciones y preparar los documentos de la negociación.\n\nPuede cargarla de forma segura en este enlace personal:\n${url}\n\nLa información será manejada con absoluta reserva y utilizada únicamente para los trámites correspondientes a la compraventa.\n\nAgradezco mucho su colaboración y confianza.\n\n${FIRMA}`,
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
          RUT,
          OTROS,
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
    folder: 'Comprador',
    consent: 'datos',
    important: 'La documentación será utilizada exclusivamente para las verificaciones y trámites relacionados con el proceso de compraventa.',
    invite: (url) =>
      `Cordial saludo.\n\nPara continuar avanzando con el proceso de compra del inmueble, quisiera solicitarle muy amablemente algunos documentos e información necesarios para verificar los datos y preparar correctamente la documentación de la negociación.\n\nPuede cargarlos de forma segura en este enlace personal:\n${url}\n\nToda la información será tratada de manera confidencial y utilizada exclusivamente para este proceso.\n\nMuchas gracias por su disposición y confianza.\n\n${FIRMA}`,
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
          RUT,
          OTROS,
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

CHECKLISTS.arrendatario = {
  role: 'arrendatario',
  label: 'Arrendatario',
  folder: 'Arrendatario',
  consent: 'centrales',
  title: 'Documentos para el estudio de arrendamiento',
  intro:
    'Con el propósito de avanzar de manera organizada y segura con el estudio de arrendamiento, agradecemos su colaboración con los siguientes documentos e información.',
  important: 'La documentación será utilizada exclusivamente para el estudio de arrendamiento y la elaboración del contrato.',
  invite: (url) =>
    `Cordial saludo.\n\nCon el propósito de avanzar con el estudio de arrendamiento del inmueble, quisiera solicitarle amablemente algunos documentos e información necesarios para verificar los datos y preparar el contrato.\n\nPuede cargarlos de forma segura en este enlace personal, donde también encontrará la autorización para la consulta en centrales de riesgo:\n${url}\n\nToda la información será tratada de manera confidencial y utilizada exclusivamente para este proceso.\n\nMuchas gracias por su disposición y confianza.\n\n${FIRMA}`,
  sections: rentalSections(),
}

CHECKLISTS.deudor = {
  role: 'deudor',
  label: 'Deudor solidario',
  folder: 'Deudor solidario',
  consent: 'centrales',
  title: 'Documentos del deudor solidario',
  intro:
    'Usted ha sido propuesto(a) como deudor(a) solidario(a) en un contrato de arrendamiento. Para avanzar con el estudio, agradecemos su colaboración con los siguientes documentos e información.',
  important: 'La documentación será utilizada exclusivamente para el estudio de arrendamiento y la elaboración del contrato.',
  invite: (url) =>
    `Cordial saludo.\n\nUsted ha sido propuesto(a) como deudor(a) solidario(a) en el contrato de arrendamiento de un inmueble. Para avanzar con el estudio, quisiera solicitarle amablemente algunos documentos e información necesarios para verificar los datos.\n\nPuede cargarlos de forma segura en este enlace personal, donde también encontrará la autorización para la consulta en centrales de riesgo:\n${url}\n\nToda la información será tratada de manera confidencial y utilizada exclusivamente para este proceso.\n\nMuchas gracias por su disposición y confianza.\n\n${FIRMA}`,
  sections: rentalSections(),
}

export const ROLES = ['vendedor', 'comprador', 'arrendatario', 'deudor']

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

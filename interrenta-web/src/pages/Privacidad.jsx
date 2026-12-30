/**
 * Privacidad.jsx — Política de tratamiento de datos personales (Ley 1581 de 2012
 * y Decreto 1377 de 2013). La exige Google para el portal de documentos y la
 * ley colombiana para recibir datos y documentos de clientes.
 */
import Seo from "../components/common/Seo";
import Navbar from "../components/layout/Navbar";
import SiteFooter from "../components/home/SiteFooter";
import { EMAIL, PHONE_DISPLAY, whatsappUrl } from "../lib/contact";

const UPDATED = "29 de diciembre de 2026";

const SECTIONS = [
  {
    title: "Responsable del tratamiento",
    body: (
      <>
        <p>
          InterRenta, inmobiliaria de venta y renta de propiedad raíz en Medellín, su área metropolitana y el Oriente
          Antioqueño (Colombia), es responsable del tratamiento de los datos personales que recibe a través de su sitio
          web, su portal de documentos, WhatsApp, redes sociales y demás canales.
        </p>
        <p>
          Contacto: <a href={`mailto:${EMAIL}`}>{EMAIL}</a> · WhatsApp y teléfono{" "}
          <a href={whatsappUrl("Hola, tengo una consulta sobre mis datos personales.")}>{PHONE_DISPLAY}</a>.
        </p>
      </>
    ),
  },
  {
    title: "Datos que recolectamos",
    body: (
      <ul>
        <li>Datos de identificación y contacto: nombre, cédula, teléfono, correo, dirección y estado civil.</li>
        <li>Datos del cónyuge o compañero(a) permanente, cuando el negocio lo requiere.</li>
        <li>
          Documentos de un proceso de compraventa o arrendamiento: copia de la cédula, certificado de tradición y
          libertad, escrituras, impuesto predial, paz y salvos, certificaciones bancarias, cartas de aprobación de
          crédito y soportes de recursos.
        </li>
        <li>Información de la negociación: precio, condiciones, fechas y forma de pago.</li>
        <li>Datos de navegación del sitio (páginas visitadas, dispositivo), de forma agregada.</li>
      </ul>
    ),
  },
  {
    title: "Para qué los usamos",
    body: (
      <ul>
        <li>Atender sus solicitudes y mostrarle inmuebles en venta o arriendo.</li>
        <li>
          Verificar la situación jurídica del inmueble y de las partes, y adelantar los trámites de la promesa de
          compraventa, la escritura y la entrega.
        </li>
        <li>Coordinar con notarías, bancos, abogados y demás entidades que intervienen en el negocio.</li>
        <li>Cumplir obligaciones legales, incluida la prevención de lavado de activos.</li>
      </ul>
    ),
  },
  {
    title: "Portal de documentos y Google Drive",
    body: (
      <>
        <p>
          Los documentos que usted carga en documentacion.interrenta.com se guardan en una carpeta privada de la cuenta
          de Google Drive de InterRenta, separada por inmueble y por persona (vendedor o comprador). Cada enlace es único
          y personal.
        </p>
        <p>
          El portal solo tiene acceso a las carpetas y archivos que él mismo crea en esa cuenta; no lee ni modifica
          ningún otro archivo de Google Drive. La información no se vende ni se usa con fines publicitarios, y solo la
          consulta el equipo de InterRenta y quienes deban intervenir en su negocio.
        </p>
      </>
    ),
  },
  {
    title: "Sus derechos",
    body: (
      <ul>
        <li>Conocer, actualizar y rectificar sus datos.</li>
        <li>Pedir prueba de la autorización que nos dio.</li>
        <li>Saber qué uso les hemos dado.</li>
        <li>Revocar la autorización o pedir que los eliminemos, cuando no exista un deber legal o contractual de conservarlos.</li>
        <li>Presentar quejas ante la Superintendencia de Industria y Comercio.</li>
        <li>Acceder gratis a sus datos.</li>
      </ul>
    ),
  },
  {
    title: "Consultas y reclamos",
    body: (
      <p>
        Escríbanos a <a href={`mailto:${EMAIL}`}>{EMAIL}</a> con su nombre, cédula y su solicitud. Las consultas se
        responden en máximo diez (10) días hábiles y los reclamos en máximo quince (15) días hábiles, como lo establece
        la Ley 1581 de 2012.
      </p>
    ),
  },
  {
    title: "Seguridad y conservación",
    body: (
      <p>
        Usamos proveedores reconocidos (Google, Supabase y Vercel) con conexiones cifradas y acceso restringido. Los
        documentos se conservan mientras dure el negocio y el tiempo que exijan las obligaciones legales; después
        pueden eliminarse a solicitud suya.
      </p>
    ),
  },
  {
    title: "Vigencia",
    body: (
      <p>
        Esta política rige desde el {UPDATED}. Si la cambiamos, publicaremos la nueva versión en esta misma página.
      </p>
    ),
  },
];

export default function Privacidad() {
  return (
    <>
      <Seo
        title="Política de tratamiento de datos personales – InterRenta"
        description="Cómo InterRenta recolecta, usa y protege los datos personales y documentos de sus clientes, conforme a la Ley 1581 de 2012."
        path="/privacidad"
      />
      <Navbar />
      <main className="ir-on-ivory bg-[var(--ivory)] text-[var(--ink-text)]">
        <div className="mx-auto max-w-3xl px-5 pb-20 pt-32 sm:px-8 sm:pt-40">
          <p className="ir-eyebrow">Ley 1581 de 2012</p>
          <h1 className="ir-display mt-5 text-4xl sm:text-5xl">
            Política de tratamiento de <em>datos personales</em>
          </h1>
          <p className="mt-4 text-sm text-[var(--ink-muted)]">Última actualización: {UPDATED}</p>

          <div className="ir-legal mt-12 space-y-10">
            {SECTIONS.map((s, i) => (
              <section key={s.title}>
                <h2 className="ir-display flex items-baseline gap-3 text-2xl">
                  <span className="text-[var(--brass-deep)]">{String(i + 1).padStart(2, "0")}</span>
                  {s.title}
                </h2>
                <div className="mt-3 space-y-3 leading-relaxed text-[var(--ink-muted)]">{s.body}</div>
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter compact />
    </>
  );
}

/**
 * Terminos.jsx — Condiciones del servicio del sitio y del portal de documentos.
 * Google las enlaza en la pantalla de permiso del portal (documentacion.interrenta.com).
 */
import { Link } from "react-router-dom";
import Seo from "../components/common/Seo";
import Navbar from "../components/layout/Navbar";
import SiteFooter from "../components/home/SiteFooter";
import { EMAIL, PHONE_DISPLAY, whatsappUrl } from "../lib/contact";

const UPDATED = "29 de diciembre de 2026";

const SECTIONS = [
  {
    title: "Aceptación",
    body: (
      <p>
        Estas condiciones regulan el uso de www.interrenta.com y de su portal de documentos
        (documentacion.interrenta.com), operados por InterRenta. Al usarlos, usted las acepta. Si no está de acuerdo,
        le pedimos no usar el sitio.
      </p>
    ),
  },
  {
    title: "Información de los inmuebles",
    body: (
      <p>
        Las fotos, precios, áreas y características publicadas son informativas y pueden cambiar sin previo aviso. La
        disponibilidad y las condiciones definitivas de cada negocio se confirman directamente con un asesor de
        InterRenta y quedan en los documentos que firmen las partes. La publicación no constituye una oferta
        vinculante.
      </p>
    ),
  },
  {
    title: "Uso del sitio",
    body: (
      <ul>
        <li>Use el sitio solo para fines lícitos y relacionados con la búsqueda, compra, venta o arriendo de inmuebles.</li>
        <li>No intente acceder a áreas restringidas, alterar el funcionamiento del sitio ni extraer su contenido de forma masiva.</li>
        <li>El asistente virtual da orientación general; no reemplaza la asesoría de un asesor, abogado o notario.</li>
      </ul>
    ),
  },
  {
    title: "Portal de documentos",
    body: (
      <ul>
        <li>
          Cada enlace es único y personal para el vendedor o el comprador de un inmueble. No lo comparta: quien lo tenga
          puede ver y cargar información de ese proceso.
        </li>
        <li>Usted declara que los documentos y datos que carga son verdaderos, vigentes y que tiene derecho a entregarlos.</li>
        <li>
          Los archivos se guardan en una carpeta privada de InterRenta en Google Drive y se usan solo para el proceso de
          compraventa, como lo explica la <Link to="/privacidad">política de tratamiento de datos</Link>.
        </li>
        <li>InterRenta puede desactivar un enlace en cualquier momento, por ejemplo al terminar el negocio o si se comparte por error.</li>
      </ul>
    ),
  },
  {
    title: "Propiedad intelectual",
    body: (
      <p>
        La marca InterRenta, los textos, el diseño y las fotos del sitio pertenecen a InterRenta o a sus titulares y no
        pueden copiarse ni usarse con fines comerciales sin autorización escrita.
      </p>
    ),
  },
  {
    title: "Responsabilidad",
    body: (
      <p>
        Trabajamos para que el sitio esté disponible y la información sea correcta, pero no garantizamos que funcione sin
        interrupciones ni errores. InterRenta no responde por daños derivados de fallas técnicas ajenas a su control ni
        por el uso indebido que terceros hagan de un enlace compartido por el usuario.
      </p>
    ),
  },
  {
    title: "Datos personales",
    body: (
      <p>
        El tratamiento de sus datos se rige por nuestra <Link to="/privacidad">política de tratamiento de datos
        personales</Link>, conforme a la Ley 1581 de 2012.
      </p>
    ),
  },
  {
    title: "Ley aplicable y cambios",
    body: (
      <p>
        Estas condiciones se rigen por las leyes de la República de Colombia. Podemos actualizarlas; la versión vigente
        es la publicada en esta página, con su fecha de actualización.
      </p>
    ),
  },
  {
    title: "Contacto",
    body: (
      <p>
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a> · WhatsApp y teléfono{" "}
        <a href={whatsappUrl("Hola, tengo una consulta sobre las condiciones del servicio.")}>{PHONE_DISPLAY}</a>.
      </p>
    ),
  },
];

export default function Terminos() {
  return (
    <>
      <Seo
        title="Condiciones del servicio – InterRenta"
        description="Condiciones de uso del sitio de InterRenta y de su portal de documentos para vendedores y compradores."
        path="/terminos"
      />
      <Navbar />
      <main className="ir-on-ivory bg-[var(--ivory)] text-[var(--ink-text)]">
        <div className="mx-auto max-w-3xl px-5 pb-20 pt-32 sm:px-8 sm:pt-40">
          <p className="ir-eyebrow">InterRenta</p>
          <h1 className="ir-display mt-5 text-4xl sm:text-5xl">
            Condiciones del <em>servicio</em>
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

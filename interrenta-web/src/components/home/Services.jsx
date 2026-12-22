/**
 * Services.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Servicios en papel marfil: titular fijo a la izquierda (sticky en
 * escritorio) y los tres servicios numerados a la derecha, separados por
 * líneas finas, con lo que incluye cada uno.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import Reveal from "./Reveal";

const SERVICES = [
  {
    title: "Arriendo",
    lead: "Para quien busca dónde vivir.",
    desc: "Te mostramos inmuebles revisados según la zona, el presupuesto y lo que necesitas. Coordinamos las visitas y te acompañamos con el contrato hasta la entrega.",
    items: ["Visitas coordinadas", "Revisión del contrato", "Entrega con inventario"],
  },
  {
    title: "Venta",
    lead: "Para comprar o vender con claridad.",
    desc: "Si compras, opciones verificadas y una negociación transparente. Si vendes, presentamos tu inmueble con buenas fotos y filtramos a los interesados reales.",
    items: ["Publicación profesional", "Filtro de interesados", "Acompañamiento al cierre"],
  },
  {
    title: "Gestión integral",
    lead: "Para propietarios.",
    desc: "Nos ocupamos de tu inmueble: lo publicamos, buscamos al arrendatario adecuado y hacemos el seguimiento para que tú no tengas que estar pendiente.",
    items: ["Búsqueda de arrendatario", "Contrato y seguimiento", "Un solo contacto"],
  },
];

export default function Services() {
  return (
    <section id="servicios" className="ir-on-ivory px-5 sm:px-8 py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Reveal><span className="ir-eyebrow">N.º 04 — Servicios</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl">
                Lo que <em>hacemos</em> por ti
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-7 max-w-sm text-[0.98rem] leading-[1.75]" style={{ color: "var(--ink-muted)" }}>
                Tres maneras de trabajar juntos, con la misma forma de hacerlo: todo claro y por escrito.
              </p>
            </Reveal>
          </div>
        </div>

        <ol className="lg:col-span-7 lg:col-start-6">
          {SERVICES.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.06}>
              <div className={`grid gap-6 py-10 sm:grid-cols-[4.5rem_1fr] sm:py-12 ${i === 0 ? "" : "border-t"}`} style={{ borderColor: "var(--ink-line)" }}>
                <span className="ir-num text-[2.6rem] leading-none italic" style={{ color: "var(--brass-deep)" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="ir-display text-[2.1rem] sm:text-[2.6rem]">{s.title}</h3>
                  <p className="mt-2 text-[0.78rem] font-semibold uppercase tracking-[0.22em]" style={{ color: "var(--brass-deep)" }}>
                    {s.lead}
                  </p>
                  <p className="mt-5 max-w-xl text-[1rem] leading-[1.8]" style={{ color: "var(--ink-muted)" }}>
                    {s.desc}
                  </p>
                  <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.92rem]" style={{ color: "var(--ink-text)" }}>
                    {s.items.map((it) => (
                      <li key={it} className="flex items-center gap-2">
                        <span className="h-px w-4" style={{ background: "var(--brass-deep)" }} />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

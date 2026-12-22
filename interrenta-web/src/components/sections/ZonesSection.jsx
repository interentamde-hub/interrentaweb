/**
 * ZonesSection.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * "Dónde vivir": índice editorial de los municipios con página propia.
 * Cada fila: número, nombre en Fraunces, una línea que describe la zona,
 * cuántos inmuebles hay y la portada real de uno de ellos.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { Link } from "react-router-dom";
import Reveal from "../home/Reveal";

const ZONES = [
  { slug: "rionegro", nombre: "Rionegro", keyword: "rionegro", desc: "Dinámica y conectada, a minutos del aeropuerto y de Llanogrande." },
  { slug: "el-retiro", nombre: "El Retiro", keyword: "retiro", desc: "Campestre y tranquila: casas, fincas y clima templado." },
  { slug: "envigado", nombre: "Envigado", keyword: "envigado", desc: "Alto de Palmas y la vida del Valle con aire de montaña." },
  { slug: "san-vicente", nombre: "San Vicente de Ferrer", keyword: "san vicente", desc: "Naturaleza abierta para fincas y retiros." },
];

function matchZone(properties, keyword) {
  const k = keyword.toLowerCase();
  return (properties || []).filter((p) =>
    [p.sector, p.subsector, p.address].some((v) => (v || "").toLowerCase().includes(k)),
  );
}

export default function ZonesSection({ properties = [] }) {
  return (
    <section className="px-5 sm:px-8 py-24 sm:py-32" style={{ background: "var(--carbon)" }}>
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Reveal><span className="ir-eyebrow">Zonas</span></Reveal>
            <Reveal delay={0.05}>
              <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl" style={{ color: "var(--text)" }}>
                Dónde <em>vivir</em> en Antioquia
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9">
            <p className="text-[0.98rem] leading-[1.75]" style={{ color: "var(--muted)" }}>
              Cada municipio tiene su carácter. Elige la zona y mira solo lo que hay disponible allí.
            </p>
          </Reveal>
        </div>

        <ul className="mt-14 border-t sm:mt-20" style={{ borderColor: "var(--line)" }}>
          {ZONES.map((zone, i) => {
            const matches = matchZone(properties, zone.keyword);
            const cover = matches.find((p) => p.cover_url)?.cover_url;
            const count = matches.length;
            return (
              <Reveal as="li" key={zone.slug} delay={i * 0.06}>
                <Link
                  to={`/${zone.slug}`}
                  data-cursor="hover"
                  className="group grid grid-cols-[2.2rem_1fr_auto] items-center gap-4 border-b py-6 sm:grid-cols-[3.5rem_1.1fr_1fr_6rem_9rem] sm:gap-8 sm:py-8"
                  style={{ borderColor: "var(--line)" }}
                >
                  <span className="ir-num text-sm" style={{ color: "var(--brass)" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="ir-display text-[2rem] leading-[0.95] transition-all duration-500 group-hover:translate-x-2 group-hover:italic group-hover:text-[var(--brass-light)] sm:text-[3.2rem]"
                    style={{ color: "var(--text)" }}
                  >
                    {zone.nombre}
                  </span>
                  <span className="hidden text-[0.95rem] leading-relaxed sm:block" style={{ color: "var(--muted)" }}>
                    {zone.desc}
                  </span>
                  <span className="hidden text-right text-[0.78rem] uppercase tracking-[0.2em] sm:block" style={{ color: "var(--muted)" }}>
                    <span className="ir-num text-[1.4rem] normal-case tracking-normal" style={{ color: "var(--text)" }}>{count}</span>
                    <br />{count === 1 ? "inmueble" : "inmuebles"}
                  </span>
                  <span className="relative block h-16 w-20 overflow-hidden rounded-[2px] sm:h-24 sm:w-36" style={{ background: "var(--panel)" }}>
                    {cover && (
                      <img
                        src={cover}
                        alt={`Inmuebles en ${zone.nombre}`}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover opacity-70 grayscale-[35%] transition-all duration-700 group-hover:scale-110 group-hover:opacity-100 group-hover:grayscale-0"
                      />
                    )}
                    <span className="absolute bottom-1.5 right-2 text-[10px] font-semibold text-white/90 sm:hidden">{count}</span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

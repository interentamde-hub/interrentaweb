/**
 * IntroSearch.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Primera sección después del hero, en papel marfil: presentación de la
 * inmobiliaria (Medellín, área metropolitana y Oriente) + buscador conversacional (abre el asistente con el texto).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useState } from "react";
import Reveal from "./Reveal";
import { ArrowLong } from "../ui/Icons";

const EXAMPLES = [
  "Arriendo en Rionegro, 3 alcobas",
  "Casa campestre en El Retiro",
  "Apartamento en venta en Envigado",
];

export default function IntroSearch({ onAsk }) {
  const [q, setQ] = useState("");

  const ask = (text) => {
    const t = (text ?? q).trim();
    if (!t) return;
    onAsk?.(t);
    setQ("");
  };

  return (
    <section className="ir-on-ivory relative px-5 sm:px-8 py-20 sm:py-28 lg:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-12 lg:gap-10">
        {/* Presentación */}
        <div className="lg:col-span-6">
          <Reveal>
            <span className="ir-eyebrow">Bienes raíces · Medellín y Oriente Antioqueño</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="ir-display mt-7 text-[2.5rem] sm:text-6xl lg:text-[4.2rem]">
              Encuentra el lugar ideal. <em>Construye tu próximo proyecto.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-8 max-w-xl text-[1.12rem] leading-[1.7]" style={{ color: "var(--ink-text)" }}>
              Te acompañamos en la compra, venta y arrendamiento de propiedades en Medellín,
              su área metropolitana y el Oriente Antioqueño.
            </p>
            <p className="mt-5 max-w-xl text-[1.02rem] leading-[1.75]" style={{ color: "var(--ink-muted)" }}>
              Con experiencia en el sector inmobiliario y atención personalizada, te acompañamos
              directamente en todo el proceso: desde el primer contacto hasta el cierre del negocio
              y la entrega de tu propiedad.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="mt-9 flex items-center gap-4 border-t pt-6 max-w-xl" style={{ borderColor: "rgba(138,106,47,0.3)" }}>
              <span className="ir-display text-[1.35rem] italic leading-snug" style={{ color: "var(--brass-deep)" }}>
                Tu tranquilidad y confianza son nuestra prioridad.
              </span>
            </p>
          </Reveal>
        </div>

        {/* Buscador conversacional */}
        <div className="lg:col-span-5 lg:col-start-8 lg:pt-16">
          <Reveal delay={0.15}>
            <form
              onSubmit={(e) => { e.preventDefault(); ask(); }}
              className="relative"
            >
              <label htmlFor="ir-ask" className="block text-[0.72rem] font-semibold uppercase tracking-[0.24em]" style={{ color: "var(--ink-muted)" }}>
                Cuéntanos qué buscas
              </label>
              <div className="mt-4 flex items-end gap-3 border-b pb-3" style={{ borderColor: "var(--ink-text)" }}>
                <input
                  id="ir-ask"
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Ej.: arriendo en Rionegro, 3 alcobas…"
                  className="ir-display w-full min-w-0 bg-transparent text-[1.5rem] sm:text-[1.8rem] italic placeholder:text-[#a59c8c] focus:outline-none"
                  style={{ color: "var(--ink-text)" }}
                />
                <button
                  type="submit"
                  data-cursor="hover"
                  aria-label="Preguntar al asistente"
                  className="mb-1 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
                  style={{ background: "var(--ink-text)", color: "var(--ivory)" }}
                >
                  <ArrowLong size={19} />
                </button>
              </div>
            </form>
            <p className="mt-4 text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              Nuestro asistente te responde al instante con las propiedades que encajan.
            </p>
            <ul className="mt-8 space-y-3">
              {EXAMPLES.map((ex) => (
                <li key={ex}>
                  <button
                    type="button"
                    onClick={() => ask(ex)}
                    data-cursor="hover"
                    className="group inline-flex items-baseline gap-3 text-left text-[0.98rem]"
                    style={{ color: "var(--ink-text)" }}
                  >
                    <span className="text-xs" style={{ color: "var(--brass-deep)" }}>→</span>
                    <span className="ir-link">{ex}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

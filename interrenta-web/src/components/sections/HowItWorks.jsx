/**
 * HowItWorks.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * "El proceso": tres pasos sobre verde montaña, con numerales grandes en
 * Fraunces y una línea fina que se traza al entrar en pantalla.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { motion } from "framer-motion";
import Reveal from "../home/Reveal";

const STEPS = [
  {
    title: "Cuéntanos qué buscas",
    desc: "Zona, presupuesto, alcobas, mascotas, fecha de mudanza. Con eso filtramos y te enviamos solo lo que encaja.",
  },
  {
    title: "Visita sin compromiso",
    desc: "Coordinamos la visita en el horario que te sirva y te contamos lo que no se ve en las fotos.",
  },
  {
    title: "Firma con tranquilidad",
    desc: "Revisamos el contrato contigo, aclaramos cada punto y te acompañamos hasta la entrega de llaves.",
  },
];

export default function HowItWorks() {
  return (
    <section className="relative overflow-hidden px-5 sm:px-8 py-24 sm:py-32" style={{ background: "var(--pine)" }}>
      <div className="mx-auto max-w-7xl">
        <div className="max-w-3xl">
          <Reveal><span className="ir-eyebrow">N.º 06 — El proceso</span></Reveal>
          <Reveal delay={0.05}>
            <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl" style={{ color: "var(--text)" }}>
              Tres pasos, <em>una sola persona</em>
            </h2>
          </Reveal>
        </div>

        <div className="relative mt-16 sm:mt-24">
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 top-0 h-px origin-left"
            style={{ background: "rgba(227,200,142,0.35)" }}
          />
          <ol className="grid gap-12 pt-10 md:grid-cols-3 md:gap-10 md:pt-14">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.title} delay={0.15 + i * 0.12}>
                <span
                  className="ir-num block text-[5.5rem] italic leading-none sm:text-[7rem]"
                  style={{ color: "transparent", WebkitTextStroke: "1px rgba(227,200,142,0.55)" }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="ir-display mt-6 text-[1.8rem]" style={{ color: "var(--text)" }}>{s.title}</h3>
                <p className="mt-4 max-w-sm text-[0.98rem] leading-[1.8]" style={{ color: "rgba(236,230,218,0.68)" }}>
                  {s.desc}
                </p>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

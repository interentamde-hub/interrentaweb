/**
 * Advisor.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * "Tu asesor": retrato de Iván Darío Toro con una cita en cursiva y la
 * forma de trabajar. Pone una cara real a la marca (confianza), algo que
 * ninguna plantilla tiene.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { Link } from "react-router-dom";
import Reveal from "./Reveal";
import retrato from "../../assets/retrato-asesor.webp";
import { WhatsAppIcon } from "../ui/BrandIcons";
import { whatsappUrl } from "../../lib/contact";

const PRINCIPLES = [
  { k: "Transparencia", v: "Lo bueno y lo que no se ve en las fotos." },
  { k: "Acompañamiento", v: "De la primera visita a la entrega de llaves." },
  { k: "Conocimiento local", v: "Zonas, precios y conjuntos del Oriente." },
];

export default function Advisor() {
  return (
    <section id="nosotros" className="px-5 sm:px-8 py-24 sm:py-32" style={{ background: "var(--ink)" }}>
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-12 lg:gap-10">
        {/* Retrato */}
        <Reveal className="lg:col-span-5">
          <figure className="relative isolate mx-auto max-w-md lg:max-w-none">
            <div className="relative overflow-hidden rounded-[3px]" style={{ aspectRatio: "4 / 5" }}>
              <img
                src={retrato}
                alt="Iván Darío Toro García, asesor inmobiliario de InterRenta"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: "50% 20%" }}
              />
              <div aria-hidden="true" className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(14,13,11,0.6), transparent 45%)" }} />
            </div>
            {/* Marco desplazado, detalle editorial */}
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-4 left-4 top-4 -z-10 rounded-[3px] border" style={{ borderColor: "var(--line)" }} />
            <figcaption className="absolute bottom-6 left-6 right-6">
              <p className="ir-display text-[1.6rem] leading-tight text-white">Iván Darío Toro García</p>
              <p className="mt-1 text-[0.72rem] font-semibold uppercase tracking-[0.24em]" style={{ color: "var(--brass-light)" }}>
                Asesor inmobiliario · InterRenta
              </p>
            </figcaption>
          </figure>
        </Reveal>

        {/* Cita + principios */}
        <div className="lg:col-span-6 lg:col-start-7">
          <Reveal><span className="ir-eyebrow">N.º 05 — Tu asesor</span></Reveal>
          <Reveal delay={0.05}>
            <blockquote className="mt-8">
              <p className="ir-display text-[2.1rem] leading-[1.15] italic sm:text-[2.9rem]" style={{ color: "var(--text)" }}>
                <span aria-hidden="true" className="mr-1" style={{ color: "var(--brass)" }}>“</span>
                Prefiero mostrarte menos inmuebles, pero los correctos, y contarte todo lo que hay que saber antes de decidir.
                <span aria-hidden="true" style={{ color: "var(--brass)" }}>”</span>
              </p>
            </blockquote>
          </Reveal>

          <Reveal delay={0.1}>
            <dl className="mt-12 grid gap-6 border-t pt-10 sm:grid-cols-3" style={{ borderColor: "var(--line)" }}>
              {PRINCIPLES.map((p) => (
                <div key={p.k}>
                  <dt className="ir-display text-[1.2rem]" style={{ color: "var(--brass-light)" }}>{p.k}</dt>
                  <dd className="mt-2 text-[0.9rem] leading-relaxed" style={{ color: "var(--muted)" }}>{p.v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-12 flex flex-wrap items-center gap-6">
              <a
                href={whatsappUrl("Hola Iván, quiero hablar sobre un inmueble.")}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="hover"
                className="inline-flex h-12 items-center gap-2.5 rounded-full px-7 text-[0.95rem] font-semibold transition-colors duration-300 hover:bg-[var(--brass-light)]"
                style={{ background: "var(--brass)", color: "var(--ink)" }}
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                Escríbeme por WhatsApp
              </a>
              <Link to="/nosotros" data-cursor="hover" className="ir-link text-[0.95rem]" style={{ color: "var(--text)" }}>
                Conoce más de InterRenta
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

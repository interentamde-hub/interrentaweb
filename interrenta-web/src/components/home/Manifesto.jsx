/**
 * Manifesto.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Declaración de la marca en grande (papel marfil) + tres cifras reales:
 * inmuebles publicados (conteo de la base), municipios con página propia
 * y un solo asesor de principio a fin.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import Reveal from "./Reveal";
import { MUNICIPIOS } from "../../data/municipios";

function Count({ to }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView || !to) return;
    let raf;
    let t0;
    const step = (ts) => {
      t0 ??= ts;
      const p = Math.min((ts - t0) / 1400, 1);
      setVal(Math.round((1 - (1 - p) ** 3) * to));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return <span ref={ref}>{String(val).padStart(2, "0")}</span>;
}

export default function Manifesto({ propertyCount = 0 }) {
  const stats = [
    { to: propertyCount, label: "Inmuebles publicados hoy" },
    { to: Object.keys(MUNICIPIOS).length, label: "Municipios con página propia" },
    { to: 1, label: "Asesor, de la visita a la firma" },
  ];

  return (
    <section className="ir-on-ivory px-5 sm:px-8 pb-24 pt-4 sm:pb-32">
      <div className="mx-auto max-w-7xl">
        <div className="border-t pt-16 sm:pt-24" style={{ borderColor: "var(--ink-line)" }}>
          <Reveal>
            <p className="ir-display max-w-5xl text-[2.1rem] leading-[1.12] sm:text-5xl lg:text-[3.6rem]">
              No se trata de mostrar metros cuadrados, sino de ayudarte a <em>elegir dónde vivir</em>:
              con información clara, visitas bien hechas y alguien que responde.
            </p>
          </Reveal>

          <div className="mt-16 grid gap-10 sm:mt-24 sm:grid-cols-3 sm:gap-0">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08}>
                <div className={`sm:px-8 ${i === 0 ? "sm:pl-0" : "sm:border-l"}`} style={{ borderColor: "var(--ink-line)" }}>
                  <div className="ir-num text-[4.2rem] leading-none sm:text-[5.2rem]" style={{ color: "var(--brass-deep)" }}>
                    <Count to={s.to} />
                  </div>
                  <p className="mt-4 text-[0.78rem] font-semibold uppercase tracking-[0.22em]" style={{ color: "var(--ink-muted)" }}>
                    {s.label}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

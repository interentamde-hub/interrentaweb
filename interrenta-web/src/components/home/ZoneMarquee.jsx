/**
 * ZoneMarquee.jsx — InterRenta
 * Cinta que corre sin fin con los municipios del Oriente en Fraunces grande,
 * alternando letra llena y letra calada (solo contorno). Los que tienen
 * página propia son enlaces. Se detiene al pasar el mouse y con
 * "reducir movimiento".
 */

import { Link } from "react-router-dom";

const ZONES = [
  { name: "Medellín" },
  { name: "Rionegro", to: "/rionegro" },
  { name: "Llanogrande" },
  { name: "El Retiro", to: "/el-retiro" },
  { name: "La Ceja" },
  { name: "Envigado", to: "/envigado" },
  { name: "Guarne" },
  { name: "San Vicente de Ferrer", to: "/san-vicente" },
  { name: "Marinilla" },
  { name: "El Carmen de Viboral" },
];

function Row({ hidden }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {ZONES.map((z, i) => {
        const cls = `ir-display whitespace-nowrap px-6 text-[3.4rem] leading-none sm:px-10 sm:text-[6.5rem] ${i % 2 ? "ir-outline italic" : ""}`;
        const style = i % 2 ? undefined : { color: "var(--text)" };
        return (
          <li key={z.name} className="flex items-center">
            {z.to && !hidden ? (
              <Link to={z.to} data-cursor="hover" className={`${cls} transition-colors duration-300 hover:!text-[var(--brass-light)]`} style={style}>
                {z.name}
              </Link>
            ) : (
              <span className={cls} style={style}>{z.name}</span>
            )}
            <span className="text-[1.4rem] sm:text-[2rem]" style={{ color: "var(--brass)" }}>✦</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function ZoneMarquee() {
  return (
    <section aria-label="Municipios donde trabajamos" className="ir-marquee-wrap overflow-hidden border-y py-10 sm:py-14" style={{ borderColor: "var(--line)", background: "var(--carbon)" }}>
      <div className="ir-marquee flex w-max">
        <Row />
        <Row hidden />
      </div>
    </section>
  );
}

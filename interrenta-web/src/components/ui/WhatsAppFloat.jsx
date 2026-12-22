/**
 * WhatsAppFloat.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Contacto flotante con cara: el retrato del asesor y una invitación a
 * escribirle, en lugar del círculo verde genérico.
 *   • Escritorio: píldora "Escríbele a Iván" que se expande al pasar.
 *   • Móvil: retrato redondo con la insignia de WhatsApp.
 *   • En la ficha de una propiedad, en móvil, cede el sitio a la barra
 *     fija de "Agendar visita" (PropertyDetail).
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { WhatsAppIcon } from "./BrandIcons";
import { whatsappUrl } from "../../lib/contact";
import retrato from "../../assets/retrato-asesor.webp";

const MESSAGE = "Hola Iván, me gustaría obtener más información sobre propiedades en InterRenta.";

export default function WhatsAppFloat() {
  const [visible, setVisible] = useState(false);
  const [hint, setHint] = useState(false);
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const onProperty = pathname.startsWith("/propiedades/");

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 2000);
    return () => clearTimeout(t);
  }, []);

  // Una vez por visita: la invitación se despliega sola unos segundos
  useEffect(() => {
    if (!visible) return;
    const a = setTimeout(() => setHint(true), 2500);
    const b = setTimeout(() => setHint(false), 9000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          href={whatsappUrl(MESSAGE)}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor="hover"
          aria-label="Escríbele a Iván por WhatsApp"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: "spring", stiffness: 240, damping: 24 }}
          onMouseEnter={() => setHint(true)}
          onMouseLeave={() => setHint(false)}
          className={`group fixed bottom-5 right-4 z-50 flex items-center rounded-full p-1.5 sm:bottom-6 sm:right-6 ${onProperty ? "max-lg:hidden" : ""}`}
          style={{
            background: "rgba(19,18,16,0.86)",
            border: "1px solid rgba(201,164,92,0.38)",
            backdropFilter: "blur(16px)",
            boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
          }}
        >
          {/* Texto que se despliega */}
          <AnimatePresence initial={false}>
            {hint && (
              <motion.span
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden whitespace-nowrap"
              >
                <span className="block pl-4 pr-3 text-left leading-tight">
                  <span className="block text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--muted)" }}>
                    Asesor · responde hoy
                  </span>
                  <span className="ir-display block text-[1.08rem] italic" style={{ color: "var(--text)" }}>
                    Escríbele a Iván
                  </span>
                </span>
              </motion.span>
            )}
          </AnimatePresence>

          {/* Retrato + insignia */}
          <span className="relative block h-12 w-12 flex-shrink-0 sm:h-[52px] sm:w-[52px]">
            {!reduce && (
              <span className="absolute -inset-1 rounded-full border opacity-60 motion-safe:animate-[irHalo_2.8s_ease-out_infinite]" style={{ borderColor: "var(--brass)" }} />
            )}
            <img
              src={retrato}
              alt=""
              className="h-full w-full rounded-full object-cover"
              style={{ objectPosition: "50% 18%", border: "1.5px solid var(--brass)" }}
            />
            <span
              className="absolute -bottom-0.5 -right-0.5 flex h-[22px] w-[22px] items-center justify-center rounded-full text-white"
              style={{ background: "#25D366", border: "2px solid #131210" }}
            >
              <WhatsAppIcon className="h-3 w-3" />
            </span>
          </span>
        </motion.a>
      )}
    </AnimatePresence>
  );
}

/**
 * AssistantWidget.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Burbuja flotante (estilo WhatsApp) que abre el asistente conversacional.
 *   • Bottom-left para no chocar con el botón de WhatsApp (bottom-right).
 *   • Escucha el evento global ASSISTANT_EVENT para abrirse y recibir consultas
 *     desde la barra "Describe lo que buscas" o el CTA de "Nosotros".
 *   • En desktop abre un panel anclado; en móvil ocupa el ancho disponible.
 *   • Se oculta en rutas admin/panel.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import AssistantChat from "./AssistantChat";
import { ASSISTANT_EVENT } from "./assistantBus";
import { Spark, Close } from "../ui/Icons";

const HIDDEN_PREFIXES = ["/admin", "/panel"];

export default function AssistantWidget() {
  const { pathname } = useLocation();
  const hidden = HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [externalQuery, setExternalQuery] = useState(null);
  const [showTip, setShowTip] = useState(false);

  // Aparece la burbuja tras un breve retardo (después del preloader)
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 1600);
    return () => clearTimeout(t);
  }, []);

  // Tooltip automático una vez
  useEffect(() => {
    if (!mounted) return;
    const a = setTimeout(() => setShowTip(true), 1200);
    const b = setTimeout(() => setShowTip(false), 6500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [mounted]);

  // Escucha el evento global para abrir + recibir consulta
  useEffect(() => {
    const onOpen = (e) => {
      setOpen(true);
      setShowTip(false);
      const text = e?.detail?.text;
      if (text) setExternalQuery({ text, nonce: Date.now() });
    };
    window.addEventListener(ASSISTANT_EVENT, onOpen);
    return () => window.removeEventListener(ASSISTANT_EVENT, onOpen);
  }, []);

  if (hidden) return null;

  return (
    <>
      {/* Panel del chat */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="assistant-panel"
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="fixed z-[60] bottom-24 left-3 right-3 sm:left-6 sm:right-auto sm:w-[390px]"
            style={{ height: "min(72vh, 620px)", transformOrigin: "bottom left" }}
          >
            <div className="h-full">
              <AssistantChat externalQuery={externalQuery} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Burbuja + tooltip */}
      <AnimatePresence>
        {mounted && (
          <div className={`fixed bottom-5 left-4 z-[60] flex items-end gap-3 sm:bottom-6 sm:left-6 ${pathname.startsWith("/propiedades/") && !open ? "max-lg:hidden" : ""}`}>
            <motion.button
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => { setOpen((o) => !o); setShowTip(false); }}
              data-cursor="hover"
              aria-label={open ? "Cerrar asistente" : "Abrir asistente"}
              className="relative flex h-[60px] w-[60px] items-center justify-center rounded-full sm:h-16 sm:w-16"
              style={{
                background: open ? "var(--brass)" : "rgba(19,18,16,0.86)",
                color: open ? "var(--ink)" : "var(--text)",
                border: "1px solid rgba(201,164,92,0.38)",
                backdropFilter: "blur(16px)",
                boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
              }}
            >
              <AnimatePresence mode="wait">
                {open ? (
                  <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} className="relative z-10">
                    <Close size={22} />
                  </motion.span>
                ) : (
                  <motion.span key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} className="relative z-10">
                    <Spark size={26} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {/* Tooltip */}
            <AnimatePresence>
              {showTip && !open && (
                <motion.div
                  initial={{ opacity: 0, x: -12, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -12, scale: 0.9 }}
                  className="mb-2 hidden rounded-full px-4 py-2 text-sm font-medium shadow-lg sm:block"
                  style={{
                    backgroundColor: "#1f1c18",
                    color: "#ece6da",
                    border: "1px solid rgba(201,164,92,0.25)",
                    fontFamily: "var(--font-sans)",
                  }}
                >
                  ¿Buscas algo? Pregúntame
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

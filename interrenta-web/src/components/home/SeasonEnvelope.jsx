/**
 * SeasonEnvelope.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * La felicitación de temporada como una carta de verdad: un sobre de papel
 * con sello de lacre que se abre al bajar.
 *   1. El sello se parte y la solapa se abre.
 *   2. La tarjeta sale del sobre (de lado, como se guardó).
 *   3. El sobre cae y la tarjeta gira al frente y crece para leerse.
 * Todo lo mueve la posición del scroll (sticky), sin temporizadores: al
 * subir, la carta vuelve a guardarse. Con "reducir movimiento" se muestra
 * la tarjeta directamente.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useCallback, useEffect, useRef } from "react";
import { useScroll, useMotionValueEvent, useReducedMotion } from "framer-motion";
import { SEASON } from "../../lib/season";

const EW = 600;   // sobre
const EH = 390;
const CW = 380;   // tarjeta
const CH = 560;
const FLAP_H = EH * 0.58;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, p) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** Grano de papel (ruido SVG propio). */
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".85 .5" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".55"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>',
)}")`;

const paper = (base) => ({
  backgroundColor: base,
  backgroundImage: GRAIN,
  backgroundBlendMode: "multiply",
});

/** El contenido de la tarjeta (se usa también sin animación). */
function Card() {
  return (
    <div
      className="ir-on-ivory relative flex h-full w-full flex-col items-center justify-between px-10 py-12 text-center"
      style={{ ...paper("#f7f2e6"), boxShadow: "inset 0 1px 0 #fffdf6" }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-3.5 border" style={{ borderColor: "rgba(138,106,47,0.38)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-[1.15rem] border" style={{ borderColor: "rgba(138,106,47,0.18)" }} />

      <div>
        <div className="flex items-center justify-center gap-4" style={{ color: "var(--brass-deep)" }}>
          <span className="h-px w-9" style={{ background: "currentColor", opacity: 0.5 }} />
          <span className="text-[1.6rem] leading-none" role="img" aria-label="Árbol de Navidad y casa">🎄🏠</span>
          <span className="h-px w-9" style={{ background: "currentColor", opacity: 0.5 }} />
        </div>
        <p className="mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.3em]" style={{ color: "var(--brass-deep)" }}>
          {SEASON.phase === "navidad" ? `Navidad ${SEASON.year - 1}` : `Año nuevo ${SEASON.year}`}
        </p>
      </div>

      <div>
        <h2 className="ir-display text-[3.1rem] italic leading-[1]" style={{ color: "var(--ink-text)" }}>{SEASON.footerTitle}</h2>
        <span aria-hidden="true" className="mx-auto mt-6 block h-px w-10" style={{ background: "var(--brass)" }} />
        <p className="mx-auto mt-6 max-w-[17rem] text-[0.98rem] leading-[1.75]" style={{ color: "var(--ink-muted)" }}>
          {SEASON.footerText}
        </p>
      </div>

      <div>
        <p className="ir-display text-[1.3rem] italic" style={{ color: "var(--brass-deep)" }}>Iván Darío Toro</p>
        <p className="mt-1 text-[0.66rem] uppercase tracking-[0.24em]" style={{ color: "var(--ink-muted)" }}>y el equipo InterRenta</p>
      </div>
    </div>
  );
}

/** Media mitad del sello de lacre. */
function SealHalf({ side, sealRef }) {
  return (
    <span
      ref={sealRef}
      className="absolute inset-0 flex items-center justify-center rounded-full"
      style={{
        clipPath: side === "l" ? "polygon(0 0, 52% 0, 46% 30%, 54% 55%, 47% 100%, 0 100%)" : "polygon(52% 0, 100% 0, 100% 100%, 47% 100%, 54% 55%, 46% 30%)",
        background: "radial-gradient(circle at 35% 30%, #c79a52, #8a6a2f 55%, #5e4519 100%)",
        boxShadow: "inset 0 2px 3px rgba(255,236,190,0.45), inset 0 -3px 5px rgba(40,25,5,0.5)",
      }}
    >
      <span className="absolute inset-[7px] rounded-full border" style={{ borderColor: "rgba(255,230,180,0.35)" }} />
      <span className="ir-display text-[1.45rem] italic leading-none" style={{ color: "#f4dfae", textShadow: "0 1px 1px rgba(40,25,5,0.6)" }}>IR</span>
    </span>
  );
}

function StaticLetter() {
  return (
    <section className="px-5 pb-24 sm:px-8 sm:pb-32" style={{ background: "var(--ink)" }}>
      <div className="mx-auto shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)]" style={{ width: CW, maxWidth: "100%", height: CH }}>
        <Card />
      </div>
    </section>
  );
}

export default function SeasonEnvelope() {
  const reduce = useReducedMotion();
  const section = useRef(null);
  const stage = useRef(null);
  const L = {
    back: useRef(null), flapLayer: useRef(null), flap: useRef(null), front: useRef(null),
    shadow: useRef(null), card: useRef(null), sealL: useRef(null), sealR: useRef(null),
    cue: useRef(null), head: useRef(null),
  };
  const size = useRef({ w: 1200, h: 800 });
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });

  const render = useCallback((v) => {
    const { w, h } = size.current;
    const open = ease(0.06, 0.26, v);
    const extract = ease(0.28, 0.5, v);
    const settle = ease(0.5, 0.76, v);

    const s = Math.min(1, (w * 0.9) / EW, (h * 0.45) / EH);
    const finalScale = Math.min(1.12, (w - 32) / CW, (h - 120) / CH);
    const envRot = mix(-4, -1.5, open);
    const envY = 160 * s * extract + h * 0.85 * settle;
    const envT = `translate(-50%, -50%) translateY(${envY}px) rotate(${envRot}deg) scale(${s})`;
    const envO = 1 - ease(0.5, 0.7, v);
    for (const k of ["back", "flapLayer", "front"]) {
      const el = L[k].current;
      if (!el) continue;
      el.style.transform = envT;
      el.style.opacity = envO;
    }
    if (L.shadow.current) {
      L.shadow.current.style.transform = `translate(-50%, -50%) translateY(${envY + 24 * s}px) rotate(${envRot}deg) scale(${s})`;
      L.shadow.current.style.opacity = envO * (1 - 0.4 * extract);
    }
    if (L.flap.current) L.flap.current.style.transform = `rotateX(${-178 * open}deg)`;
    if (L.flapLayer.current) L.flapLayer.current.style.zIndex = open < 0.5 ? "6" : "1";

    // Sello: se parte en dos al empezar a abrir.
    const crack = ease(0.02, 0.16, v);
    if (L.sealL.current) {
      L.sealL.current.style.transform = `translate(${-14 * crack}px, ${10 * crack}px) rotate(${-18 * crack}deg)`;
      L.sealR.current.style.transform = `translate(${14 * crack}px, ${12 * crack}px) rotate(${16 * crack}deg)`;
      L.sealL.current.parentElement.style.opacity = String(1 - ease(0.1, 0.2, v));
    }

    // Tarjeta: sale de lado y luego gira al frente.
    const angle = mix(90 + envRot, 0, settle);
    const cardY = mix(-240 * s * extract, 0, settle);
    const cardScale = mix(s, finalScale, settle);
    if (L.card.current) {
      L.card.current.style.transform = `translate(-50%, -50%) translateY(${cardY}px) rotate(${angle}deg) scale(${cardScale})`;
      L.card.current.style.zIndex = extract > 0.97 ? "7" : "2";
      L.card.current.style.boxShadow = `0 ${2 + 28 * settle}px ${6 + 60 * settle}px -${10 * settle}px rgba(0,0,0,${0.35 + 0.3 * settle})`;
    }
    if (L.cue.current) {
      L.cue.current.style.opacity = String(1 - ease(0.05, 0.2, v));
      L.cue.current.style.pointerEvents = v > 0.2 ? "none" : "auto";
    }
    if (L.head.current) L.head.current.style.opacity = String(1 - ease(0.2, 0.3, v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useMotionValueEvent(scrollYProgress, "change", render);

  useEffect(() => {
    if (reduce) return;
    const measure = () => {
      const el = stage.current;
      if (el) size.current = { w: el.clientWidth, h: el.clientHeight };
      render(scrollYProgress.get());
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [reduce, render, scrollYProgress]);

  if (!SEASON) return null;
  if (reduce) return <StaticLetter />;

  const readCard = () => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * 0.8, behavior: "smooth" });
  };

  const layer = "absolute left-1/2 top-[54%] pointer-events-none";

  return (
    <section ref={section} aria-label="Carta de temporada" className="relative" style={{ height: "290svh", background: "var(--ink)" }}>
      <div
        ref={stage}
        className="sticky top-0 h-[100svh] min-h-[520px] overflow-hidden"
        style={{ background: "radial-gradient(ellipse at 50% 42%, #2b261e 0%, var(--ink) 68%)", perspective: "1600px" }}
      >
        {/* Rótulo */}
        <div ref={L.head} className="absolute inset-x-0 top-[calc(var(--ir-top,0px)+5.5rem)] z-10 text-center">
          <span className="ir-eyebrow justify-center" style={{ color: "var(--brass-light)" }}>Una carta para ti</span>
        </div>

        {/* Sombra sobre la mesa */}
        <div ref={L.shadow} aria-hidden="true" className={layer} style={{ width: EW * 0.95, height: EH * 0.85, borderRadius: "40%", background: "rgba(0,0,0,0.55)", filter: "blur(30px)", zIndex: 0 }} />

        {/* Sobre: fondo e interior */}
        <div ref={L.back} aria-hidden="true" className={layer} style={{ width: EW, height: EH, zIndex: 1 }}>
          <div className="absolute inset-0 rounded-[3px]" style={{ ...paper("#e6dcc6"), boxShadow: "inset 0 1px 1px #fff8e6, inset 0 -1px 2px rgba(120,95,55,0.3)" }} />
          <div className="absolute inset-[6px] rounded-[2px]" style={{ background: "linear-gradient(120deg, #1d3a30, #24493c 60%, #183128)", boxShadow: "inset 0 6px 10px rgba(0,0,0,0.35)" }}>
            {/* forro estampado */}
            <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "repeating-linear-gradient(45deg, var(--brass) 0 1px, transparent 1px 14px), repeating-linear-gradient(-45deg, var(--brass) 0 1px, transparent 1px 14px)" }} />
          </div>
        </div>

        {/* Tarjeta */}
        <article ref={L.card} className={layer} style={{ width: CW, height: CH, zIndex: 2, borderRadius: 2 }}>
          <Card />
        </article>

        {/* Sobre: bolsillo delantero */}
        <div ref={L.front} aria-hidden="true" className={layer} style={{ width: EW, height: EH, zIndex: 4, filter: "drop-shadow(0 1px 1px rgba(60,45,20,0.25))" }}>
          <div className="absolute inset-0" style={{ ...paper("#e9e0cc"), clipPath: "polygon(0 0, 53% 57%, 0 100%)" }} />
          <div className="absolute inset-0" style={{ ...paper("#efe7d5"), clipPath: "polygon(100% 0, 47% 57%, 100% 100%)" }} />
          <div className="absolute inset-0" style={{ background: "rgba(90,70,35,0.18)", clipPath: "polygon(0 100%, 0 98%, 50% 46%, 100% 98%, 100% 100%)" }} />
          <div className="absolute inset-0" style={{ ...paper("#f2ead9"), clipPath: "polygon(0 100%, 50% 49%, 100% 100%)", boxShadow: "inset 0 -2px 2px rgba(150,120,70,0.35)" }} />
          <p className="absolute inset-x-0 bottom-9 text-center">
            <span className="ir-display text-[1.25rem] italic" style={{ color: "#8a6a2f" }}>Para ti,</span>
            <span className="mt-1 block text-[0.62rem] uppercase tracking-[0.28em]" style={{ color: "#9d8a68" }}>de parte de InterRenta</span>
          </p>
        </div>

        {/* Sobre: solapa con sello */}
        <div ref={L.flapLayer} aria-hidden="true" className={layer} style={{ width: EW, height: EH, zIndex: 6, perspective: "1300px", filter: "drop-shadow(0 4px 4px rgba(60,45,20,0.25))" }}>
          <div ref={L.flap} className="absolute left-0 top-0 w-full" style={{ height: FLAP_H, transformOrigin: "50% 0", transformStyle: "preserve-3d" }}>
            <div className="absolute inset-0" style={{ ...paper("#f4ecdc"), clipPath: "polygon(0 0, 100% 0, 53% 95%, 50% 98%, 47% 95%)", backfaceVisibility: "hidden", borderTop: "1px solid #fffaf0" }} />
            <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #183128, #24493c 70%)", clipPath: "polygon(0 0, 100% 0, 53% 95%, 50% 98%, 47% 95%)", transform: "rotateY(180deg)", backfaceVisibility: "hidden" }} />
          </div>
          <span className="absolute h-[68px] w-[68px]" style={{ left: EW / 2 - 34, top: FLAP_H - 46 }}>
            <SealHalf side="l" sealRef={L.sealL} />
            <SealHalf side="r" sealRef={L.sealR} />
          </span>
        </div>

        {/* Indicaciones */}
        <div ref={L.cue} className="absolute inset-x-0 bottom-24 z-10 flex flex-col items-center justify-center gap-3 px-5 text-[0.9rem] text-white/70 sm:bottom-8 sm:flex-row sm:gap-6">
          <span className="flex items-center gap-3">
            Desliza para abrir
            <span aria-hidden="true" className="relative block h-px w-10 overflow-hidden bg-white/20">
              <span className="absolute inset-0 block animate-[irCue_2.6s_ease-in-out_infinite]" style={{ background: "var(--brass)" }} />
            </span>
          </span>
          <button type="button" onClick={readCard} data-cursor="hover" className="border-b border-white/30 pb-0.5 text-white/85 transition-colors hover:border-[var(--brass)] hover:text-[var(--brass-light)]">
            Leer la carta
          </button>
        </div>
      </div>
    </section>
  );
}

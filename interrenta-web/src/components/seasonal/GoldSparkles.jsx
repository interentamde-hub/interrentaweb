/**
 * GoldSparkles.jsx — InterRenta (temporada de fin de año)
 * ──────────────────────────────────────────────────────────────────────────────
 * Luces doradas desenfocadas (bokeh) que flotan despacio sobre el hero, como
 * un alumbrado visto a lo lejos. Canvas 2D liviano:
 *   • pocas partículas (24 en móvil, 42 en escritorio), sprite pre-renderizado;
 *   • se pausa si el hero no está en pantalla o la pestaña está oculta;
 *   • no se monta con "reducir movimiento" ni en equipos muy modestos.
 * pointer-events: none — nunca bloquea toques ni clics.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useRef } from "react";

const COLORS = ["255,214,120", "245,209,112", "255,236,190", "236,179,55"];

function shouldRender() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  return !(cores <= 2 || mem <= 1);
}

/** Círculo con brillo suave, dibujado una vez por color y reutilizado. */
function makeSprite(rgb) {
  const s = 64;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.25, `rgba(${rgb},0.75)`);
  grad.addColorStop(0.6, `rgba(${rgb},0.18)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  return c;
}

export default function GoldSparkles({ zIndex = 3, density = 1 }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !shouldRender()) return;
    const ctx = canvas.getContext("2d");
    const sprites = COLORS.map(makeSprite);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    let parts = [];
    let raf = 0;
    let visible = true;
    let last = performance.now();

    const spawn = (anywhere) => {
      const size = 3 + Math.random() ** 2.2 * 26; // muchas pequeñas, pocas grandes
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + size,
        size,
        vy: -(6 + Math.random() * 14) * (size < 10 ? 1.4 : 0.8), // suben despacio
        sway: 8 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        tw: 0.6 + Math.random() * 1.6, // velocidad del titileo
        alpha: 0.4 + Math.random() * 0.5,
        sprite: sprites[(Math.random() * sprites.length) | 0],
      };
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w < 768 ? 24 : 42) * density);
      parts = Array.from({ length: n }, () => spawn(true));
    };

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (const p of parts) {
        p.y += p.vy * dt;
        p.phase += dt * p.tw;
        if (p.y < -p.size * 2) Object.assign(p, spawn(false));
        const x = p.x + Math.sin(p.phase * 0.6) * p.sway;
        const flicker = 0.55 + 0.45 * Math.sin(p.phase * 2.2);
        ctx.globalAlpha = p.alpha * flicker;
        const d = p.size * 2;
        ctx.drawImage(p.sprite, x - p.size, p.y - p.size, d, d);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const start = () => {
      if (raf || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [density]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex, pointerEvents: "none" }}
    />
  );
}

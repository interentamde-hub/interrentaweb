/**
 * Nosotros.jsx — InterRenta
 * ──────────────────────────────────────────────────────────────────────────────
 * Página del asesor (y del QR; /perfil redirige aquí). Entra por "la casa"
 * (el techo, la chimenea y la llama del logo): se toca la puerta, se abre y
 * la cámara entra. Adentro, en el estilo editorial del sitio:
 *   • Portada: retrato en arco, nombre y WhatsApp.
 *   • "Encuéntrame": índice de canales (WhatsApp, redes, aliado, correo).
 *   • Inventario en vivo: cuántos inmuebles hay hoy y los tres más nuevos.
 *   • Cierre con la promesa de la casa.
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import Seo from "../components/common/Seo";
import Navbar from "../components/layout/Navbar";
import SiteFooter from "../components/home/SiteFooter";
import PropertyCard from "../components/property/PropertyCard";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "../components/ui/BrandIcons";
import { ArrowOut, ArrowLong, Mail } from "../components/ui/Icons";
import { getLenis } from "../lib/lenis";
import {
  ALLIES,
  EMAIL,
  FACEBOOK_URL,
  INSTAGRAM_URL,
  PHONE_DISPLAY,
  whatsappUrl,
} from "../lib/contact";
import { getLatestAvailable } from "../services/property.service";
import retrato from "../assets/retrato-asesor.webp";
import "./nosotros.css";

const AGENT_NAME = "Iván Toro";
const AGENT_FULL = "Iván Darío Toro";
// La casa vuelve a salir si pasó media hora: en Android una pestaña conserva la
// sesión por días, y "una vez por sesión" la dejaba sin verse casi nunca.
const INTRO_SEEN_KEY = "ir_casa_vista_at";
const INTRO_REPEAT_MS = 30 * 60 * 1000;
const AUTO_OPEN_MS = 3500;
const INSTAGRAM_HANDLE = `@${INSTAGRAM_URL.split("/").filter(Boolean).pop()}`;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ─── Entrada: la casa ────────────────────────────────────────────────────────
function introDue() {
  const last = Number(localStorage.getItem(INTRO_SEEN_KEY) || 0);
  return Date.now() - last > INTRO_REPEAT_MS;
}

/**
 * calm = prefers-reduced-motion: la casa sale ya dibujada y al entrar solo se
 * desvanece, sin puerta girando ni zoom.
 */
function HouseIntro({ calm, onReveal, onDone }) {
  const [phase, setPhase] = useState("");
  const [door, setDoor] = useState(null);
  const houseRef = useRef(null);
  const busy = useRef(false);
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const leave = useCallback(() => {
    onReveal();
    setPhase((p) => `${p} is-gone`);
    later(onDone, 650);
  }, [onReveal, onDone]);

  const enter = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    if (calm) {
      leave();
      return;
    }
    // La luz se expande desde la puerta real en pantalla, no desde el centro.
    const r = houseRef.current?.getBoundingClientRect();
    if (r) setDoor({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.7955 });
    setPhase("is-opening");
    later(() => setPhase("is-opening is-zooming"), 650);
    // El contenido aparece mientras la luz termina de cubrir: sin corte seco.
    later(leave, 1500);
  }, [calm, leave]);

  const skip = () => {
    if (busy.current) return;
    busy.current = true;
    leave();
  };

  // Quien llega por el QR viene a algo concreto: si no toca, la puerta se abre sola.
  useEffect(() => {
    later(enter, AUTO_OPEN_MS);
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, [enter]);

  return (
    <section
      className={`ir-intro ${calm ? "is-calm" : ""} ${phase}`}
      aria-label="Entrada"
      style={door ? { "--door-x": `${door.x}px`, "--door-y": `${door.y}px` } : undefined}
    >
      <button ref={houseRef} type="button" className="ir-house" onClick={enter} aria-label="Abrir la puerta y entrar">
        <svg viewBox="0 0 360 330" aria-hidden="true">
          <defs>
            <linearGradient id="ir-flame-grad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#9c7419" />
              <stop offset=".55" stopColor="#c9a45c" />
              <stop offset="1" stopColor="#e3c88e" />
            </linearGradient>
          </defs>
          <rect className="ir-window" x="100" y="190" width="44" height="44" rx="3" />
          <rect className="ir-window ir-window-2" x="216" y="190" width="44" height="44" rx="3" />
          {/* Techo a dos aguas y chimenea: los del logo */}
          <path className="ir-draw" pathLength="1" d="M40 164 L180 50 L320 164" />
          <path className="ir-draw ir-d2" pathLength="1" d="M238 97 V68 H262 V116" />
          <path className="ir-draw" pathLength="1" d="M78 150 V310 M282 150 V310 M22 310 H338" />
          <path className="ir-draw ir-d3" pathLength="1" d="M100 190 h44 v44 h-44 Z M122 190 v44 M100 212 h44" />
          <path className="ir-draw ir-d3" pathLength="1" d="M216 190 h44 v44 h-44 Z M238 190 v44 M216 212 h44" />
          <path className="ir-draw ir-d2" pathLength="1" d="M155 310 V215 H205 V310 M168 310 L152 330 M192 310 L208 330" />
          <path
            className="ir-flame"
            fill="url(#ir-flame-grad)"
            d="M250 22 C259 36 266 44 262 55 C259 64 241 64 238 55 C234 44 242 38 250 22 Z"
          />
          <path
            className="ir-flame ir-flame-inner"
            fill="#fff4d6"
            d="M250 38 C255 46 257 50 255 56 C253 61 247 61 245 56 C243 50 246 46 250 38 Z"
          />
        </svg>
        <span className="ir-door-box">
          <span className="ir-door-light" />
          <span className="ir-door-leaf" />
        </span>
      </button>

      <div className="ir-intro-text">
        <div className="ir-intro-brand">InterRenta</div>
        <div className="ir-intro-cta">
          <span aria-hidden="true">↑</span>Toca la puerta para entrar
        </div>
      </div>
      <button type="button" className="ir-skip" onClick={skip}>
        Entrar directo
      </button>
      <div className="ir-glow" aria-hidden="true" />
    </section>
  );
}

// ─── Página ──────────────────────────────────────────────────────────────────
function MonoMark({ children }) {
  return <span className="ir-display text-[1.15rem] italic leading-none">{children}</span>;
}

export default function Nosotros() {
  const [calm] = useState(prefersReducedMotion);
  const [introOn, setIntroOn] = useState(introDue);
  const [shown, setShown] = useState(!introOn);
  const [introKey, setIntroKey] = useState(0);
  const [listing, setListing] = useState({ items: [], count: 0 });

  useEffect(() => {
    getLatestAvailable(3).then(({ data, count, error }) => {
      if (!error) setListing({ items: data || [], count: count || 0 });
    });
  }, []);

  // Sin scroll mientras la casa está delante (Lenis en escritorio, nativo en móvil).
  useEffect(() => {
    if (!introOn) return;
    const lenis = getLenis();
    window.scrollTo(0, 0);
    lenis?.stop();
    document.body.style.overflow = "hidden";
    return () => {
      lenis?.start();
      document.body.style.overflow = "";
    };
  }, [introOn]);

  const reveal = useCallback(() => {
    localStorage.setItem(INTRO_SEEN_KEY, String(Date.now()));
    setShown(true);
  }, []);
  const finishIntro = useCallback(() => setIntroOn(false), []);

  const replay = () => {
    setShown(false);
    setIntroKey((k) => k + 1);
    setIntroOn(true);
  };

  const hasListing = listing.count > 0;
  const ally = ALLIES[0];

  const channels = [
    { label: "WhatsApp", name: "Escríbeme", meta: PHONE_DISPLAY, href: whatsappUrl(), Icon: () => <WhatsAppIcon className="h-[22px] w-[22px]" />, external: true },
    { label: "Instagram", name: INSTAGRAM_HANDLE, meta: "Publicaciones y novedades", href: INSTAGRAM_URL, Icon: () => <InstagramIcon className="h-[21px] w-[21px]" />, external: true },
    { label: "Facebook", name: "InterRenta", meta: "Síguenos", href: FACEBOOK_URL, Icon: () => <FacebookIcon className="h-[21px] w-[21px]" />, external: true },
    { label: "Aliado", name: ally.name, meta: "Portal inmobiliario", href: ally.url, Icon: () => <MonoMark>m²</MonoMark>, external: true },
    { label: "Correo", name: EMAIL, meta: "Para documentos y propuestas", href: `mailto:${EMAIL}`, Icon: () => <Mail size={21} />, small: true },
  ];

  return (
    <div style={{ background: "var(--ink)" }}>
      <Seo
        title={`${AGENT_NAME} · InterRenta — WhatsApp, redes y propiedades`}
        description={`Habla con ${AGENT_NAME} de InterRenta por WhatsApp, síguelo en Instagram y Facebook y mira las propiedades disponibles en arriendo y venta en Medellín y el Oriente Antioqueño.`}
        path="/nosotros"
      />

      {introOn && <HouseIntro key={introKey} calm={calm} onReveal={reveal} onDone={finishIntro} />}

      <Navbar />

      <main className={`ir-inside ${shown ? "is-shown" : "is-waiting"}`}>
        {/* ── Portada ─────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden px-5 pb-20 pt-32 sm:px-8 sm:pb-28 lg:pt-40">
          <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-10 h-[38rem] w-[38rem] rounded-full opacity-[0.12]" style={{ background: "radial-gradient(circle, var(--brass), transparent 65%)" }} />
          <div className="relative mx-auto grid max-w-7xl items-end gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="ir-rise mx-auto w-full max-w-[22rem] lg:col-span-5 lg:max-w-none" style={{ animationDelay: "0.1s" }}>
              <div className="relative">
                {/* Arco: la puerta de la casa */}
                <div aria-hidden="true" className="absolute -inset-3 rounded-t-full border sm:-inset-4" style={{ borderColor: "rgba(201,164,92,0.45)", borderBottom: "none" }} />
                <div className="relative aspect-[4/5] overflow-hidden rounded-t-full" style={{ background: "var(--carbon)" }}>
                  <img src={retrato} alt={`${AGENT_FULL}, asesor inmobiliario de InterRenta`} width={600} height={800} className="h-full w-full object-cover object-[50%_18%]" />
                  <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: "linear-gradient(to top, rgba(14,13,11,0.75), transparent)" }} />
                </div>
                <span className="absolute -bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[0.82rem] font-semibold shadow-xl" style={{ background: "var(--ivory)", color: "var(--ink-text)" }}>
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-60" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
                  </span>
                  Disponible hoy
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 lg:pb-6">
              <span className="ir-rise ir-eyebrow" style={{ animationDelay: "0.2s" }}>Asesor inmobiliario · InterRenta</span>
              <h1 className="ir-rise ir-display mt-7 text-[3.6rem] leading-[0.92] sm:text-[5.5rem] lg:text-[7rem]" style={{ color: "var(--text)", animationDelay: "0.28s" }}>
                Iván Darío <em>Toro</em>
              </h1>
              <p className="ir-rise mt-8 max-w-xl text-[1.12rem] leading-[1.7]" style={{ color: "var(--muted)", animationDelay: "0.36s" }}>
                Te acompaño a encontrar, arrendar o vender tu inmueble en Medellín, su área
                metropolitana y el Oriente Antioqueño. <span className="ir-display italic" style={{ color: "var(--brass-light)" }}>De la búsqueda al cierre.</span>
              </p>
              <div className="ir-rise mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7" style={{ animationDelay: "0.44s" }}>
                <a
                  href={whatsappUrl("Hola Iván, vengo de tu página. Me gustaría hablar contigo sobre un inmueble.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="hover"
                  className="group inline-flex h-14 items-center justify-center gap-3 rounded-full px-8 text-[1rem] font-semibold transition-colors duration-300 hover:bg-[var(--brass-light)]"
                  style={{ background: "var(--brass)", color: "var(--ink)" }}
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  Escríbeme por WhatsApp
                  <ArrowLong size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
                </a>
                <p className="text-center text-[0.95rem] sm:text-left" style={{ color: "var(--muted)" }}>
                  o llama al <a href="tel:+573195227378" className="ir-link" style={{ color: "var(--text)" }}>{PHONE_DISPLAY}</a>
                </p>
              </div>
              <button type="button" onClick={replay} data-cursor="hover" className="ir-rise mt-8 text-[0.85rem] underline decoration-[rgba(201,164,92,0.4)] underline-offset-4 transition-colors hover:text-[var(--brass-light)]" style={{ color: "var(--muted)", animationDelay: "0.5s" }}>
                Ver otra vez la entrada
              </button>
            </div>
          </div>
        </section>

        {/* ── Canales ─────────────────────────────────────────────────────── */}
        <section className="ir-on-ivory px-5 py-20 sm:px-8 sm:py-28" style={{ background: "var(--ivory)" }}>
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <span className="ir-eyebrow">Encuéntrame</span>
                <h2 className="ir-display mt-7 text-[2.6rem] sm:text-6xl">Donde <em>prefieras</em>.</h2>
              </div>
              <p className="text-[1rem] leading-[1.75] lg:col-span-4 lg:col-start-9" style={{ color: "var(--ink-muted)" }}>
                Respondo personalmente. Si es para visitar un inmueble, WhatsApp es lo más rápido.
              </p>
            </div>

            <ul className="mt-14 border-t" style={{ borderColor: "rgba(19,18,16,0.14)" }}>
              {channels.map(({ label, name, meta, href, Icon, external, small }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    data-cursor="hover"
                    className="group grid grid-cols-[2.75rem_1fr_auto] items-center gap-4 border-b py-6 sm:grid-cols-[3rem_9rem_1fr_auto_3.5rem] sm:gap-8 sm:py-7"
                    style={{ borderColor: "rgba(19,18,16,0.14)" }}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-300 group-hover:border-[var(--brass-deep)] group-hover:bg-[var(--ink-text)] group-hover:text-[var(--ivory)]" style={{ borderColor: "rgba(19,18,16,0.2)", color: "var(--ink-text)" }}>
                      <Icon />
                    </span>
                    <span className="hidden text-[0.72rem] font-semibold uppercase tracking-[0.24em] sm:block" style={{ color: "var(--brass-deep)" }}>{label}</span>
                    <span className="min-w-0">
                      <span className="block text-[0.7rem] font-semibold uppercase tracking-[0.22em] sm:hidden" style={{ color: "var(--brass-deep)" }}>{label}</span>
                      <span className={`ir-display block truncate leading-[1.05] transition-all duration-500 group-hover:translate-x-1 group-hover:italic group-hover:text-[var(--brass-deep)] ${small ? "text-[1.25rem] sm:text-[2rem]" : "text-[1.7rem] sm:text-[2.6rem]"}`} style={{ color: "var(--ink-text)" }}>
                        {name}
                      </span>
                    </span>
                    <span className="hidden text-[0.92rem] lg:block" style={{ color: "var(--ink-muted)" }}>{meta}</span>
                    <span className="hidden h-12 w-12 items-center justify-center justify-self-end rounded-full border transition-all duration-300 group-hover:rotate-45 group-hover:border-transparent group-hover:bg-[var(--brass)] sm:flex" style={{ borderColor: "rgba(19,18,16,0.2)", color: "var(--ink-text)" }}>
                      <ArrowOut size={18} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Inventario en vivo ──────────────────────────────────────────── */}
        {hasListing && (
          <section className="px-5 py-20 sm:px-8 sm:py-28" style={{ background: "var(--carbon)" }}>
            <div className="mx-auto max-w-7xl">
              <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex items-end gap-6">
                  <span className="ir-display text-[6.5rem] leading-[0.8] sm:text-[9rem]" style={{ color: "var(--brass)" }}>{listing.count}</span>
                  <div className="pb-2">
                    <span className="inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.24em]" style={{ color: "var(--muted)" }}>
                      <span className="h-2 w-2 rounded-full bg-green-500" /> En vivo
                    </span>
                    <p className="ir-display mt-2 text-[1.8rem] leading-[1.05] sm:text-[2.4rem]" style={{ color: "var(--text)" }}>
                      {listing.count === 1 ? "inmueble disponible" : "inmuebles disponibles"} <em>hoy</em>
                    </p>
                  </div>
                </div>
                <Link to="/#propiedades" data-cursor="hover" className="group inline-flex items-center gap-3 text-[1rem] font-medium" style={{ color: "var(--text)" }}>
                  <span className="ir-link">Ver todo el catálogo</span>
                  <ArrowLong size={20} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
              <div className="mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {listing.items.map((p, i) => (
                  <PropertyCard key={p.code} property={p} index={i} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Cierre ──────────────────────────────────────────────────────── */}
        <section className="px-5 py-24 sm:px-8 sm:py-32" style={{ background: "var(--pine)" }}>
          <figure className="mx-auto max-w-4xl text-center">
            <span aria-hidden="true" className="ir-display block text-[6rem] leading-[0.5]" style={{ color: "var(--brass)" }}>“</span>
            <blockquote className="ir-display mt-6 text-[2.2rem] leading-[1.12] sm:text-[3.6rem]" style={{ color: "var(--text)" }}>
              Tu tranquilidad y confianza son <em>nuestra prioridad</em>.
            </blockquote>
            <figcaption className="mt-10 flex items-center justify-center gap-4">
              <img src={retrato} alt="" className="h-14 w-14 rounded-full border object-cover object-top" style={{ borderColor: "var(--brass)" }} />
              <span className="text-left">
                <span className="ir-display block text-[1.3rem] italic" style={{ color: "var(--brass-light)" }}>{AGENT_FULL}</span>
                <span className="block text-[0.72rem] uppercase tracking-[0.24em]" style={{ color: "var(--muted)" }}>InterRenta · Bienes raíces</span>
              </span>
            </figcaption>
          </figure>
        </section>
      </main>

      <SiteFooter compact />
    </div>
  );
}

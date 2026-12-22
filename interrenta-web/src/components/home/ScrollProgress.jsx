/** Hilo dorado arriba que avanza con la lectura de la página. */
import { motion, useScroll, useSpring } from "framer-motion";

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 z-[70] h-[2px] origin-left"
      style={{ top: "var(--ir-top, 0px)", scaleX, background: "linear-gradient(90deg, var(--brass-deep), var(--brass-light))" }}
    />
  );
}

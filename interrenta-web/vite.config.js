/* global process */
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { renderHtml, HOME_SEO, homeBody } from "./src/lib/seoContent.js";

/**
 * Al compilar, deja la portada YA ARMADA en dist/index.html: título, datos del
 * negocio para Google y la lista de propiedades con sus enlaces (Google las
 * descubre sin ejecutar JS). Si Supabase no responde, compila igual sin lista.
 * Las páginas de propiedad y de municipio las arma api/page.js al pedirlas.
 */
function prerenderHome() {
  let env = {};
  return {
    name: "interrenta-prerender-home",
    apply: "build",
    configResolved(config) {
      env = { ...loadEnv(config.mode, config.root, "VITE_"), ...process.env };
    },
    transformIndexHtml: {
      order: "post",
      async handler(html) {
        let properties = [];
        try {
          const key = env.VITE_SUPABASE_ANON_KEY;
          const res = await fetch(
            `${env.VITE_SUPABASE_URL}/rest/v1/properties?select=code,title,price,contract_type,property_type,sector,subsector,status&status=neq.no_disponible&order=created_at.desc`,
            { headers: { apikey: key, Authorization: `Bearer ${key}` } },
          );
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          properties = await res.json();
        } catch (err) {
          console.warn(`[prerender] sin lista de propiedades: ${err.message}`);
        }
        return renderHtml(html, HOME_SEO, homeBody(properties));
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), prerenderHome()],

  // Necesario para que import.meta.glob con query:'?url' funcione correctamente
  // con archivos de imagen en src/assets/
  assetsInclude: ["**/*.jpg", "**/*.jpeg", "**/*.png", "**/*.webp"],

  build: {
    // Frames WebP en /public no pasan por el bundle; este límite cubre el JS
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        assetFileNames: "assets/[name]-[hash][extname]",
        // Vendors en chunks separados: se descargan en paralelo y el navegador
        // los cachea entre deploys (solo cambia el chunk del código propio)
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-motion": ["framer-motion", "gsap", "lenis"],
          "vendor-supabase": ["@supabase/supabase-js"],
        },
      },
    },
  },
});

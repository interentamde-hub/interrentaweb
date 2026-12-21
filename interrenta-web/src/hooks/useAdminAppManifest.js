import { useEffect } from 'react'

// En el login y el panel, "Agregar a pantalla de inicio" instala una app aparte
// ("InterRenta Admin", abre en el panel) en vez de la web pública.
// Al salir de estas páginas se restauran el manifiesto, el título y el ícono públicos.
const swap = (selector, attr, value) => {
  const el = document.head.querySelector(selector)
  if (!el) return () => {}
  const prev = el.getAttribute(attr)
  el.setAttribute(attr, value)
  return () => el.setAttribute(attr, prev)
}

export default function useAdminAppManifest() {
  useEffect(() => {
    const restore = [
      swap('link[rel="manifest"]', 'href', '/manifest-admin.webmanifest'),
      swap('meta[name="apple-mobile-web-app-title"]', 'content', 'IR Admin'),
      swap('meta[name="application-name"]', 'content', 'InterRenta Admin'),
      swap('link[rel="apple-touch-icon"]', 'href', '/icons/admin-apple-touch-icon.png'),
    ]
    return () => restore.forEach((fn) => fn())
  }, [])
}

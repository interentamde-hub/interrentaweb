import { useEffect } from 'react'

// El manifiesto correcto lo pone index.html al cargar (iOS y Android solo lo
// leen ahí). Este hook cubre la navegación interna: si se llega al admin
// desde la web pública sin recargar, o se sale del admin, deja los valores
// que tocan.
const ADMIN = {
  manifest: '/manifest-admin.webmanifest',
  title: 'IR Admin',
  name: 'InterRenta Admin',
  icon: '/icons/admin-apple-touch-icon.png',
}
const PUBLIC = {
  manifest: '/manifest.webmanifest',
  title: 'InterRenta',
  name: 'InterRenta',
  icon: '/icons/apple-touch-icon.png',
}

const apply = (v) => {
  const set = (sel, attr, val) => document.head.querySelector(sel)?.setAttribute(attr, val)
  set('link[rel="manifest"]', 'href', v.manifest)
  set('meta[name="apple-mobile-web-app-title"]', 'content', v.title)
  set('meta[name="application-name"]', 'content', v.name)
  set('link[rel="apple-touch-icon"]', 'href', v.icon)
}

export default function useAdminAppManifest() {
  useEffect(() => {
    apply(ADMIN)
    // Al desmontar, la URL ya es la nueva: del login al panel no se toca nada.
    return () => {
      if (!/-ir8x7k2m9z(\/|$)/.test(window.location.pathname)) apply(PUBLIC)
    }
  }, [])
}

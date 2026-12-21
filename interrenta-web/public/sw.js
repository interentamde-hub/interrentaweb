// Service worker de la app instalable (PWA).
// - Páginas: primero la red (siempre la versión publicada más reciente);
//   sin conexión, la última copia guardada.
// - /assets, /frames e /icons: llevan hash o no cambian, se sirven de caché.
// - /api y otros dominios (Supabase, Google Fonts) no se tocan.
const VERSION = 'v2'
const SHELL = `interrenta-shell-${VERSION}`
const STATIC = `interrenta-static-${VERSION}`

const PRECACHE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/favicon.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  // Video: Safari lo pide por rangos (Range) y una respuesta de caché lo rompe.
  if (url.pathname.startsWith('/video/') || request.headers.has('range')) return

  // Navegación: red primero, caché si no hay conexión.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(SHELL).then((c) => c.put('/', copy))
          }
          return res
        })
        .catch(() => caches.match('/'))
    )
    return
  }

  // Archivos inmutables: caché primero.
  if (/^\/(assets|frames|icons)\//.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(STATIC).then((c) => c.put(request, copy))
            }
            return res
          })
      )
    )
    return
  }

  // Resto (favicon, og-image, etc.): red y, si falla, caché.
  event.respondWith(fetch(request).catch(() => caches.match(request)))
})

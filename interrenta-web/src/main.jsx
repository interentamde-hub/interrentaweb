import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import './index.css'

// Los meta tags estáticos de index.html son solo fallback para crawlers sin JS
// (WhatsApp, Facebook). Con JS activo los elimina para que react-helmet-async
// inyecte los de cada página sin duplicados.
document.querySelectorAll('head [data-static-seo]').forEach((el) => el.remove())

// Portal de documentos: documentacion.interrenta.com/<token> (y /documentos/<token>
// en el dominio principal). Es una app aparte: sin navbar, preloader ni asistente.
const isDocs =
  location.hostname.startsWith('documentacion.') || location.pathname.startsWith('/documentos/')
const DocsPortal = lazy(() => import('./pages/docs/DocsPortal'))

// Service worker de la PWA (solo en producción: en dev interferiría con Vite).
if (import.meta.env.PROD && !isDocs && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      {isDocs ? (
        <Suspense fallback={<div style={{ minHeight: '100svh', background: '#0e0d0b' }} />}>
          <DocsPortal />
        </Suspense>
      ) : (
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )}
    </HelmetProvider>
  </React.StrictMode>
)
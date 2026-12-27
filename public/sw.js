// La página se pide a internet y, si no hay, se usa la copia guardada.
// Los archivos de assets/ cambian de nombre en cada versión: se sirven de la copia.
const CACHE = 'coches-v1'
self.addEventListener('install', (e) => {
  self.skipWaiting()
  // En la primera visita también se guardan los archivos que pide la página.
  e.waitUntil((async () => {
    const c = await caches.open(CACHE)
    const html = await (await fetch('./', { cache: 'no-cache' })).text()
    await c.addAll(['./', 'manifest.webmanifest', 'icons/icon-192.png', ...new Set(html.match(/assets\/[^"']+/g))])
  })())
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const fijo = u.pathname.includes('/assets/')
  e.respondWith((async () => {
    const c = await caches.open(CACHE)
    const copia = await c.match(e.request, { ignoreSearch: true, ignoreVary: true })
    if (fijo && copia) return copia
    try {
      const r = await fetch(e.request, copia ? { cache: 'no-cache', signal: AbortSignal.timeout(4000) } : {})
      if (r.ok) c.put(e.request, r.clone()).catch(() => {})
      return r.ok || !copia ? r : copia
    } catch (err) {
      if (copia) return copia
      throw err
    }
  })())
})

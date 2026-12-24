const CACHE = 'vibes-kartentisch-v1'
const root = new URL('./', self.location.href)
const files = ['index.html', 'skat.html', 'herzeln.html', 'russisch_schnapsen.html', 'offline.js']
const paths = new Set(files.map(file => new URL(file, root).pathname))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(files.map(file => new Request(new URL(file, root), {cache:'reload'})))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('vibes-kartentisch-') && key !== CACHE) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== root.origin) return
  // The home page and versioned links share the same offline copies.
  const path = url.pathname === root.pathname ? root.pathname + 'index.html' : url.pathname
  if (!paths.has(path)) return

  const cache = caches.open(CACHE)
  const saved = cache.then(store => store.match(path))
  const network = fetch(request).then(response => {
    if (response.status === 200 && !response.redirected) {
      const copy = response.clone()
      event.waitUntil(cache.then(store => store.put(path, copy)))
    }
    return response
  })
  // Prefer live updates, but don't leave a table waiting on a weak connection.
  event.respondWith((async () => {
    let timer
    try {
      const timeout = new Promise(resolve => {
        timer = setTimeout(() => resolve(saved), 2500)
      })
      const response = await Promise.race([network, timeout])
      if (response?.ok) return response
      return (await saved) || network
    } catch (error) {
      const fallback = await saved
      if (fallback) return fallback
      throw error
    } finally {
      clearTimeout(timer)
    }
  })())
  event.waitUntil(network.catch(() => {}))
})

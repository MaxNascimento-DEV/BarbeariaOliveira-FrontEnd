/* Service worker da Barbearia Oliveira: mostra os lembretes (Web Push) enviados pela API. */

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'Barbearia Oliveira', body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Barbearia Oliveira', {
      body: data.body || '',
      icon: '/logo.png',
      data: { url: data.url || '/' },
      vibrate: [120, 60, 120],
    }),
  )
})

// Tocar na notificação abre (ou foca) o site
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus()
      }
      return self.clients.openWindow(url)
    }),
  )
})

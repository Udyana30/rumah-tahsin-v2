self.addEventListener('push', function (event) {
  if (!event.data) return

  try {
    const data = event.data.json()
    const title = data.title || 'Notifikasi Rumah Tahsin'
    const options = {
      body: data.body || 'Ada pembaruan data baru.',
      icon: data.icon || '/RTA.webp',
      badge: data.badge || '/RTA.webp',
      vibrate: [100, 50, 100, 50, 100],
      tag: data.tag || 'tahsin-notification',
      renotify: true,
      data: {
        url: data.url || '/payments?tab=verifikasi',
        timestamp: Date.now(),
      },
    }

    event.waitUntil(self.registration.showNotification(title, options))
  } catch (error) {
    console.error('Error handling push event in service worker:', error)
  }
})

self.addEventListener('notificationclick', function (event) {
  event.notification.close()

  const targetUrl = (event.notification.data && event.notification.data.url) || '/payments?tab=verifikasi'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i]
        if ('focus' in client) {
          if (client.url.includes(targetUrl)) {
            return client.focus()
          }
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})

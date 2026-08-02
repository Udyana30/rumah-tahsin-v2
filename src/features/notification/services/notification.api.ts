export async function subscribePushNotification(subscription: PushSubscription) {
  const res = await fetch('/api/notifications/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subscription),
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || 'Gagal menyimpan izin notifikasi di server.')
  }

  return await res.json()
}

export async function unsubscribePushNotification(endpoint: string) {
  const res = await fetch('/api/notifications/subscribe', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint }),
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || 'Gagal menghapus notifikasi dari server.')
  }

  return await res.json()
}

export async function sendTestNotification() {
  const res = await fetch('/api/notifications/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || 'Gagal mengirim notifikasi ujicoba.')
  }

  return await res.json()
}

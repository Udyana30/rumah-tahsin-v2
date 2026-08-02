import { prisma } from '@/lib/prisma'
import { webpush } from '@/lib/vapid'
import { Role } from '@prisma/client'

export interface PushSubscriptionKeys {
  p256dh: string
  auth: string
}

export interface PushSubscriptionPayload {
  endpoint: string
  keys: PushSubscriptionKeys
}

export interface NotificationPayload {
  title: string
  body: string
  url?: string
  tag?: string
  icon?: string
  badge?: string
}

export class NotificationService {
  /**
   * Menyimpan atau meng-update push subscription milik Admin/Bendahara ke database.
   */
  static async saveSubscription(
    userId: string,
    userRole: Role,
    subscription: PushSubscriptionPayload,
    userAgent?: string
  ) {
    if (!subscription || !subscription.endpoint || !subscription.keys) {
      throw new Error('Subscription payload tidak valid.')
    }

    const pushDb = (prisma as any).pushSubscription
    return await pushDb.upsert({
      where: { endpoint: subscription.endpoint },
      update: {
        userId,
        userRole,
        keys: subscription.keys as any,
        userAgent: userAgent || null,
      },
      create: {
        userId,
        userRole,
        endpoint: subscription.endpoint,
        keys: subscription.keys as any,
        userAgent: userAgent || null,
      },
    })
  }

  /**
   * Menghapus push subscription dari database saat user Opt-Out.
   */
  static async removeSubscription(endpoint: string) {
    if (!endpoint) return
    try {
      const pushDb = (prisma as any).pushSubscription
      await pushDb.deleteMany({
        where: { endpoint },
      })
    } catch (error) {
      console.error('Gagal menghapus push subscription:', error)
    }
  }

  /**
   * Mengirimkan notifikasi push secara paralel ke role tertentu (misal Admin & Bendahara).
   */
  static async sendPushToRoles(
    roles: Role[],
    payloadData: NotificationPayload
  ) {
    try {
      const pushDb = (prisma as any).pushSubscription
      const subscriptions = await pushDb.findMany({
        where: {
          userRole: { in: roles },
        },
      })

      if (subscriptions.length === 0) {
        console.log(`[NotificationService] Tidak ada subscriber aktif untuk role: ${roles.join(', ')}`)
        return { success: true, count: 0 }
      }

      const payloadString = JSON.stringify({
        title: payloadData.title,
        body: payloadData.body,
        url: payloadData.url || '/payments?tab=verifikasi',
        tag: payloadData.tag || 'tahsin-push',
        icon: payloadData.icon || '/RTA.webp',
        badge: payloadData.badge || '/RTA.webp',
      })

      const sendPromises = subscriptions.map(async (sub: any) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys as any,
            },
            payloadString
          )
        } catch (error: any) {
          // Clean-up jika token sudah 410 (Gone) atau 404 (Not Found)
          if (error.statusCode === 410 || error.statusCode === 404) {
            console.log(`[NotificationService] Token expired/unsubscribed (${sub.endpoint}). Menghapus dari DB...`)
            await pushDb.delete({ where: { id: sub.id } }).catch(() => {})
          } else {
            console.error(`[NotificationService] Gagal mengirim push ke ID ${sub.id}:`, error?.message || error)
          }
        }
      })

      await Promise.all(sendPromises)
      return { success: true, count: subscriptions.length }
    } catch (error) {
      console.error('[NotificationService] Error global sendPushToRoles:', error)
      return { success: false, error }
    }
  }

  /**
   * Helper: Pemicu Notifikasi Pembayaran SPP Baru (Untuk Admin & Bendahara)
   */
  static async notifyPaymentReceived(data: {
    siswaNama: string
    total: number
    pembayaranId: string
  }) {
    const formattedTotal = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(data.total)

    return this.sendPushToRoles(['admin', 'bendahara'], {
      title: '💳 Pembayaran SPP Baru!',
      body: `Bukti bayar dari ${data.siswaNama} sebesar ${formattedTotal} perlu diverifikasi.`,
      url: `/payments?tab=verifikasi`,
      tag: `payment-${data.pembayaranId}`,
    })
  }

  /**
   * Helper: Pemicu Notifikasi Pendaftaran Baru (Untuk Admin & Bendahara)
   */
  static async notifyRegistrationReceived(data: {
    pendaftarNama: string
    pendaftarId: string
    kelasNama?: string
  }) {
    return this.sendPushToRoles(['admin', 'bendahara'], {
      title: '📝 Pendaftar Santri Baru!',
      body: `${data.pendaftarNama} mendaftar di ${data.kelasNama || 'Kelas Tahsin'}. Silakan periksa verifikasi.`,
      url: `/registrants`,
      tag: `registration-${data.pendaftarId}`,
    })
  }
}

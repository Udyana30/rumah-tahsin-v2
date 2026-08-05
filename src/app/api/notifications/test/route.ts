import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { NotificationService } from '@/services/notification.service'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: 'Sesi habis, silakan login ulang' }, { status: 401 })
    }

    const role = session.user.role
    if (role !== 'admin' && role !== 'bendahara' && role !== 'master_admin') {
      return NextResponse.json({ detail: 'Akses ditolak' }, { status: 403 })
    }

    const result = await NotificationService.sendPushToRoles(
      [role as any],
      {
        title: '🔔 Uji Coba Notifikasi Tahsin',
        body: `Halo ${session.user.name || 'Admin'}! Notifikasi web push pada browser ini telah aktif & berfungsi 100%.`,
        url: '/settings?tab=notifikasi',
        tag: 'test-notification',
      }
    )

    return NextResponse.json({
      success: true,
      message: 'Notifikasi uji coba berhasil dikirim!',
      subscriberCount: result.count,
    })
  } catch (error: any) {
    console.error('Error in POST /api/notifications/test:', error)
    return NextResponse.json({ detail: error?.message || 'Gagal mengirim notifikasi tes' }, { status: 500 })
  }
}

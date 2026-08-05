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
      return NextResponse.json({ detail: 'Akses ditolak. Fitur ini hanya untuk Staff Admin/Bendahara.' }, { status: 403 })
    }

    const subscription = await req.json()
    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return NextResponse.json({ detail: 'Payload subscription tidak valid' }, { status: 400 })
    }

    const userAgent = req.headers.get('user-agent') || undefined
    const userId = (session.user as any).id || session.user.email || 'user-admin'

    await NotificationService.saveSubscription(
      userId,
      role as any,
      subscription,
      userAgent
    )

    return NextResponse.json({ success: true, message: 'Push subscription berhasil disimpan.' })
  } catch (error: any) {
    console.error('Error in POST /api/notifications/subscribe:', error)
    return NextResponse.json({ detail: error?.message || 'Gagal menyimpan subscription' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: 'Sesi habis' }, { status: 401 })
    }

    const { endpoint } = await req.json()
    if (!endpoint) {
      return NextResponse.json({ detail: 'Endpoint wajib diisi' }, { status: 400 })
    }

    await NotificationService.removeSubscription(endpoint)
    return NextResponse.json({ success: true, message: 'Push subscription berhasil dihapus.' })
  } catch (error: any) {
    return NextResponse.json({ detail: error?.message || 'Gagal menghapus subscription' }, { status: 500 })
  }
}

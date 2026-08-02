import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { UserSettingsService } from "@/features/settings/services/user-settings.service"

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const body = await req.json()
    const { oldPassword, newPassword } = body

    if (!oldPassword || !newPassword) {
      return NextResponse.json({ detail: "Password lama dan password baru wajib diisi" }, { status: 400 })
    }

    await UserSettingsService.changePassword({
      userId: session.user.id,
      oldPassword,
      newPassword,
    })

    return NextResponse.json({ success: true, message: "Password berhasil diubah" })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}

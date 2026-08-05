import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { UserSettingsService } from "@/features/settings/services/user-settings.service"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const profile = await UserSettingsService.getUserProfile(session.user.id)
    return NextResponse.json({ profile })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const body = await req.json()
    const updated = await UserSettingsService.updateUserProfile(session.user.id, {
      name: body.name || "",
      username: body.username !== undefined ? body.username : undefined,
      email: body.email !== undefined ? body.email : undefined,
    })
    return NextResponse.json({ profile: updated })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}

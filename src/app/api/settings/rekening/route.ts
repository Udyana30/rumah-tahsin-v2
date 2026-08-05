import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { RekeningSettingsService } from "@/features/settings/services/rekening-settings.service"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const rekening = await RekeningSettingsService.getBankAccounts()
    return NextResponse.json({ rekening })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const body = await req.json()
    if (!body.bank || !body.atasNama) {
      return NextResponse.json({ detail: "Lengkapi data bank/merchant dan atas nama" }, { status: 400 })
    }

    const created = await RekeningSettingsService.createBankAccount(body)
    return NextResponse.json({ account: created })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const body = await req.json()
    if (!body.id) {
      return NextResponse.json({ detail: "ID rekening wajib disertakan" }, { status: 400 })
    }

    const updated = await RekeningSettingsService.updateBankAccount(body.id, body)
    return NextResponse.json({ account: updated })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const body = await req.json()

    if (body.id) {
      const updated = await RekeningSettingsService.updateBankAccount(body.id, body)
      return NextResponse.json({ account: updated })
    }

    if (!body || !Array.isArray(body.rekening)) {
      return NextResponse.json({ detail: "Format data tidak valid." }, { status: 400 })
    }

    const updated = await RekeningSettingsService.updateBankAccounts(body.rekening)
    return NextResponse.json({ rekening: updated })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")
    if (!id) {
      return NextResponse.json({ detail: "Parameter 'id' wajib diisi" }, { status: 400 })
    }

    await RekeningSettingsService.deleteBankAccount(id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

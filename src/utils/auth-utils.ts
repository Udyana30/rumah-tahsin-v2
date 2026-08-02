import { NextResponse } from "next/server"

export function requireAdmin(session: any) {
  if (!session || !session.user) {
    return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
  }
  if (session.user.role !== "admin") {
    return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
  }
  return null
}

export function requireAdminOrBendahara(session: any) {
  if (!session || !session.user) {
    return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
  }
  if (session.user.role !== "admin" && session.user.role !== "bendahara") {
    return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
  }
  return null
}

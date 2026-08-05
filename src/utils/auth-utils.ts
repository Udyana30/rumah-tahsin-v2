import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { hasPermission, Permission, UserRole } from "@/config/permissions"

export async function authorizeRequest(permission?: Permission) {
  const session = await getServerSession(authOptions)
  if (!session || !session.user) {
    return {
      authorized: false,
      response: NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 }),
      session: null,
    }
  }

  const role = session.user.role as UserRole
  if (permission && !hasPermission(role, permission)) {
    return {
      authorized: false,
      response: NextResponse.json({ detail: "Akses ditolak" }, { status: 403 }),
      session,
    }
  }

  return { authorized: true, response: null, session }
}

export function requireAdmin(session: any) {
  if (!session || !session.user) {
    return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
  }
  if (!hasPermission(session.user.role, "class:manage")) {
    return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
  }
  return null
}

export function requireAdminOrBendahara(session: any) {
  if (!session || !session.user) {
    return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
  }
  if (!hasPermission(session.user.role, "student:read")) {
    return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
  }
  return null
}

export function isMasterAdmin(session: any) {
  return session?.user?.role === "master_admin"
}

"use server"

import { prisma } from "@/lib/prisma"

export async function getDbStatus() {
  try {
    const userCount = await prisma.user.count()
    const activePeriode = await prisma.periodePendaftaran.findFirst({
      where: { aktif: true }
    })
    return {
      success: true,
      userCount,
      activePeriode: activePeriode?.nama || "Tidak ada periode aktif"
    }
  } catch (error: any) {
    console.error("Database status error:", error)
    return {
      success: false,
      error: error.message || "Database connection error"
    }
  }
}

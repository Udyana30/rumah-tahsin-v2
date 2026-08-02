import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    // Quick database ping query
    await prisma.$queryRaw`SELECT 1`
    
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error("Health Check Database Error:", error)
    
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        message: "Tidak dapat terhubung ke database.",
        error: error?.message || "Unknown Database Error",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    )
  }
}

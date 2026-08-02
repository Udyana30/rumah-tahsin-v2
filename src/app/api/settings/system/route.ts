import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const key = searchParams.get("key")

    if (key) {
      const setting = await (prisma as any).systemSetting.findUnique({
        where: { key },
      })
      return NextResponse.json({ key, value: setting ? setting.value : null })
    }

    const settings = await (prisma as any).systemSetting.findMany()
    const map: Record<string, string> = {}
    settings.forEach((s: { key: string; value: string }) => {
      map[s.key] = s.value
    })
    return NextResponse.json(map)
  } catch (error: any) {
    console.error("GET /api/settings/system error:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch system settings" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { key, value } = body

    if (!key) {
      return NextResponse.json({ error: "Key is required" }, { status: 400 })
    }

    const valStr = String(value)
    const setting = await (prisma as any).systemSetting.upsert({
      where: { key },
      update: { value: valStr },
      create: { key, value: valStr },
    })

    return NextResponse.json({ key: setting.key, value: setting.value })
  } catch (error: any) {
    console.error("POST /api/settings/system error:", error)
    return NextResponse.json({ error: error.message || "Failed to save system setting" }, { status: 500 })
  }
}

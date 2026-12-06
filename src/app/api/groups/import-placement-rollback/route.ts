import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { authorizeRequest } from "@/utils/auth-utils"
import { GroupPlacementImportService } from "@/features/group/services/group-placement-import.service"

const rollbackBodySchema = z.object({
  createdGroupIds: z.array(z.string()).default([]),
  nisList: z.array(z.string().min(1)).min(1, "Daftar NIS tidak boleh kosong"),
  paymentIds: z.array(z.string()).default([]),
  pendaftarIds: z.array(z.string()).default([]),
})

export async function POST(req: NextRequest) {
  try {
    const { authorized, response } = await authorizeRequest("group:manage")
    if (!authorized) return response!

    const body = await req.json()
    const parsed = rollbackBodySchema.safeParse(body)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Data rollback tidak valid"
      return NextResponse.json({ detail: firstIssue }, { status: 400 })
    }

    const result = await GroupPlacementImportService.rollbackPlacementImport(parsed.data)
    return NextResponse.json(result)
  } catch (error: unknown) {
    const msg =
      error instanceof Error ? error.message : "Gagal mengembalikan data penempatan"
    return NextResponse.json({ detail: msg }, { status: 400 })
  }
}

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { authorizeRequest } from "@/utils/auth-utils"
import { GroupPlacementImportService } from "@/features/group/services/group-placement-import.service"
import { MAX_PLACEMENT_IMPORT_ROWS } from "@/features/group/utils/placement-spreadsheet"

const executeItemSchema = z.object({
  rowNumber: z.number().int().positive(),
  nis: z.string().trim().min(1, "NIS wajib diisi"),
  pendaftarId: z.string().trim().min(1, "ID pendaftar wajib terisi"),
  kelompok: z.string().trim().min(1, "Nama kelompok wajib diisi"),
  angkatan: z.string().optional(),
})

const executeBodySchema = z.object({
  kelasId: z.string().uuid("Kelas target wajib dipilih"),
  periodeId: z.string().uuid("Periode / Angkatan target wajib dipilih"),
  defaultKapasitas: z.number().int().min(1).max(200).optional(),
  items: z
    .array(executeItemSchema)
    .min(1, "Minimal 1 peserta siap ditempatkan")
    .max(
      MAX_PLACEMENT_IMPORT_ROWS,
      `Maksimal ${MAX_PLACEMENT_IMPORT_ROWS} peserta per eksekusi`
    ),
})

export async function POST(req: NextRequest) {
  try {
    const { authorized, response } = await authorizeRequest("group:manage")
    if (!authorized) return response!

    const body = await req.json()
    const parsed = executeBodySchema.safeParse(body)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Data eksekusi tidak valid"
      return NextResponse.json({ detail: firstIssue }, { status: 400 })
    }

    const result = await GroupPlacementImportService.executePlacementImport(parsed.data)
    return NextResponse.json(result)
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Gagal mengeksekusi penempatan otomatis"
    return NextResponse.json({ detail: msg }, { status: 400 })
  }
}

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { authorizeRequest } from "@/utils/auth-utils"
import { GroupPlacementImportService } from "@/features/group/services/group-placement-import.service"
import { MAX_PLACEMENT_IMPORT_ROWS } from "@/features/group/utils/placement-spreadsheet"

const previewRowSchema = z.object({
  rowNumber: z.number().int().positive(),
  no: z.string().optional().default(""),
  nis: z.string().optional().default(""),
  rawNis: z.string().optional().default(""),
  nama: z.string().optional().default(""),
  rawNama: z.string().optional().default(""),
  kelompok: z.string().optional().default(""),
  rawKelompok: z.string().optional().default(""),
  angkatan: z.string().optional().default(""),
  rawAngkatan: z.string().optional().default(""),
  noPendaftaran: z.string().optional(),
  whatsapp: z.string().optional(),
  selectedPendaftarId: z.string().optional(),
})

const previewBodySchema = z.object({
  kelasId: z.string().uuid("Kelas target wajib dipilih"),
  periodeId: z.string().uuid("Periode / Angkatan target wajib dipilih"),
  defaultKapasitas: z.number().int().min(1).max(200).optional(),
  rows: z
    .array(previewRowSchema)
    .min(1, "Minimal 1 baris data peserta diperlukan")
    .max(
      MAX_PLACEMENT_IMPORT_ROWS,
      `Maksimal ${MAX_PLACEMENT_IMPORT_ROWS} baris per unggahan`
    ),
})

export async function POST(req: NextRequest) {
  try {
    const { authorized, response } = await authorizeRequest("group:manage")
    if (!authorized) return response!

    const body = await req.json()
    const parsed = previewBodySchema.safeParse(body)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Data preview tidak valid"
      return NextResponse.json({ detail: firstIssue }, { status: 400 })
    }

    const result = await GroupPlacementImportService.previewPlacementImport(parsed.data)
    return NextResponse.json(result)
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Gagal memeriksa data penempatan"
    return NextResponse.json({ detail: msg }, { status: 400 })
  }
}

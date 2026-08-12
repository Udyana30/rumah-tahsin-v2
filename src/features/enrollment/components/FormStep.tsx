"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { PublicKelas } from "../types"
import { PamphletCarousel } from "./forms/PamphletCarousel"
import { DynamicFormField } from "./forms/DynamicFormField"

interface FormStepProps {
  kelas: PublicKelas
  formData: Record<string, unknown>
  setFormData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>
  onSubmit: () => void
  submitting: boolean
  isAccepted: boolean
  pendaftarId?: string | null
}

export function FormStep({
  kelas,
  formData,
  setFormData,
  onSubmit,
  submitting,
  isAccepted,
  pendaftarId,
}: FormStepProps) {
  const [uploadingCount, setUploadingCount] = React.useState(0)

  const handleUploadingChange = React.useCallback((isUploading: boolean) => {
    setUploadingCount((prev) => Math.max(0, prev + (isUploading ? 1 : -1)))
  }, [])

  // Dynamic formSchema: When registrant status is accepted/siswa_aktif,
  // ONLY render fields that were actually submitted in formData (ignoring newly added class fields)
  const formSchema = React.useMemo(() => {
    const rawSchema = kelas.formSchema ?? []
    if (!isAccepted) return rawSchema

    const submittedKeys = Object.keys(formData ?? {})
    if (submittedKeys.length === 0) return rawSchema

    const submittedSet = new Set(submittedKeys)
    const filtered = rawSchema.filter((field) => submittedSet.has(field.id))

    // Reconstruct fields submitted previously that might have been removed from rawSchema later
    const existingRawIds = new Set(rawSchema.map((f) => f.id))
    submittedKeys.forEach((key) => {
      if (!existingRawIds.has(key)) {
        const val = formData[key]
        filtered.push({
          id: key,
          label: key.replace(/^f_/, "").replace(/_/g, " "),
          type: typeof val === "number" ? "number" : typeof val === "object" && val !== null ? "file" : "text",
          required: false,
        })
      }
    })

    return filtered
  }, [kelas.formSchema, isAccepted, formData])

  const isUploadingActive = uploadingCount > 0

  return (
    <div className="space-y-6" data-testid="daftar-step-1">
      {/* Pamphlet Carousel */}
      {kelas.gambarUrls?.length > 0 && (
        <PamphletCarousel images={kelas.gambarUrls} />
      )}

      {/* Instruction Banner */}
      {kelas.instruksi && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
          <strong className="font-bold">Instruksi: </strong>
          {kelas.instruksi}
        </div>
      )}

      {/* Dynamic Form Card */}
      <div className="bg-card border border-border/50 rounded-2xl shadow-sm p-5 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-foreground">
            Data Pendaftaran
          </h2>
          {isAccepted && (
            <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
              Data Dikunci (Telah Disetujui)
            </span>
          )}
        </div>

        {formSchema.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Form pendaftaran belum dibuat oleh admin.
          </p>
        ) : (
          formSchema.map((field) => (
            <DynamicFormField
              key={field.id}
              field={field}
              value={formData[field.id]}
              allFormData={formData}
              onChange={(v) =>
                setFormData((prev) => ({ ...prev, [field.id]: v }))
              }
              onUploadingChange={handleUploadingChange}
              disabled={submitting || isAccepted}
              kelasNama={kelas.nama}
              pendaftarId={pendaftarId}
            />
          ))
        )}

        <Button
          onClick={onSubmit}
          disabled={submitting || isAccepted || isUploadingActive || formSchema.length === 0}
          data-testid="btn-submit-form"
          className="w-full h-12 rounded-xl font-bold text-sm gap-2"
        >
          {isAccepted ? (
            "Pendaftaran Diterima / Aktif"
          ) : submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memproses & Mengunggah Berkas...</span>
            </>
          ) : (
            <>Lanjut ke Pembayaran →</>
          )}
        </Button>
      </div>
    </div>
  )
}

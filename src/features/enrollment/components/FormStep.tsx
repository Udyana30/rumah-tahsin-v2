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
}

export function FormStep({
  kelas,
  formData,
  setFormData,
  onSubmit,
  submitting,
  isAccepted,
}: FormStepProps) {
  const formSchema = kelas.formSchema ?? []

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
              onChange={(v) =>
                setFormData((prev) => ({ ...prev, [field.id]: v }))
              }
              disabled={submitting || isAccepted}
            />
          ))
        )}

        <Button
          onClick={onSubmit}
          disabled={submitting || isAccepted || formSchema.length === 0}
          data-testid="btn-submit-form"
          className="w-full h-12 rounded-xl font-bold text-sm gap-2"
        >
          {isAccepted ? (
            "Pendaftaran Diterima / Aktif"
          ) : submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>Lanjut ke Pembayaran →</>
          )}
        </Button>
      </div>
    </div>
  )
}

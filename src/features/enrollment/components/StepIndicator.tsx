"use client"

import * as React from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import type { EnrollmentStep } from "../types"

const STEPS = [
  { label: "Data Diri" },
  { label: "Pembayaran" },
  { label: "Selesai" },
]

interface StepIndicatorProps {
  current: EnrollmentStep
  pendaftarId: string | null
  isFormSavedToDb?: boolean
  pendaftarStatus?: string | null
  onSelectStep?: (s: EnrollmentStep) => void
}

export function StepIndicator({
  current,
  pendaftarId,
  isFormSavedToDb = false,
  pendaftarStatus,
  onSelectStep,
}: StepIndicatorProps) {
  return (
    <div className="flex items-start justify-center mb-8 gap-2 sm:gap-3">
      {STEPS.map((s, i) => {
        const stepNum = (i + 1) as EnrollmentStep
        const done = current > stepNum
        const active = current === stepNum

        // Step 1 (Data Diri) is always accessible.
        // Step 2 (Pembayaran) requires form data to be saved to DB first.
        // Step 3 (Selesai) requires registrant status to be submitted/accepted.
        let isClickable = false
        if (stepNum === 1) {
          isClickable = true
        } else if (stepNum === 2) {
          isClickable = isFormSavedToDb
        } else if (stepNum === 3) {
          isClickable = Boolean(
            pendaftarStatus === "Menunggu_Verifikasi" ||
            pendaftarStatus === "Disetujui" ||
            pendaftarStatus === "Siswa_Aktif"
          )
        }

        return (
          <React.Fragment key={i}>
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onSelectStep?.(stepNum)}
                className={cn(
                  "w-9 h-9 rounded-full flex items-center justify-center text-xs font-black transition-all shrink-0",
                  isClickable ? "cursor-pointer" : "cursor-not-allowed opacity-60",
                  done
                    ? "bg-primary text-primary-foreground shadow-md hover:scale-105"
                    : active
                    ? "bg-primary text-primary-foreground shadow-lg ring-4 ring-primary/20"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >
                {done ? <Check className="w-4 h-4" /> : stepNum}
              </button>
              <span
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wide hidden sm:block",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-0.5 w-8 sm:w-16 rounded-full transition-all self-start mt-4.5 shrink-0",
                  current > stepNum ? "bg-primary" : "bg-muted"
                )}
              />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

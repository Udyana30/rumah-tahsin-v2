"use client"

import * as React from "react"
import { CheckCircle2, Copy, Clock } from "lucide-react"
import { toast } from "sonner"
import type { PublicKelas } from "../types"

interface SuccessStepProps {
  kelas: PublicKelas | null
  formData: Record<string, unknown>
  pendaftarId: string | null
  adminPhone: string
  isAccepted?: boolean
  pendaftarStatus?: string | null
}

export function SuccessStep({
  kelas,
  pendaftarId,
  isAccepted = false,
}: SuccessStepProps) {
  // Fire client-side Meta Pixel Purchase event on Step 3 (Confirmation/Thank You page)
  React.useEffect(() => {
    if (typeof window === "undefined" || !pendaftarId) return

    // Prevent duplicate firing on page refresh within the same session
    const storageKey = `meta_purchase_fired_${pendaftarId}`
    if (sessionStorage.getItem(storageKey)) return

    const firePurchase = () => {
      if (typeof (window as any).fbq === "function") {
        (window as any).fbq(
          "track",
          "Purchase",
          {
            content_name: kelas?.nama || "Pendaftaran Kelas",
            content_type: "product",
            value: kelas?.biaya || 0,
            currency: "IDR",
          },
          {
            eventID: `purchase-${pendaftarId}`,
          }
        )
        try {
          sessionStorage.setItem(storageKey, "1")
        } catch {}
        return true
      }
      return false
    }

    if (!firePurchase()) {
      const interval = setInterval(() => {
        if (firePurchase()) {
          clearInterval(interval)
        }
      }, 300)
      const timeout = setTimeout(() => clearInterval(interval), 3000)
      return () => {
        clearInterval(interval)
        clearTimeout(timeout)
      }
    }
  }, [pendaftarId, kelas])

  return (
    <div
      className="bg-card border border-border/50 rounded-2xl shadow-sm p-8 sm:p-10 text-center space-y-6"
      data-testid="daftar-step-3"
    >
      {/* Success icon */}
      <div className="flex flex-col items-center gap-3">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-foreground">
            {isAccepted ? "Pendaftaran Disetujui!" : "Pendaftaran Terkirim!"}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            {isAccepted ? (
              <>
                Selamat! Status pendaftaran Anda untuk kelas{" "}
                <span className="font-bold text-foreground">{kelas?.nama}</span> telah
                disetujui dan telah resmi aktif.
              </>
            ) : (
              <>
                Bukti pembayaran Anda untuk kelas{" "}
                <span className="font-bold text-foreground">{kelas?.nama}</span> telah
                berhasil dikirim.
              </>
            )}
          </p>
        </div>
      </div>

      {/* Registration ID */}
      {pendaftarId && (
        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-primary/5 border border-primary/20">
          <div className="text-left">
            <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              ID Pendaftaran
            </div>
            <div
              className="text-base font-black font-mono text-primary mt-0.5"
              data-testid="pendaftar-id"
            >
              {pendaftarId}
            </div>
          </div>
          <button
            type="button"
            title="Salin ID Pendaftaran"
            onClick={() => {
              navigator.clipboard.writeText(pendaftarId)
              toast.success("ID Pendaftaran disalin")
            }}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Info */}
      <div className="pt-4 border-t border-border/50">
        <div className="flex items-start justify-center gap-2 text-muted-foreground max-w-lg mx-auto text-left sm:text-center">
          <Clock className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
          <p className="text-xs leading-relaxed">
            {isAccepted ? (
              <span>
                Status pendaftaran Anda telah aktif. Panitia akan memberikan informasi jadwal belajar lebih lanjut.
              </span>
            ) : (
              <span>
                Pembayaran Anda sedang diproses oleh admin. Anda akan dihubungi dalam{" "}
                <span className="font-bold text-foreground">1×24 jam</span> setelah verifikasi selesai.
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

"use client"

import * as React from "react"
import { CheckCircle2, Copy, Clock } from "lucide-react"
import { toast } from "sonner"
import type { PublicKelas } from "../types"
import { buildWhatsAppConfirmLink } from "../enrollment.utils"
import { IconWhatsApp } from "@/components/icons"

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
  formData,
  pendaftarId,
  adminPhone,
  isAccepted = false,
}: SuccessStepProps) {
  const waConfirmUrl = React.useMemo(
    () =>
      buildWhatsAppConfirmLink({
        adminPhone,
        kelas,
        formData,
        pendaftarId,
        isAccepted,
      }),
    [adminPhone, kelas, formData, pendaftarId, isAccepted]
  )
  // Fire client-side Meta Pixel Purchase event on Step 3 (Confirmation/Thank You page)
  React.useEffect(() => {
    if (typeof window === "undefined" || !pendaftarId) return

    // Prevent duplicate firing on page refresh within the same session
    const storageKey = `meta_purchase_fired_${pendaftarId}`
    if (sessionStorage.getItem(storageKey)) return

    const firePurchase = () => {
      const fbqFn = (window as Window & { fbq?: (...args: unknown[]) => void }).fbq
      if (typeof fbqFn === "function") {
        fbqFn(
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

      {/* Divider + Animated WhatsApp Confirmation & Responsive 1-Line Info */}
      <div className="pt-5 border-t border-border/50 flex flex-col items-center gap-3.5">
        <div className="relative inline-flex group">
          {/* Subtle ambient halo for gentle stationary focus */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-0.5 rounded-xl bg-emerald-500/15 blur-xs animate-pulse"
          />
          <a
            href={waConfirmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="relative overflow-hidden inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm hover:shadow-md active:translate-y-[1px] active:scale-[0.98] transition-all"
            data-testid="btn-wa-confirm-step3"
          >
            {/* Subtle stationary light sweep */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
            >
              <span className="absolute -top-[50%] -left-[50%] w-[200%] h-[200%] bg-[linear-gradient(120deg,transparent_30%,rgba(255,255,255,0.14)_48%,rgba(255,255,255,0.22)_52%,transparent_70%)] animate-card-light-sweep" />
            </span>

            <span className="relative flex items-center justify-center">
              <span className="absolute inline-flex h-full w-full rounded-full bg-white/30 animate-ping opacity-25" />
              <IconWhatsApp className="relative w-4 h-4 shrink-0 fill-current" />
            </span>
            <span className="relative">
              {isAccepted
                ? "Konfirmasi Pendaftaran via WhatsApp"
                : "Konfirmasi Pembayaran via WhatsApp"}
            </span>
          </a>
        </div>

        <div className="inline-flex items-center justify-center gap-1.5 text-muted-foreground max-w-full px-1">
          <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-emerald-500" />
          <p className="text-[clamp(9.5px,2.55vw,12px)] leading-none whitespace-nowrap tracking-tight sm:tracking-normal">
            {isAccepted
              ? "Kirim konfirmasi agar informasi jadwal segera diproses."
              : "Kirim konfirmasi agar verifikasi diproses lebih cepat."}
          </p>
        </div>
      </div>
    </div>
  )
}

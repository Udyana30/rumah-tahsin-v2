"use client"


import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Loader2,
  AlertCircle,
  GraduationCap,
  Calendar,
  Wallet,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { PublicKelas, EnrollmentStep, PendaftarStatus } from "./types"
import {
  formatJadwal,
  formatRupiahLocal,
} from "./enrollment.utils"
import { PamphletCarousel } from "./components/PamphletCarousel"
import { DynamicFormField } from "./components/DynamicFormField"
import { PaymentStep } from "./components/PaymentStep"
import { SuccessStep } from "./components/SuccessStep"

// ─── Stepper ──────────────────────────────────────────────────────────────

const STEPS = [
  { label: "Data Diri" },
  { label: "Pembayaran" },
  { label: "Selesai" },
]

function StepIndicator({
  current,
  pendaftarId,
  onSelectStep,
}: {
  current: EnrollmentStep
  pendaftarId: string | null
  onSelectStep?: (s: EnrollmentStep) => void
}) {
  return (
    <div className="flex items-center justify-center mb-8 gap-2">
      {STEPS.map((s, i) => {
        const stepNum = (i + 1) as EnrollmentStep
        const done = current > stepNum
        const active = current === stepNum
        const isClickable = pendaftarId ? true : stepNum <= current

        return (
          <React.Fragment key={i}>
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onSelectStep?.(stepNum)}
                className={cn(
                  "w-9 h-9 rounded-full flex items-center justify-center text-xs font-black transition-all",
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
                  "h-0.5 w-10 sm:w-16 rounded-full transition-all mb-4",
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

// ─── Main feature ─────────────────────────────────────────────────────────

interface EnrollmentFormFeatureProps {
  slug: string
  initialPid?: string | null
}

import { useUtmTracker } from "@/hooks/useUtmTracker"
import { MetaPixel } from "@/components/analytics/MetaPixel"

export function EnrollmentFormFeature({ slug, initialPid }: EnrollmentFormFeatureProps) {
  const router = useRouter()
  const utmParams = useUtmTracker()
  const [kelas, setKelas] = React.useState<PublicKelas | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [adminPhone, setAdminPhone] = React.useState("6285857831087")

  const [step, setStep] = React.useState<EnrollmentStep>(1)
  const [formData, setFormData] = React.useState<Record<string, unknown>>({})
  const [pendaftarId, setPendaftarId] = React.useState<string | null>(initialPid ?? null)
  const [buktiPath, setBuktiPath] = React.useState<string | null>(null)
  const [pendaftarStatus, setPendaftarStatus] = React.useState<PendaftarStatus | "">("")
  const [alasanTolak, setAlasanTolak] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  // Smart change tracking ref to avoid unnecessary API re-submissions
  const lastSubmittedFormDataRef = React.useRef<string>("")

  // ── Load class data + existing pendaftar ─────────────────────────────────

  React.useEffect(() => {
    const load = async () => {
      try {
        // 1. Fetch class detail (form schema, pamphlet, fees, bank accounts)
        const res = await fetch(`/api/registrations/public/daftar/${slug}`, {
          cache: "no-store",
          headers: { Pragma: "no-cache" },
        })
        if (!res.ok) {
          const d = await res.json()
          setError(d.detail ?? "Kelas tidak ditemukan atau tidak aktif")
          return
        }
        const data = await res.json()
        setKelas(data)

        // 2. If returning registrant, restore their form data & step
        if (initialPid) {
          try {
            const pRes = await fetch(`/api/registrations/public/pendaftar/${initialPid}`, {
              cache: "no-store",
              headers: { Pragma: "no-cache" },
            })
            if (pRes.ok) {
              const p = await pRes.json()
              const initialForm = p.formData ?? {}
              setFormData(initialForm)
              lastSubmittedFormDataRef.current = JSON.stringify(initialForm)
              setBuktiPath(p.buktiPath ?? null)
              setPendaftarStatus(p.status ?? "")
              setAlasanTolak(p.alasan_tolak ?? null)

              const s = p.status as PendaftarStatus
              if (
                s === "Menunggu_Verifikasi" ||
                s === "Disetujui" ||
                s === "Siswa_Aktif"
              ) {
                setStep(3)
              } else if (
                s === "Menunggu_Pembayaran" ||
                s === "Ditolak" ||
                s === "Revisi_Diperlukan"
              ) {
                setStep(2)
              }
            }
          } catch {
            toast.error("Data pendaftaran tidak ditemukan atau sudah kadaluarsa")
          }
        }
      } catch {
        setError("Gagal memuat data kelas. Periksa koneksi Anda.")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [slug, initialPid])

  // ── Load admin WhatsApp config ────────────────────────────────────────────
  React.useEffect(() => {
    fetch("/api/public/whatsapp-config")
      .then((r) => r.json())
      .then((d) => {
        if (d?.admin_phone) setAdminPhone(d.admin_phone)
      })
      .catch(() => {})
  }, [])

  // ── Step 1: Submit form ───────────────────────────────────────────────────
  const handleSubmitForm = async () => {
    if (!kelas) return

    // Client-side required field validation
    for (const field of kelas.formSchema ?? []) {
      const val = formData[field.id]
      const isEmpty =
        val === undefined ||
        val === null ||
        val === "" ||
        (Array.isArray(val) && val.length === 0)
      if (field.required && isEmpty) {
        toast.error(`Field "${field.label}" wajib diisi`)
        return
      }
    }

    const currentSerialized = JSON.stringify(formData)

    // SMART CHECK: If we already have a pendaftarId AND the formData hasn't changed at all,
    // don't send another HTTP request to backend! Just switch to Step 2 (Preview/Pembayaran).
    if (pendaftarId && currentSerialized === lastSubmittedFormDataRef.current) {
      setStep(2)
      return
    }

    setSubmitting(true)
    try {
      const url = pendaftarId
        ? `/api/registrations/public/daftar/${slug}?pendaftar_id=${pendaftarId}`
        : `/api/registrations/public/daftar/${slug}`
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formData, utmParams }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail ?? "Gagal mengirim data")

      setPendaftarId(data.id)
      lastSubmittedFormDataRef.current = currentSerialized
      setStep(2)
      router.replace(`/daftar/${slug}/${data.id}`)
      toast.success(pendaftarId ? "Perubahan data berhasil disimpan" : "Data berhasil dikirim, lanjutkan ke pembayaran")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim data")
    } finally {
      setSubmitting(false)
    }
  }

  // ── Step 2: Submit bukti (called by PaymentStep after upload) ─────────────
  const handleSubmitBukti = async (path: string) => {
    if (!pendaftarId) return
    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/registrations/public/daftar/${slug}/bukti/${pendaftarId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ buktiPath: path }),
        }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail ?? "Gagal mengirim bukti")
      setBuktiPath(path)
      setStep(3)
      toast.success("Bukti berhasil dikirim! Menunggu verifikasi admin.")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim bukti")
    } finally {
      setSubmitting(false)
    }
  }

  // ── Render states ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground font-medium">
            Memuat formulir pendaftaran…
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="bg-card border border-border rounded-2xl shadow-sm p-10 max-w-md text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-destructive/10 mx-auto flex items-center justify-center">
            <AlertCircle className="w-7 h-7 text-destructive" />
          </div>
          <h2 className="text-xl font-black text-foreground">Kelas Tidak Ditemukan</h2>
          <p className="text-sm text-muted-foreground">{error}</p>
          <a
            href="/daftar"
            className="inline-block text-sm text-primary font-semibold hover:underline"
          >
            Lihat Kelas Lain
          </a>
        </div>
      </div>
    )
  }

  if (!kelas) return null

  return (
    <div className="min-h-screen bg-background" data-testid="daftar-page">
      <MetaPixel />
      {/* ── Hero Banner — sidebar-inspired gradient ───────────────────── */}
      <div className="relative overflow-hidden text-white py-10">
        {/* Gradient layers matching sidebar */}
        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/95 via-rose-400/90 to-pink-500/95 dark:from-rose-900/90 dark:via-pink-950/85 dark:to-slate-900/90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/15 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
        <div className="absolute -top-12 -left-12 w-56 h-56 rounded-full bg-rose-300/30 dark:bg-rose-700/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 backdrop-blur-sm text-[11px] font-black uppercase tracking-widest text-white/90">
            <GraduationCap className="w-3 h-3" />
            Form Pendaftaran
          </span>
          <h1
            className="mt-3 text-2xl sm:text-3xl md:text-4xl font-black tracking-tight drop-shadow-sm"
            data-testid="kelas-nama"
          >
            {kelas.nama}
          </h1>
          {kelas.deskripsi && (
            <p className="mt-2 text-white/75 text-sm max-w-2xl leading-relaxed">
              {kelas.deskripsi}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2.5 text-xs">
            {kelas.jadwal?.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/20 backdrop-blur-sm font-semibold">
                <Calendar className="w-3 h-3" />
                {formatJadwal(kelas.jadwal)}
              </div>
            )}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/20 backdrop-blur-sm font-semibold">
              <Wallet className="w-3 h-3" />
              {formatRupiahLocal(kelas.biaya)} / bulan
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content ────────────────────────────────────────────────── */}
      <main className="max-w-3xl mx-auto px-3 sm:px-6 py-6 sm:py-10">
        <StepIndicator
          current={step}
          pendaftarId={pendaftarId}
          onSelectStep={(s) => setStep(s)}
        />

        {/* ── Step 1: Form ─────────────────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-6" data-testid="daftar-step-1">
            {/* Pamphlet carousel */}
            {kelas.gambarUrls?.length > 0 && (
              <PamphletCarousel images={kelas.gambarUrls} />
            )}

            {/* Instruction banner */}
            {kelas.instruksi && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong className="font-bold">Instruksi: </strong>
                {kelas.instruksi}
              </div>
            )}

            {/* Dynamic form */}
            <div className="bg-card border border-border/50 rounded-2xl shadow-sm p-5 sm:p-8 space-y-5">
              <h2 className="text-lg font-black text-foreground">
                Data Pendaftaran
              </h2>
              {(kelas.formSchema ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Form pendaftaran belum dibuat oleh admin.
                </p>
              ) : (
                (kelas.formSchema ?? []).map((field) => (
                  <DynamicFormField
                    key={field.id}
                    field={field}
                    value={formData[field.id]}
                    onChange={(v) =>
                      setFormData((prev) => ({ ...prev, [field.id]: v }))
                    }
                    disabled={submitting}
                  />
                ))
              )}

              <Button
                onClick={handleSubmitForm}
                disabled={submitting || (kelas.formSchema ?? []).length === 0}
                data-testid="btn-submit-form"
                className="w-full h-12 rounded-xl font-bold text-sm gap-2"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>Lanjut ke Pembayaran →</>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 2: Payment & Proof ───────────────────────────────────── */}
        {step === 2 && (
          <PaymentStep
            kelas={kelas}
            formData={formData}
            pendaftarId={pendaftarId}
            adminPhone={adminPhone}
            alasanTolak={alasanTolak}
            onSubmitBukti={handleSubmitBukti}
            onBack={() => setStep(1)}
            submitting={submitting}
          />
        )}

        {/* ── Step 3: Success ───────────────────────────────────────────── */}
        {step === 3 && (
          <SuccessStep
            kelas={kelas}
            formData={formData}
            pendaftarId={pendaftarId}
            adminPhone={adminPhone}
          />
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-border/50 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Rumah Tahsin Alfatih. All rights reserved.
      </footer>
    </div>
  )
}

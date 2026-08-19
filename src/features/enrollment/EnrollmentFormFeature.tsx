"use client"

import * as React from "react"
import { Loader2, AlertCircle, GraduationCap, Calendar, Wallet } from "lucide-react"
import { MetaPixel } from "@/components/analytics/MetaPixel"
import { formatJadwal, formatRupiahLocal } from "./enrollment.utils"
import { useEnrollmentState } from "./hooks/useEnrollmentState"
import { StepIndicator } from "./components/StepIndicator"
import { FormStep } from "./components/FormStep"
import { PaymentStep } from "./components/PaymentStep"
import { SuccessStep } from "./components/SuccessStep"
import { LoadingSpinner } from "@/components/loading-spinner"

interface EnrollmentFormFeatureProps {
  slug: string
  initialPid?: string | null
}

export function EnrollmentFormFeature({ slug, initialPid }: EnrollmentFormFeatureProps) {
  const {
    kelas,
    loading,
    error,
    adminPhone,
    step,
    setStep,
    formData,
    setFormData,
    pendaftarId,
    nomorPendaftaran,
    buktiPath,
    pendaftarStatus,
    alasanTolak,
    submitting,
    isAccepted,
    isFormSavedToDb,
    handleSubmitForm,
    handleSubmitBukti,
    resetEnrollmentData,
  } = useEnrollmentState({ slug, initialPid })

  // ── Render states ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner label="Memuat formulir pendaftaran..." size="lg" />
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

      {/* ── Hero Banner ─────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden text-white py-10">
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
          isFormSavedToDb={isFormSavedToDb}
          pendaftarStatus={pendaftarStatus}
          onSelectStep={(s) => setStep(s)}
        />

        {/* ── Step 1: Form Data Diri ────────────────────────────────────── */}
        {step === 1 && (
          <FormStep
            kelas={kelas}
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleSubmitForm}
            submitting={submitting}
            isAccepted={isAccepted}
            pendaftarId={pendaftarId}
          />
        )}

        {/* ── Step 2: Payment & Proof ───────────────────────────────────── */}
        {step === 2 && (
          <PaymentStep
            kelas={kelas}
            formData={formData}
            pendaftarId={pendaftarId}
            nomorPendaftaran={nomorPendaftaran}
            adminPhone={adminPhone}
            alasanTolak={alasanTolak}
            buktiPath={buktiPath}
            pendaftarStatus={pendaftarStatus}
            isAccepted={isAccepted}
            onSubmitBukti={handleSubmitBukti}
            onBack={() => setStep(1)}
            onResetData={resetEnrollmentData}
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
            isAccepted={isAccepted}
            pendaftarStatus={pendaftarStatus}
          />
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-border/50 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Rumah Tahsin Al Fatih. All rights reserved.
      </footer>
    </div>
  )
}

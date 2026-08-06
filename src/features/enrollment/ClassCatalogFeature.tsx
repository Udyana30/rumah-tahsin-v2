"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Loader2,
  BookOpen,
  GraduationCap,
  Calendar,
  Wallet,
  ArrowRight,
  AlertCircle,
  Users,
} from "lucide-react"
import { IconKelas } from "@/components/icons"
import type { PublicKelasCard } from "./types"
import { formatJadwal, formatRupiahLocal, resolveFileUrl } from "./enrollment.utils"

export function ClassCatalogFeature() {
  const router = useRouter()
  const [classes, setClasses] = React.useState<PublicKelasCard[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    fetch("/api/public/kelas")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setClasses(data)
        } else {
          setError("Gagal memuat data kelas")
        }
      })
      .catch(() => setError("Gagal memuat data kelas. Periksa koneksi Anda."))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-9 h-9 text-primary animate-spin" />
        <p className="text-sm text-muted-foreground font-medium">
          Memuat daftar kelas…
        </p>
      </div>
    )
  }

  return (
    <div
      className="min-h-screen bg-background flex flex-col"
      data-testid="daftar-kelas-page"
    >
      {/* ── Hero Banner — sidebar-inspired gradient ─────────────────────── */}
      <div className="relative overflow-hidden text-white py-16 px-4 sm:px-6">
        {/* Gradient layers matching sidebar aesthetic */}
        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/95 via-rose-400/90 to-pink-500/95 dark:from-rose-900/90 dark:via-pink-950/85 dark:to-slate-900/90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/15 to-transparent" />
        {/* Gloss highlight like sidebar */}
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
        {/* Decorative blobs */}
        <div className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-rose-300/30 dark:bg-rose-700/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-8 -right-8 w-56 h-56 rounded-full bg-pink-300/25 dark:bg-pink-800/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 backdrop-blur-sm text-xs font-black uppercase tracking-widest text-white/90">
            <GraduationCap className="w-3.5 h-3.5" />
            Pendaftaran Kelas Baru
          </span>
          <h1 className="mt-4 text-3xl md:text-4xl font-black tracking-tight leading-tight drop-shadow-sm">
            Pilih Kelas Tahsin Anda
          </h1>
          <p className="mt-3 text-white/75 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            Mulailah perjalanan belajar Al-Qur'an bersama guru-guru terbaik. Pilih
            program kelas yang paling sesuai untuk Anda atau putra-putri Anda.
          </p>
        </div>
      </div>

      {/* ── Class Grid ───────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Error state */}
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-6 flex items-center gap-4">
            <AlertCircle className="w-5 h-5 text-destructive shrink-0" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Empty state */}
        {!error && classes.length === 0 && (
          <div className="text-center py-20 bg-card border border-border/50 rounded-3xl max-w-xl mx-auto space-y-4 p-10">
            <BookOpen className="w-12 h-12 text-muted-foreground/40 mx-auto" />
            <h3 className="text-base font-black text-foreground">
              Belum Ada Kelas Aktif
            </h3>
            <p className="text-xs text-muted-foreground">
              Saat ini pendaftaran untuk kelas baru belum dibuka. Hubungi admin untuk informasi lebih lanjut.
            </p>
          </div>
        )}

        {/* Class grid */}
        {classes.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map((c) => {
              const imgSrc =
                resolveFileUrl(c.gambarUrls?.[0]) ??
                resolveFileUrl(c.bannerUrl)
              const jadwalLabel = formatJadwal(c.jadwal)

              return (
                <div
                  key={c.id}
                  onClick={() => router.push(`/daftar/${c.slug}`)}
                  data-testid={`card-kelas-${c.slug}`}
                  className={[
                    // Base — glassmorphic card
                    "group relative flex flex-col rounded-3xl overflow-hidden cursor-pointer select-none",
                    "bg-card/80 dark:bg-card/60",
                    "border border-white/25 dark:border-white/10",
                    // Skeuomorphic shadow: lifted resting state
                    "shadow-[0_4px_20px_rgba(0,0,0,0.08),0_1px_4px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35),0_1px_4px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)]",
                    // Hover — rise + glow
                    "hover:-translate-y-1.5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.14),0_4px_8px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.8)] dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.5),0_4px_8px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.08)]",
                    "hover:border-primary/30",
                    // Active — pressed
                    "active:translate-y-0 active:shadow-[0_2px_8px_rgba(0,0,0,0.10)] active:scale-[0.98]",
                    "transition-all duration-300 ease-out will-change-transform",
                  ].join(" ")}
                >
                  {/* ── Thumbnail ─────────────────────────────────────── */}
                  <div className="relative h-48 w-full shrink-0 overflow-hidden">
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={c.nama}
                        className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500 ease-out"
                      />
                    ) : (
                      /* Branded placeholder matching sidebar gradient — Icon only, no text */
                      <div className="absolute inset-0 bg-gradient-to-br from-rose-400/80 via-rose-300/70 to-pink-400/80 dark:from-rose-900/70 dark:via-pink-950/65 dark:to-slate-900/80 flex items-center justify-center">
                        <div className="w-16 h-16 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-md flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-white/30 transition-all duration-300">
                          <IconKelas className="w-8 h-8 text-white drop-shadow-md" strokeWidth={1.75} />
                        </div>
                      </div>
                    )}

                    {/* Top gradient scrim */}
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />

                    {/* Price badge — glassmorphic */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-xl bg-black/30 backdrop-blur-md border border-white/20 text-white text-[10px] font-black shadow-md">
                      <Wallet className="w-3 h-3 text-white/80" />
                      {formatRupiahLocal(c.biaya)}<span className="text-white/60 font-semibold">/bln</span>
                    </div>
                  </div>

                  {/* ── Content ───────────────────────────────────────── */}
                  <div className="flex-1 flex flex-col p-5 gap-4">
                    <div className="space-y-1.5">
                      <h3 className="font-black text-foreground text-base leading-snug group-hover:text-primary transition-colors duration-200">
                        {c.nama}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                        {c.deskripsi || "Tidak ada deskripsi tambahan untuk kelas ini."}
                      </p>
                    </div>

                    {/* Divider */}
                    <div className="h-px bg-border/50" />

                    {/* Meta row */}
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      {/* Schedule */}
                      {c.jadwal?.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/8 dark:bg-primary/12 border border-primary/20 text-primary font-bold max-w-[70%] truncate">
                          <Calendar className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{jadwalLabel}</span>
                        </span>
                      )}
                      {/* Capacity */}
                      {c.kapasitas && (
                        <span className="inline-flex items-center gap-1 text-muted-foreground font-semibold shrink-0">
                          <Users className="w-3 h-3" />
                          {c.siswa_count ?? 0}/{c.kapasitas}
                        </span>
                      )}
                    </div>

                    {/* CTA button — skeuomorphic design with text transition & saturation shift */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        router.push(`/daftar/${c.slug}`)
                      }}
                      data-testid={`btn-daftar-${c.slug}`}
                      className={[
                        "relative w-full h-11 rounded-2xl overflow-hidden flex items-center justify-center select-none cursor-pointer",
                        // Default state: slightly reduced saturation & muted opacity
                        "bg-gradient-to-b from-primary/85 to-primary/75 text-primary-foreground saturate-[0.85] opacity-95",
                        "shadow-[0_3px_8px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.25)]",
                        // Hover state: normal full saturation + bright glow
                        "hover:saturate-100 hover:opacity-100 hover:from-primary hover:to-primary/90",
                        "hover:shadow-[0_6px_18px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.35)]",
                        // Active state: pressed
                        "active:scale-[0.98] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.18)]",
                        "transition-all duration-300 ease-out",
                      ].join(" ")}
                    >
                      {/* Default state text: "Daftar" (smoothly fades out on hover) */}
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-black tracking-wide transition-all duration-300 opacity-100 group-hover:opacity-0 group-hover:-translate-y-1">
                        Daftar
                      </span>

                      {/* Hover state text: "Ayo Lanjutkan →" (smoothly fades in on hover) */}
                      <span className="flex items-center justify-center gap-1.5 text-xs font-black tracking-wide transition-all duration-300 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0">
                        Ayo Lanjutkan
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-300" />
                      </span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-border/50 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Rumah Tahsin Alfatih. All rights reserved.
      </footer>
    </div>
  )
}

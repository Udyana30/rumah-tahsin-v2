import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Users, Wallet, UserPlus, ArrowUpRight, FileCheck2, CheckCircle2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { formatRupiahShort } from "@/utils/currency-utils"
import { DashboardStats } from "../types"

interface CardProps {
  stats: DashboardStats
  selectedMonth: string
}

export function TotalSiswaCard({ stats, selectedMonth }: CardProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Card
      data-testid="metric-total-siswa"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative overflow-hidden h-full flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 border border-border/10 shadow-xs select-none"
    >
      {/* Fluid paint background scale transition */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 2.5, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -right-4 -top-4 w-36 h-36 rounded-full pointer-events-none -z-0 blur-xl bg-rose-500/10 dark:bg-rose-500/20"
          />
        )}
      </AnimatePresence>

      <CardHeader className="flex flex-row items-start justify-between pb-3 relative z-10">
        <div className="space-y-1">
          <CardDescription className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Total Siswa Aktif
          </CardDescription>
          <CardTitle className="text-3xl font-black text-foreground">
            {stats.totalSiswa.toLocaleString("id-ID")}
          </CardTitle>
        </div>
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 transition-transform duration-300 group-hover:scale-110">
          <Users className="w-5 h-5" />
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between space-y-4 pt-1 relative z-10">
        <div>
          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2.5 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-950/30">
            <ArrowUpRight className="w-3.5 h-3.5" />
            +{stats.siswaBaru} siswa {selectedMonth === "semua" ? "tahun ini" : "bulan ini"}
          </div>
        </div>

        <div className="pt-3 border-t border-border/10 space-y-3.5">
          {[
            { label: "Tahsin", value: stats.breakdown.tahsin, color: "bg-rose-500" },
            { label: "Lanjutan", value: stats.breakdown.lanjutan, color: "bg-amber-400" },
            { label: "Tahfidz", value: stats.breakdown.tahfidz, color: "bg-emerald-500" }
          ].map((cat) => {
            const pct = stats.totalSiswa ? (cat.value / stats.totalSiswa) * 100 : 0
            return (
              <div key={cat.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-bold">{cat.label}</span>
                  <span className="font-extrabold text-foreground">{cat.value}</span>
                </div>
                <div className="h-2 w-full bg-foreground/5 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${cat.color} rounded-full transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

export function PemasukanSppCard({ stats }: CardProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Card
      data-testid="metric-pemasukan-spp"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative overflow-hidden h-full flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 border border-border/10 shadow-xs select-none"
    >
      {/* Fluid paint background scale transition */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 2.5, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -right-4 -top-4 w-36 h-36 rounded-full pointer-events-none -z-0 blur-xl bg-pink-500/10 dark:bg-pink-500/20"
          />
        )}
      </AnimatePresence>

      <CardHeader className="flex flex-row items-start justify-between pb-3 relative z-10">
        <div className="space-y-1">
          <CardDescription className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Pemasukan SPP
          </CardDescription>
          <CardTitle className="text-3xl font-black text-foreground">
            {formatRupiahShort(stats.pemasukanSPP)}
          </CardTitle>
        </div>
        <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-500 shrink-0 transition-transform duration-300 group-hover:scale-110">
          <Wallet className="w-5 h-5" />
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between space-y-4 pt-1 relative z-10">
        <div className="text-[11px] text-muted-foreground font-semibold">
          dari target <span className="text-foreground font-extrabold">{formatRupiahShort(stats.targetSPP)}</span>
        </div>

        <div className="pt-3 border-t border-border/10 space-y-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground font-bold">Progres Target</span>
              <span className="font-extrabold text-primary">{Math.min(stats.persentaseSPP, 100)}%</span>
            </div>
            <div className="h-2 w-full bg-foreground/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-pink-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(stats.persentaseSPP, 100)}%` }}
              />
            </div>
          </div>

          <div className="flex justify-between items-center text-[11px] text-muted-foreground">
            <span>Belum Lunas:</span>
            <span className="font-extrabold text-destructive bg-destructive/10 px-2.5 py-0.5 rounded-full border border-destructive/20">
              {stats.belumBayar} siswa
            </span>
          </div>

          {/* Breakdown status persen per kelas / kategori */}
          <div className="pt-2 border-t border-border/10 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              <span>Status Pelunasan Per Kategori</span>
              {stats.belumBayar === 0 && (
                <span className="text-[9px] font-bold text-emerald-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  100% Lunas
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(stats.categoryStatus || [
                { label: "Tahsin", percentage: Math.min(stats.persentaseSPP, 100), is100: stats.belumBayar === 0 },
                { label: "Lanjutan", percentage: Math.min(stats.persentaseSPP, 100), is100: stats.belumBayar === 0 },
                { label: "Tahfidz", percentage: 100, is100: true }
              ]).map((cat) => (
                <div
                  key={cat.label}
                  className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full border transition-colors ${
                    cat.is100
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className="opacity-40">•</span>
                  <span>{cat.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

interface PendaftarBaruCardProps extends CardProps {
  isBendahara: boolean
}

export function PendaftarBaruCard({ stats, isBendahara }: PendaftarBaruCardProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Card
      data-testid="metric-pendaftar-baru"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative overflow-hidden h-full flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 border border-border/10 shadow-xs select-none"
    >
      {/* Fluid paint background scale transition */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 2.5, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -right-4 -top-4 w-36 h-36 rounded-full pointer-events-none -z-0 blur-xl bg-amber-500/10 dark:bg-amber-500/20"
          />
        )}
      </AnimatePresence>

      <CardHeader className="flex flex-row items-start justify-between pb-2 gap-2 relative z-10">
        <div className="space-y-1">
          <CardDescription className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Pendaftar Baru
          </CardDescription>
          <CardTitle className="text-2xl font-black text-foreground">
            {stats.pendaftarBaru}
            <span className="text-xs font-semibold text-muted-foreground ml-1">orang</span>
          </CardTitle>
        </div>

        {/* Badge top right */}
        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-2.5 py-1 rounded-full border border-amber-100 dark:border-amber-900/30 shrink-0">
          <UserPlus className="w-3 h-3 text-amber-500 shrink-0" />
          <span>Menunggu verifikasi / pembayaran</span>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 relative z-10">
        <div className="text-[11px] text-muted-foreground border-t border-border/10 pt-3 leading-relaxed">
          {isBendahara ? (
            <span>Akses modul <strong>Pendaftaran</strong> untuk mengulas setoran awal atau validasi berkas calon siswa baru.</span>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-[11px]">
                <span>Belum Masuk Kelompok / Kelas:</span>
                <span className="font-extrabold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                  {stats.pendaftarBelumKelompokTotal ?? 0} pendaftar
                </span>
              </div>

              {/* Breakdown status penempatan per kelas */}
              <div className="pt-2 border-t border-border/10 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <span>Belum Terdaftar Per Kelas</span>
                  {(stats.pendaftarBelumKelompokTotal ?? 0) === 0 && (
                    <span className="text-[9px] font-bold text-emerald-500 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Semua Terkelompokkan
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {stats.pendaftarBelumKelompokClasses && stats.pendaftarBelumKelompokClasses.length > 0 ? (
                    stats.pendaftarBelumKelompokClasses.map((item) => (
                      <div
                        key={item.kelasId}
                        className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                      >
                        <span>{item.kelasNama}</span>
                        <span className="opacity-40">•</span>
                        <span>{item.count} belum terdaftar</span>
                      </div>
                    ))
                  ) : (
                    <div className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>100% Pendaftar Sudah Ditempatkan</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function VerifikasiSppCard({ stats }: CardProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Card
      data-testid="metric-verifikasi-spp"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative overflow-hidden h-full flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 border border-border/10 shadow-xs select-none"
    >
      {/* Fluid paint background scale transition */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 2.5, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -right-4 -top-4 w-36 h-36 rounded-full pointer-events-none -z-0 blur-xl bg-cyan-500/10 dark:bg-cyan-500/20"
          />
        )}
      </AnimatePresence>

      <CardHeader className="flex flex-row items-start justify-between pb-2 gap-2 relative z-10">
        <div className="space-y-1">
          <CardDescription className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Verifikasi Pembayaran SPP
          </CardDescription>
          <CardTitle className="text-2xl font-black text-foreground">
            {stats.verifikasiSPP}
            <span className="text-xs font-semibold text-muted-foreground ml-1">orang</span>
          </CardTitle>
        </div>

        {/* Badge top right */}
        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/20 px-2.5 py-1 rounded-full border border-cyan-100 dark:border-cyan-900/30 shrink-0">
          <FileCheck2 className="w-3 h-3 text-cyan-500 shrink-0" />
          <span>Menunggu verifikasi SPP</span>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 relative z-10">
        <div className="text-[11px] text-muted-foreground border-t border-border/10 pt-3 leading-relaxed">
          Akses modul <strong>Keuangan</strong> untuk memvalidasi setoran SPP bulanan siswa.
        </div>
      </CardContent>
    </Card>
  )
}

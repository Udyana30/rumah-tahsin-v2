"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowUpRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StudentAvatar } from "@/components/student-avatar"
import { PendaftarTerbaru } from "../types"

interface RecentRegistrantsCardProps {
  data?: PendaftarTerbaru[]
}

const statusBadgeColor = (status: string) => {
  switch (status) {
    case "Siswa_Aktif":
    case "Disetujui":
      return "bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400"
    case "Menunggu_Verifikasi":
      return "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
    case "Follow_Up":
    case "Follow Up":
      return "bg-violet-500/10 border-violet-500/30 text-violet-700 dark:text-violet-400"
    case "Menunggu_Pembayaran":
      return "bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400"
    case "Revisi_Diperlukan":
      return "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
    case "Ditolak":
      return "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400"
    default:
      return "bg-slate-500/10 border-slate-500/30 text-slate-700 dark:text-slate-400"
  }
}

const getStatusDotColor = (status: string) => {
  switch (status) {
    case "Siswa_Aktif":
    case "Disetujui":
      return "bg-green-500"
    case "Menunggu_Verifikasi":
      return "bg-amber-500"
    case "Follow_Up":
    case "Follow Up":
      return "bg-violet-500"
    case "Menunggu_Pembayaran":
      return "bg-blue-500"
    case "Revisi_Diperlukan":
      return "bg-rose-500"
    case "Ditolak":
      return "bg-red-500"
    default:
      return "bg-slate-500"
  }
}

const getStatusLabel = (s: string) => {
  switch (s) {
    case "Disetujui":
      return "Disetujui"
    case "Menunggu_Verifikasi":
      return "Menunggu Verifikasi"
    case "Follow_Up":
    case "Follow Up":
      return "Follow Up"
    case "Menunggu_Pembayaran":
      return "Menunggu Pembayaran"
    case "Revisi_Diperlukan":
      return "Butuh Revisi"
    case "Ditolak":
      return "Ditolak"
    case "Siswa_Aktif":
      return "Siswa Aktif"
    default:
      return s.replace(/_/g, " ")
  }
}

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return "-"
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    })
  } catch {
    return "-"
  }
}

export function RecentRegistrantsCard({ data = [] }: RecentRegistrantsCardProps) {
  const router = useRouter()

  return (
    <Card data-testid="card-pendaftar-terbaru" className="h-full flex flex-col justify-between border border-border/10 shadow-xs select-none">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base font-black">10 Pendaftar Terbaru</CardTitle>
          <CardDescription className="text-[11px]">Daftar calon siswa terbaru yang masuk ke sistem</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild className="h-7 text-[10px] font-black rounded-full gap-1 border-border/50">
          <Link href="/registrants">
            <span>Lihat Semua</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="flex-1 space-y-2 pt-1">
        {data.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-muted-foreground text-xs font-medium space-y-1">
            <span>Belum ada data pendaftar baru</span>
          </div>
        ) : (
          <div className="divide-y divide-border/10">
            {data.slice(0, 10).map((p: any) => (
              <div
                key={p.id}
                onClick={() => router.push(`/registrants/${p.id}`)}
                className="py-2.5 flex items-center justify-between gap-3 first:pt-0 last:pb-0 hover:bg-rose-500/5 px-2.5 rounded-xl transition-all cursor-pointer group"
                title={`Lihat detail pendaftaran ${p.nama}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar nama={p.nama} size="sm" />
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-black text-foreground group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors truncate flex items-center gap-2">
                      <span>{p.nama}</span>
                      {p.utmSource && (
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground uppercase tracking-wider">
                          {p.utmSource}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className="font-semibold">{p.kelasNama}</span>
                      <span>•</span>
                      <span>{formatDate(p.tanggalDaftar)}</span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  <span className={`inline-flex items-center gap-1.5 text-[9px] font-bold py-0.5 px-2.5 rounded-full border ${statusBadgeColor(p.status)}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(p.status)}`} />
                    {getStatusLabel(p.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

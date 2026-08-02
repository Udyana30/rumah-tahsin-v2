import * as React from "react"
import { MessageCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { formatRupiah } from "@/utils/currency-utils"
import { openWhatsAppChat } from "@/utils/whatsapp-utils"
import { TunggakanSiswa, WhatsAppTemplateConfig } from "../types"

interface PemantauanSppTableProps {
  tunggakan: TunggakanSiswa[]
  waConfig: WhatsAppTemplateConfig | null
}

const kelasBadgeColor = (className: string) => {
  const k = className.toLowerCase()
  if (k.startsWith("tahsin")) return "bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-900/30"
  if (k.startsWith("tahfidz")) return "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30"
  return "bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/30"
}

export function PemantauanSppTable({ tunggakan, waConfig }: PemantauanSppTableProps) {
  const handleReminder = (s: TunggakanSiswa) => {
    const detailBulan = s.bulan_detail && s.bulan_detail.length > 0 ? s.bulan_detail.join(", ") : ""
    let template =
      waConfig?.templates?.reminder_simple ||
      "Assalamu'alaikum, mohon izin mengingatkan SPP atas nama {nama} ({kelas}) sebesar {nominal} untuk bulan {bulan} belum diselesaikan. Mohon untuk segera melakukan pembayaran. Terima kasih — Rumah Tahsin Al Fatih."

    template = template
      .replaceAll("{nama}", s.nama)
      .replaceAll("{kelas}", s.kelas)
      .replaceAll("{nominal}", formatRupiah(s.nominal))
      .replaceAll("{bulan}", detailBulan)

    openWhatsAppChat(s.whatsapp, template)
    toast.success(`Membuka WhatsApp untuk ${s.nama}`)
  }

  return (
    <Card data-testid="table-pemantauan-spp" className="overflow-hidden">
      <CardHeader className="pb-4 border-b border-border/10">
        <CardTitle className="text-base font-black">Pemantauan SPP</CardTitle>
        <CardDescription className="text-[11px]">
          Daftar siswa dengan total tunggakan SPP tertinggi
        </CardDescription>
      </CardHeader>
      <div className="overflow-x-auto w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-foreground/2 border-b border-border/10 text-muted-foreground text-[10px] font-black uppercase tracking-wider">
              <th className="px-6 py-3.5">NIS</th>
              <th className="px-6 py-3.5">Nama</th>
              <th className="px-6 py-3.5">Kelas</th>
              <th className="px-6 py-3.5">Tunggakan</th>
              <th className="px-6 py-3.5">Nominal</th>
              <th className="px-6 py-3.5">Detail Bulan</th>
              <th className="px-6 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/5">
            {tunggakan.map((s) => (
              <tr key={s.nis} className="hover:bg-foreground/2 transition-colors text-xs font-semibold text-foreground">
                <td className="px-6 py-4 font-mono text-[11px] text-muted-foreground">{s.nis}</td>
                <td className="px-6 py-4 font-bold text-foreground">{s.nama}</td>
                <td className="px-6 py-4">
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-black ${kelasBadgeColor(s.kelas)}`}>
                    {s.kelas}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-destructive/10 dark:bg-destructive/20 text-destructive dark:text-red-400 font-black border border-destructive/25 shadow-sm">
                    {s.tunggakan_count} Bulan
                  </span>
                </td>
                <td className="px-6 py-4 font-black text-rose-600 dark:text-rose-400">{formatRupiah(s.nominal)}</td>
                <td className="px-6 py-4 text-muted-foreground max-w-[200px] truncate" title={s.bulan_detail?.join(", ")}>
                  {s.bulan_detail?.join(", ") || "—"}
                </td>
                <td className="px-6 py-4 text-right">
                  <Button
                    data-testid={`btn-reminder-${s.nis}`}
                    onClick={() => handleReminder(s)}
                    variant="outline"
                    size="sm"
                    className="h-8 border-emerald-200 dark:border-emerald-900/40 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 hover:text-white dark:hover:bg-emerald-500 rounded-xl gap-1.5 text-xs font-bold transition-all"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Kirim WA
                  </Button>
                </td>
              </tr>
            ))}
            {tunggakan.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-muted-foreground">
                  Tidak ada tunggakan pembayaran.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

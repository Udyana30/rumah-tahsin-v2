"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { SppTableRow } from "./SppTableRow"
import { DetailTunggakanDialog } from "./DetailTunggakanDialog"
import { ArrearEntry, OverdueMonthItem, formatDynamicArrearMonthsWithYear } from "../../utils/spp-arrears"
import { Kelas, SppPerKelasRow } from "../../types"
import { TunggakanSiswa } from "@/features/dashboard/types"
import { INDO_MONTHS_SHORT, INDO_MONTHS_LONG, getMonthIndex } from "@/utils/date-utils"
import { openWhatsAppChat } from "@/utils/whatsapp-utils"
import { toast } from "sonner"

export interface TunggakanTableProps {
  arrears?: ArrearEntry[]
  rawTunggakanSiswa?: TunggakanSiswa[]
  selectedYear?: number
  kelasList?: Kelas[]
  waConfig?: any
  onRowClick?: (nis: string) => void
  emptyText?: string
  limit?: number
}

/**
 * Utility to convert Dashboard TunggakanSiswa[] into ArrearEntry[]
 */
export function convertTunggakanSiswaToArrearEntry(
  items: TunggakanSiswa[],
  fallbackYear: number
): ArrearEntry[] {
  return items.map((item) => {
    const overdueMonths: OverdueMonthItem[] = (item.bulan_detail || []).map((bStr) => {
      // bStr is usually formatted as "Agu 2025" or "Agustus 2025" or "Jul"
      const parts = bStr.trim().split(" ")
      let year = fallbackYear
      let monthIndex = 0

      if (parts.length >= 2) {
        const parsedYear = parseInt(parts[1], 10)
        if (!isNaN(parsedYear)) year = parsedYear
      }
      const mIdx = getMonthIndex(parts[0])
      if (mIdx >= 1 && mIdx <= 12) {
        monthIndex = mIdx - 1
      }
      return { year, monthIndex }
    })

    const mockRow: Partial<SppPerKelasRow> = {
      nis: item.nis,
      nama: item.nama,
      kelas: item.kelas,
      kelompok: item.kelompok || "",
      whatsapp: item.whatsapp,
      tanggalDaftar: null,
      status: "Aktif",
      pembayaran: [],
      riwayatKelas: [],
      riwayatStudi: [],
    }

    return {
      nis: item.nis,
      nama: item.nama,
      kelas: item.kelas,
      kelompok: item.kelompok || "",
      whatsapp: item.whatsapp,
      tanggalDaftar: null,
      overdueMonths,
      overdueMonthIndices: overdueMonths.map((o) => o.monthIndex),
      overdueMonthCount: item.tunggakan_count,
      estimatedNominal: item.nominal,
      row: mockRow as SppPerKelasRow,
    }
  })
}

export function TunggakanTable({
  arrears,
  rawTunggakanSiswa,
  selectedYear = new Date().getFullYear(),
  kelasList = [],
  waConfig,
  onRowClick,
  emptyText = "Tidak ada siswa yang menunggak SPP.",
  limit,
}: TunggakanTableProps) {
  const router = useRouter()
  const [selectedDetailEntry, setSelectedDetailEntry] = React.useState<ArrearEntry | null>(null)

  // Normalize data entries
  const normalizedEntries = React.useMemo(() => {
    if (arrears) {
      return limit ? arrears.slice(0, limit) : arrears
    }
    if (rawTunggakanSiswa) {
      const converted = convertTunggakanSiswaToArrearEntry(rawTunggakanSiswa, selectedYear)
      return limit ? converted.slice(0, limit) : converted
    }
    return []
  }, [arrears, rawTunggakanSiswa, selectedYear, limit])

  const handleRowClick = (nis: string) => {
    if (onRowClick) {
      onRowClick(nis)
    } else {
      router.push(`/payments/siswa/${nis}`)
    }
  }

  const handleDirectRemind = (entry: ArrearEntry) => {
    if (!entry.whatsapp) {
      toast.error(`Nomor WhatsApp untuk siswa ${entry.nama} tidak tersedia`)
      return
    }

    const monthStr = formatDynamicArrearMonthsWithYear(entry.overdueMonths, INDO_MONTHS_LONG)
    const formatRupiah = (val: number) => "Rp " + val.toLocaleString("id-ID")
    const portalUrl = typeof window !== "undefined" ? `${window.location.origin}/spp` : "/spp"

    let template =
      waConfig?.templates?.reminder_simple ||
      `Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan pengingat tagihan SPP yang belum diselesaikan:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Bulan Tunggakan SPP:*\n{bulan}\n\n*Total Tagihan: {nominal}* ({tunggakan_count} bulan)\n\nMohon untuk melakukan pembayaran dan mengunggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.`

    template = template
      .replaceAll("{nama}", entry.nama)
      .replaceAll("{nis}", entry.nis || "-")
      .replaceAll("{kelas}", entry.kelas || "-")
      .replaceAll("{kelompok}", entry.kelompok || "-")
      .replaceAll("{nominal}", formatRupiah(entry.estimatedNominal))
      .replaceAll("{bulan}", monthStr)
      .replaceAll("{tunggakan_count}", String(entry.overdueMonthCount || 0))
      .replaceAll("{portal_url}", portalUrl)

    openWhatsAppChat(entry.whatsapp, template)
    toast.success(`Membuka WhatsApp pengingat untuk ${entry.nama}`)
  }

  return (
    <>
      <div className="overflow-x-auto w-full">
        <table className="w-full min-w-[900px] border-collapse table-fixed">
          <thead>
            <tr className="bg-rose-500/10 dark:bg-rose-900/20 border-b border-rose-500/15">
              <th className="px-5 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-60 whitespace-nowrap">Siswa</th>
              <th className="px-3 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-36 whitespace-nowrap">Kelas</th>
              <th className="px-3 pr-8 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-44 whitespace-nowrap">Kelompok</th>
              <th className="px-3 py-3.5 text-center text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-36 whitespace-nowrap">Tunggakan</th>
              <th className="px-3 pr-6 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-64 max-w-[260px] whitespace-nowrap">Detail Bulan</th>
              <th className="px-3 py-3.5 text-left text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-40 whitespace-nowrap">Nominal</th>
              <th className="px-3 py-3.5 text-center text-[10px] font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 w-32 whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {normalizedEntries.map((entry) => (
              <SppTableRow
                key={entry.nis}
                mode="tunggakan"
                entry={entry}
                selectedYear={selectedYear}
                onClick={() => handleRowClick(entry.nis)}
                onRemind={() => handleDirectRemind(entry)}
                onDetailClick={(e) => setSelectedDetailEntry(e)}
              />
            ))}
            {normalizedEntries.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center text-sm text-muted-foreground">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Shared Detail Tunggakan Dialog */}
      <DetailTunggakanDialog
        entry={selectedDetailEntry}
        onClose={() => setSelectedDetailEntry(null)}
      />
    </>
  )
}

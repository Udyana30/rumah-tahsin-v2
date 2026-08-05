import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx"
import { toast } from "sonner"
import { ReportResponseData } from "../types"

export const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0
  }).format(val)
}

export function exportReportPDF(data: ReportResponseData, bulanAwal: string, bulanAkhir: string, tahun: number | "semua") {
  try {
    const doc = new jsPDF({ orientation: "landscape" })

    // Header Title
    doc.setFontSize(16)
    doc.setTextColor(225, 29, 72) // Rose 600
    doc.text("Laporan Keuangan SPP", 14, 18)

    doc.setFontSize(10)
    doc.setTextColor(100)
    const kelasLabel = !data.kelas || data.kelas === "semua" ? "Semua Kelas" : data.kelas
    const kelompokLabel = !data.kelompok || data.kelompok === "semua" ? "Semua Kelompok" : data.kelompok
    const periodLabel = `Kelas: ${kelasLabel} · Kelompok: ${kelompokLabel}`
    const yearStr = tahun === "semua" ? "Semua Tahun (s.d. Sekarang)" : String(tahun)
    doc.text(`Rumah Tahsin Al Fatih · Periode: ${bulanAwal} – ${bulanAkhir} ${yearStr} · ${periodLabel}`, 14, 25)

    const activeBulan = data.bulan || []
    let head: string[][] = []
    let body: (string | number)[][] = []

    // Totals per active month
    const totals: Record<string, number> = {}
    activeBulan.forEach((b) => {
      totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
    })
    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0)

    if (data.mode === "summary" || data.mode === "group_summary") {
      const label = data.mode === "group_summary" ? "Kelompok" : "Kelas"
      head = [[label, "Siswa", ...activeBulan, "Total"]]
      body = data.rows.map((r: any) => {
        const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        return [
          r.kelompok || r.kelas || "—",
          r.siswa || 0,
          ...activeBulan.map((b) => formatRupiah(r[b.toLowerCase()] || 0)),
          formatRupiah(total)
        ]
      })
      body.push([
        "TOTAL",
        data.rows.reduce((s, r: any) => s + (r.siswa || 0), 0),
        ...activeBulan.map((b) => formatRupiah(totals[b.toLowerCase()] || 0)),
        formatRupiah(grandTotal)
      ])
    } else {
      head = [["NIS", "Nama Siswa", "Kelas", "Kelompok", ...activeBulan, "Total"]]
      body = data.rows.map((r: any) => {
        const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        return [
          r.nis || "—",
          r.nama || "—",
          r.kelas || "—",
          r.kelompok || "—",
          ...activeBulan.map((b) => formatRupiah(r[b.toLowerCase()] || 0)),
          formatRupiah(total)
        ]
      })
      body.push([
        "TOTAL",
        `${data.rows.length} Siswa`,
        "",
        "",
        ...activeBulan.map((b) => formatRupiah(totals[b.toLowerCase()] || 0)),
        formatRupiah(grandTotal)
      ])
    }

    autoTable(doc, {
      startY: 32,
      head,
      body,
      headStyles: { fillColor: [225, 29, 72], textColor: 255, fontSize: 9, fontStyle: "bold" },
      bodyStyles: { fontSize: 8 },
      styles: { cellPadding: 2.5 },
      footStyles: { fillColor: [255, 240, 244], textColor: [136, 14, 79], fontStyle: "bold" }
    })

    doc.save(`Laporan-SPP-${bulanAwal}-${bulanAkhir}-${tahun}.pdf`)
    toast.success("Laporan PDF berhasil diunduh")
  } catch (e) {
    console.error(e)
    toast.error("Gagal generate PDF")
  }
}

export function exportReportExcel(data: ReportResponseData, bulanAwal: string, bulanAkhir: string, tahun: number | "semua") {
  try {
    const activeBulan = data.bulan || []
    const totals: Record<string, number> = {}
    activeBulan.forEach((b) => {
      totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
    })
    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0)

    let headers: string[] = []
    let rows: (string | number)[][] = []

    if (data.mode === "summary" || data.mode === "group_summary") {
      const label = data.mode === "group_summary" ? "Kelompok" : "Kelas"
      headers = [label, "Siswa", ...activeBulan, "Total"]
      rows = data.rows.map((r: any) => {
        const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        return [r.kelompok || r.kelas || "—", r.siswa || 0, ...activeBulan.map((b) => r[b.toLowerCase()] || 0), total]
      })
      rows.push([
        "TOTAL",
        data.rows.reduce((s, r: any) => s + (r.siswa || 0), 0),
        ...activeBulan.map((b) => totals[b.toLowerCase()] || 0),
        grandTotal
      ])
    } else {
      headers = ["NIS", "Nama Siswa", "Kelas", "Kelompok", ...activeBulan, "Total"]
      rows = data.rows.map((r: any) => {
        const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        return [
          r.nis || "—",
          r.nama || "—",
          r.kelas || "—",
          r.kelompok || "—",
          ...activeBulan.map((b) => r[b.toLowerCase()] || 0),
          total
        ]
      })
      rows.push([
        "TOTAL",
        `${data.rows.length} Siswa`,
        "",
        "",
        ...activeBulan.map((b) => totals[b.toLowerCase()] || 0),
        grandTotal
      ])
    }

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Laporan SPP")
    XLSX.writeFile(wb, `Laporan-SPP-${bulanAwal}-${bulanAkhir}-${tahun}.xlsx`)
    toast.success("Laporan Excel berhasil diunduh")
  } catch (e) {
    console.error(e)
    toast.error("Gagal generate Excel")
  }
}

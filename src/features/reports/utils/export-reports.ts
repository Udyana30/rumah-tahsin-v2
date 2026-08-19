import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx"
import { toast } from "sonner"
import { ReportResponseData } from "../types"

// Compact Rupiah currency formatter (e.g., 150000 -> "Rp 150.000", 0 -> "-")
export const formatRupiah = (val: number) => {
  if (val === 0 || !val) return "-"
  return `Rp ${val.toLocaleString("id-ID")}`
}

// Helper to generate clean, dynamic filenames based on active filter parameters
function generateReportFilename(
  data: ReportResponseData,
  bulanAwal: string,
  bulanAkhir: string,
  tahun: number | "semua",
  ext: "pdf" | "xlsx"
) {
  const sanitize = (str?: string) => (str || "").replace(/[^a-zA-Z0-9\-_]/g, "")
  const kelasStr = !data.kelas || data.kelas === "semua" ? "SemuaKelas" : sanitize(data.kelas)
  const kelompokStr = !data.kelompok || data.kelompok === "semua" ? "SemuaKelompok" : sanitize(data.kelompok)
  
  let periodeStr = ""
  if (tahun === "semua") {
    periodeStr = `SemuaTahun-2024-${new Date().getFullYear()}`
  } else {
    periodeStr = `${bulanAwal}-${bulanAkhir}-${tahun}`
  }

  return `Laporan-SPP-${kelasStr}-${kelompokStr}-${periodeStr}.${ext}`
}

// Convert WebP image to PNG Data URL to preserve aspect ratio without warping in jsPDF
async function loadPngFromWebp(url: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    return new Promise((resolve) => {
      const img = new Image()
      img.crossOrigin = "Anonymous"
      img.onload = () => {
        const canvas = document.createElement("canvas")
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext("2d")
        if (ctx) {
          ctx.drawImage(img, 0, 0)
          const pngDataUrl = canvas.toDataURL("image/png")
          resolve({ dataUrl: pngDataUrl, width: img.width, height: img.height })
        } else {
          resolve(null)
        }
      }
      img.onerror = () => resolve(null)
      img.src = url
    })
  } catch {
    return null
  }
}

export async function exportReportPDF(
  data: ReportResponseData,
  bulanAwal: string,
  bulanAkhir: string,
  tahun: number | "semua"
) {
  try {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
    const logoObj = await loadPngFromWebp("/RTA.webp")

    const printDate = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

    // ── 1. Header Section ──────────────────────────────────────────────────
    let currentY = 16

    // Judul Lembaga
    doc.setFont("helvetica", "bold")
    doc.setFontSize(15)
    doc.setTextColor(136, 19, 55) // Crimson #881337
    doc.text("RUMAH TAHSIN AL FATIH", 14, currentY)

    currentY += 5.5
    doc.setFont("helvetica", "bold")
    doc.setFontSize(11)
    doc.setTextColor(30, 41, 59) // Slate 800
    doc.text("LAPORAN REKAPITULASI KEUANGAN SPP", 14, currentY)

    // Parameter Summary Subtitle
    currentY += 5
    const kelasLabel = !data.kelas || data.kelas === "semua" ? "Semua Kelas" : data.kelas
    const kelompokLabel = !data.kelompok || data.kelompok === "semua" ? "Semua Kelompok" : data.kelompok
    const yearStr = tahun === "semua" ? `Semua Tahun (2024 s.d. ${new Date().getFullYear()})` : `Tahun ${tahun}`
    
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8.5)
    doc.setTextColor(71, 85, 105) // Slate 600
    doc.text(`Periode: ${bulanAwal} – ${bulanAkhir} (${yearStr}) · Kelas: ${kelasLabel} · Kelompok: ${kelompokLabel}`, 14, currentY)

    // Logo (Pojok Kanan Atas - Aspect Ratio Dijaga)
    if (logoObj) {
      const logoTargetHeight = 15
      const logoTargetWidth = logoTargetHeight * (logoObj.width / logoObj.height)
      const logoX = 283 - logoTargetWidth
      const logoY = 12
      doc.addImage(logoObj.dataUrl, "PNG", logoX, logoY, logoTargetWidth, logoTargetHeight)
    }

    // Header Line
    currentY += 5
    doc.setDrawColor(30, 41, 59)
    doc.setLineWidth(0.5)
    doc.line(14, currentY, 283, currentY)

    // ── 2. Table Construction (Dual-Tier RowSpan Matrix Table) ─────────────
    const activeBulan = data.bulan || []
    const isSplitNeeded = activeBulan.length > 6

    let head: any[] = []
    let body: any[] = []

    const labelHeader = data.mode === "detail" ? "Siswa / Entitas" : (data.mode === "group_summary" ? "Kelompok Belajar" : "Kategori Kelas")
    const countHeader = data.mode === "detail" ? "NIS" : "Jumlah Siswa"

    if (isSplitNeeded) {
      const halfIndex = Math.ceil(activeBulan.length / 2)
      const monthsHalf1 = activeBulan.slice(0, halfIndex)
      const monthsHalf2 = activeBulan.slice(halfIndex)

      // Dual-tier header with merged first two columns
      head = [
        [
          { content: labelHeader, rowSpan: 2, styles: { valign: "middle", halign: "left", fontStyle: "bold" } },
          { content: countHeader, rowSpan: 2, styles: { valign: "middle", halign: "center", fontStyle: "bold" } },
          ...monthsHalf1.map((m) => ({ content: m, styles: { halign: "center", fontStyle: "bold" } })),
          { content: "Subtotal I", styles: { halign: "right", fontStyle: "bold" } }
        ],
        [
          ...monthsHalf2.map((m) => ({ content: m, styles: { halign: "center", fontStyle: "bold" } })),
          { content: "Total Pemasukan", styles: { halign: "right", fontStyle: "bold" } }
        ]
      ]

      // Totals per active month
      const totals: Record<string, number> = {}
      activeBulan.forEach((b) => {
        totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
      })

      data.rows.forEach((r: any) => {
        const entityName = data.mode === "detail" ? (r.nama || "—") : (r.kelompok || r.kelas || "—")
        const entityCountOrNis = data.mode === "detail" ? (r.nis || "—") : (r.siswa || 0)

        const subtotal1 = monthsHalf1.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        const subtotal2 = monthsHalf2.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        const totalYear = subtotal1 + subtotal2

        // Top Tier Row (Months 1..6)
        const rowTop = [
          { content: entityName, rowSpan: 2, styles: { valign: "middle", fontStyle: "bold", halign: "left" } },
          { content: String(entityCountOrNis), rowSpan: 2, styles: { valign: "middle", halign: "center" } },
          ...monthsHalf1.map((b) => formatRupiah(r[b.toLowerCase()] || 0)),
          formatRupiah(subtotal1)
        ]

        // Bottom Tier Row (Months 7..12)
        const rowBottom = [
          ...monthsHalf2.map((b) => formatRupiah(r[b.toLowerCase()] || 0)),
          formatRupiah(totalYear)
        ]

        body.push(rowTop)
        body.push(rowBottom)
      })

      // Overall Totals Footer
      const totalStudents = data.rows.reduce((s, r: any) => s + (r.siswa || 1), 0)
      const grandSubtotal1 = monthsHalf1.reduce((s, b) => s + (totals[b.toLowerCase()] || 0), 0)
      const grandSubtotal2 = monthsHalf2.reduce((s, b) => s + (totals[b.toLowerCase()] || 0), 0)
      const grandTotalOverall = grandSubtotal1 + grandSubtotal2

      const footerTop = [
        { content: "TOTAL PERIODE", rowSpan: 2, styles: { valign: "middle", fontStyle: "bold", halign: "left" } },
        { content: String(totalStudents), rowSpan: 2, styles: { valign: "middle", halign: "center", fontStyle: "bold" } },
        ...monthsHalf1.map((b) => formatRupiah(totals[b.toLowerCase()] || 0)),
        formatRupiah(grandSubtotal1)
      ]

      const footerBottom = [
        ...monthsHalf2.map((b) => formatRupiah(totals[b.toLowerCase()] || 0)),
        formatRupiah(grandTotalOverall)
      ]

      body.push(footerTop)
      body.push(footerBottom)

      autoTable(doc, {
        startY: currentY + 5,
        head,
        body,
        theme: "grid",
        styles: {
          fontSize: 8,
          font: "helvetica",
          cellPadding: 2.2,
          overflow: "visible",
        },
        headStyles: {
          fillColor: [30, 41, 59], // Slate 800
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8.5,
          halign: "center",
        },
        columnStyles: {
          0: { cellWidth: 38, fontStyle: "bold", halign: "left" },
          1: { cellWidth: 16, halign: "center" },
          2: { cellWidth: 28, halign: "right" },
          3: { cellWidth: 28, halign: "right" },
          4: { cellWidth: 28, halign: "right" },
          5: { cellWidth: 28, halign: "right" },
          6: { cellWidth: 28, halign: "right" },
          7: { cellWidth: 28, halign: "right" },
          8: { cellWidth: 47, halign: "right", fontStyle: "bold" },
        },
        didParseCell: (dataCell) => {
          // Total Footer Row styling
          if (dataCell.section === "body" && dataCell.row.index >= body.length - 2) {
            dataCell.cell.styles.fillColor = [255, 241, 242] // #FFF1F2
            dataCell.cell.styles.textColor = [136, 19, 55]   // Crimson
            dataCell.cell.styles.fontStyle = "bold"
          }
        },
        margin: { left: 14, right: 14 },
      })
    } else {
      // Single-Tier Table for short month ranges (<= 6 months)
      head = [[labelHeader, countHeader, ...activeBulan, "Total Pemasukan"]]
      const totals: Record<string, number> = {}
      activeBulan.forEach((b) => {
        totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
      })
      const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0)

      body = data.rows.map((r: any) => {
        const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        return [
          data.mode === "detail" ? (r.nama || "—") : (r.kelompok || r.kelas || "—"),
          data.mode === "detail" ? (r.nis || "—") : (r.siswa || 0),
          ...activeBulan.map((b) => formatRupiah(r[b.toLowerCase()] || 0)),
          formatRupiah(total)
        ]
      })
      body.push([
        "TOTAL PERIODE",
        data.rows.reduce((s, r: any) => s + (r.siswa || 1), 0),
        ...activeBulan.map((b) => formatRupiah(totals[b.toLowerCase()] || 0)),
        formatRupiah(grandTotal)
      ])

      autoTable(doc, {
        startY: currentY + 5,
        head,
        body,
        theme: "striped",
        styles: {
          fontSize: 8.5,
          font: "helvetica",
          cellPadding: 2.5,
          overflow: "visible",
        },
        headStyles: {
          fillColor: [30, 41, 59],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 9,
          halign: "center",
        },
        columnStyles: {
          0: { fontStyle: "bold", halign: "left" },
          1: { halign: "center" },
          ...activeBulan.reduce((acc: any, _, i) => {
            acc[2 + i] = { halign: "right" }
            return acc
          }, {}),
        },
        didParseCell: (dataCell) => {
          const lastColIdx = head[0].length - 1
          if (dataCell.column.index === lastColIdx) {
            dataCell.cell.styles.halign = "right"
            dataCell.cell.styles.fontStyle = "bold"
          }
          if (dataCell.section === "body" && dataCell.row.index === body.length - 1) {
            dataCell.cell.styles.fillColor = [255, 241, 242]
            dataCell.cell.styles.textColor = [136, 19, 55]
            dataCell.cell.styles.fontStyle = "bold"
          }
        },
        margin: { left: 14, right: 14 },
      })
    }

    // Footer Info
    const totalPages = (doc as any).internal.getNumberOfPages()
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i)
      doc.setFontSize(7.5)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(148, 163, 184)
      doc.text(`SIM Rumah Tahsin Al Fatih · Waktu Ekspor: ${printDate}`, 14, 202)
      doc.text(`Halaman ${i} dari ${totalPages}`, 283, 202, { align: "right" })
    }

    const filename = generateReportFilename(data, bulanAwal, bulanAkhir, tahun, "pdf")
    doc.save(filename)
    toast.success(`Laporan PDF berhasil diunduh: ${filename}`)
  } catch (e) {
    console.error(e)
    toast.error("Gagal mengunduh berkas laporan PDF")
  }
}

export function exportReportExcel(
  data: ReportResponseData,
  bulanAwal: string,
  bulanAkhir: string,
  tahun: number | "semua"
) {
  try {
    const activeBulan = data.bulan || []
    const totals: Record<string, number> = {}
    activeBulan.forEach((b) => {
      totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
    })
    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0)

    const yearStr = tahun === "semua" ? `Semua Tahun (2024 s.d. ${new Date().getFullYear()})` : `Tahun ${tahun}`
    const kelasLabel = !data.kelas || data.kelas === "semua" ? "Semua Kelas" : data.kelas
    const kelompokLabel = !data.kelompok || data.kelompok === "semua" ? "Semua Kelompok" : data.kelompok

    // Header Title Banner Rows
    const sheetData: (string | number)[][] = [
      ["RUMAH TAHSIN AL FATIH"],
      ["LAPORAN REKAPITULASI KEUANGAN SPP"],
      [`Periode: ${bulanAwal} - ${bulanAkhir} (${yearStr}) | Kelas: ${kelasLabel} | Kelompok: ${kelompokLabel}`],
      [] // Blank separator row
    ]

    let headers: string[] = []
    let rows: (string | number)[][] = []

    if (data.mode === "summary" || data.mode === "group_summary") {
      const label = data.mode === "group_summary" ? "Kelompok Belajar" : "Kategori Kelas"
      headers = [label, "Jumlah Siswa", ...activeBulan, "Total Pemasukan"]
      rows = data.rows.map((r: any) => {
        const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
        return [r.kelompok || r.kelas || "—", r.siswa || 0, ...activeBulan.map((b) => r[b.toLowerCase()] || 0), total]
      })
      rows.push([
        "TOTAL PERIODE",
        data.rows.reduce((s, r: any) => s + (r.siswa || 0), 0),
        ...activeBulan.map((b) => totals[b.toLowerCase()] || 0),
        grandTotal
      ])
    } else {
      headers = ["NIS", "Nama Siswa", "Kelas", "Kelompok", ...activeBulan, "Total Pemasukan"]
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
        "TOTAL PERIODE",
        `${data.rows.length} Siswa`,
        "",
        "",
        ...activeBulan.map((b) => totals[b.toLowerCase()] || 0),
        grandTotal
      ])
    }

    sheetData.push(headers)
    sheetData.push(...rows)

    const ws = XLSX.utils.aoa_to_sheet(sheetData)

    // Calculate auto column widths so Excel columns never truncate text
    const colWidths = headers.map((_, colIdx) => {
      let maxLen = 12
      sheetData.forEach((row) => {
        const val = row[colIdx]
        if (val !== undefined && val !== null) {
          const strLen = String(val).length
          if (strLen > maxLen) maxLen = strLen
        }
      })
      return { wch: maxLen + 3 }
    })
    ws["!cols"] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Laporan SPP")

    const filename = generateReportFilename(data, bulanAwal, bulanAkhir, tahun, "xlsx")
    XLSX.writeFile(wb, filename)
    toast.success(`Laporan Excel berhasil diunduh: ${filename}`)
  } catch (e) {
    console.error(e)
    toast.error("Gagal mengunduh berkas laporan Excel")
  }
}

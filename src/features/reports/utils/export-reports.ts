import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx-js-style"
import { toast } from "sonner"
import { ReportResponseData } from "../types"

// Compact Rupiah currency formatter (e.g., 150000 -> "Rp 150.000", 0 -> "-")
export const formatRupiah = (val: number) => {
  if (val === 0 || !val) return "-"
  return `Rp ${val.toLocaleString("id-ID")}`
}

export interface MultiYearReportItem {
  tahun: number
  data: ReportResponseData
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

/**
 * Helper to render a single PDF table section onto current page
 */
function renderPdfPageContent(
  doc: jsPDF,
  data: ReportResponseData,
  bulanAwal: string,
  bulanAkhir: string,
  tahunLabel: string,
  logoObj: { dataUrl: string; width: number; height: number } | null,
  printDate: string
) {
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
  
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105) // Slate 600
  doc.text(`Periode: ${bulanAwal} – ${bulanAkhir} (${tahunLabel}) · Kelas: ${kelasLabel} · Kelompok: ${kelompokLabel}`, 14, currentY)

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

  // Table Construction
  const activeBulan = data.bulan || []
  const isSplitNeeded = activeBulan.length > 6

  let head: any[] = []
  let body: any[] = []

  const labelHeader = data.mode === "detail" ? "Siswa / Entitas" : (data.mode === "group_summary" ? "Kelompok Belajar" : "Kategori Kelas")
  const countHeader = data.mode === "detail" ? "NIS" : "Total\nSiswa"

  if (isSplitNeeded) {
    const halfIndex = Math.ceil(activeBulan.length / 2)
    const monthsHalf1 = activeBulan.slice(0, halfIndex)
    const monthsHalf2 = activeBulan.slice(halfIndex)

    head = [
      [
        { content: labelHeader, styles: { valign: "middle", halign: "left", fontStyle: "bold" } },
        { content: countHeader, styles: { valign: "middle", halign: "center", fontStyle: "bold" } },
        { content: "BULAN PEMBAYARAN", colSpan: monthsHalf1.length, styles: { halign: "center", fontStyle: "bold" } },
        { content: "Total Pemasukan", styles: { valign: "middle", halign: "right", fontStyle: "bold" } }
      ]
    ]

    const totals: Record<string, number> = {}
    activeBulan.forEach((b) => {
      totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
    })

    data.rows.forEach((r: any) => {
      const entityName = data.mode === "detail" ? (r.nama || "—") : (r.kelompok || r.kelas || "—")
      const entityCountOrNis = data.mode === "detail" ? (r.nis || "—") : (r.siswa || 0)
      const totalYear = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)

      const rowHeader1 = [
        { content: entityName, rowSpan: 4, styles: { valign: "middle", fontStyle: "bold", halign: "left" } },
        { content: String(entityCountOrNis), rowSpan: 4, styles: { valign: "middle", halign: "center" } },
        ...monthsHalf1.map((b) => ({
          content: b,
          styles: { fontStyle: "bold", halign: "center", fillColor: [241, 245, 249], textColor: [30, 41, 59] }
        })),
        {
          content: formatRupiah(totalYear),
          rowSpan: 4,
          styles: { valign: "middle", halign: "right", fontStyle: "bold", textColor: [136, 19, 55] }
        }
      ]

      const rowNominal1 = [
        ...monthsHalf1.map((b) => formatRupiah(r[b.toLowerCase()] || 0))
      ]

      const rowHeader2 = [
        ...monthsHalf2.map((b) => ({
          content: b,
          styles: { fontStyle: "bold", halign: "center", fillColor: [241, 245, 249], textColor: [30, 41, 59] }
        }))
      ]

      const rowNominal2 = [
        ...monthsHalf2.map((b) => formatRupiah(r[b.toLowerCase()] || 0))
      ]

      body.push(rowHeader1)
      body.push(rowNominal1)
      body.push(rowHeader2)
      body.push(rowNominal2)
    })

    const totalStudents = data.rows.reduce((s, r: any) => s + (r.siswa || 1), 0)
    const grandTotalOverall = Object.values(totals).reduce((s, v) => s + v, 0)

    const footerHeader1 = [
      { content: "TOTAL PERIODE", rowSpan: 4, styles: { valign: "middle", fontStyle: "bold", halign: "left" } },
      { content: String(totalStudents), rowSpan: 4, styles: { valign: "middle", halign: "center", fontStyle: "bold" } },
      ...monthsHalf1.map((b) => ({
        content: b,
        styles: { fontStyle: "bold", halign: "center", fillColor: [254, 205, 211], textColor: [136, 19, 55] }
      })),
      {
        content: formatRupiah(grandTotalOverall),
        rowSpan: 4,
        styles: { valign: "middle", halign: "right", fontStyle: "bold", textColor: [136, 19, 55] }
      }
    ]

    const footerNominal1 = [
      ...monthsHalf1.map((b) => formatRupiah(totals[b.toLowerCase()] || 0))
    ]

    const footerHeader2 = [
      ...monthsHalf2.map((b) => ({
        content: b,
        styles: { fontStyle: "bold", halign: "center", fillColor: [254, 205, 211], textColor: [136, 19, 55] }
      }))
    ]

    const footerNominal2 = [
      ...monthsHalf2.map((b) => formatRupiah(totals[b.toLowerCase()] || 0))
    ]

    body.push(footerHeader1)
    body.push(footerNominal1)
    body.push(footerHeader2)
    body.push(footerNominal2)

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
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8.5,
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: 38, fontStyle: "bold", halign: "left" },
        1: { cellWidth: 18, halign: "center" },
        2: { cellWidth: 28, halign: "right" },
        3: { cellWidth: 28, halign: "right" },
        4: { cellWidth: 28, halign: "right" },
        5: { cellWidth: 28, halign: "right" },
        6: { cellWidth: 28, halign: "right" },
        7: { cellWidth: 28, halign: "right" },
        8: { cellWidth: 45, halign: "right", fontStyle: "bold" },
      },
      didParseCell: (dataCell) => {
        if (dataCell.section === "body" && dataCell.row.index >= body.length - 4) {
          dataCell.cell.styles.fillColor = [255, 241, 242]
          dataCell.cell.styles.textColor = [136, 19, 55]
          dataCell.cell.styles.fontStyle = "bold"
        }
      },
      margin: { left: 14, right: 14 },
    })
  } else {
    head = [
      [
        { content: labelHeader, styles: { valign: "middle", halign: "left", fontStyle: "bold" } },
        { content: countHeader, styles: { valign: "middle", halign: "center", fontStyle: "bold" } },
        { content: "BULAN PEMBAYARAN", colSpan: activeBulan.length, styles: { halign: "center", fontStyle: "bold" } },
        { content: "Total Pemasukan", styles: { valign: "middle", halign: "right", fontStyle: "bold" } }
      ]
    ]

    const totals: Record<string, number> = {}
    activeBulan.forEach((b) => {
      totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
    })
    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0)

    data.rows.forEach((r: any) => {
      const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
      
      const rowHeader = [
        { content: data.mode === "detail" ? (r.nama || "—") : (r.kelompok || r.kelas || "—"), rowSpan: 2, styles: { valign: "middle", fontStyle: "bold" } },
        { content: String(data.mode === "detail" ? (r.nis || "—") : (r.siswa || 0)), rowSpan: 2, styles: { valign: "middle", halign: "center" } },
        ...activeBulan.map((b) => ({
          content: b,
          styles: { fontStyle: "bold", halign: "center", fillColor: [241, 245, 249], textColor: [30, 41, 59] }
        })),
        { content: formatRupiah(total), rowSpan: 2, styles: { valign: "middle", halign: "right", fontStyle: "bold", textColor: [136, 19, 55] } }
      ]

      const rowNominal = [
        ...activeBulan.map((b) => formatRupiah(r[b.toLowerCase()] || 0))
      ]

      body.push(rowHeader)
      body.push(rowNominal)
    })

    const footerHeader = [
      { content: "TOTAL PERIODE", rowSpan: 2, styles: { valign: "middle", fontStyle: "bold", halign: "left" } },
      { content: String(data.rows.reduce((s, r: any) => s + (r.siswa || 1), 0)), rowSpan: 2, styles: { valign: "middle", halign: "center", fontStyle: "bold" } },
      ...activeBulan.map((b) => ({
        content: b,
        styles: { fontStyle: "bold", halign: "center", fillColor: [254, 205, 211], textColor: [136, 19, 55] }
      })),
      { content: formatRupiah(grandTotal), rowSpan: 2, styles: { valign: "middle", halign: "right", fontStyle: "bold", textColor: [136, 19, 55] } }
    ]

    const footerNominal = [
      ...activeBulan.map((b) => formatRupiah(totals[b.toLowerCase()] || 0))
    ]

    body.push(footerHeader)
    body.push(footerNominal)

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
        if (dataCell.section === "body" && dataCell.row.index >= body.length - 2) {
          dataCell.cell.styles.fillColor = [255, 241, 242]
          dataCell.cell.styles.textColor = [136, 19, 55]
          dataCell.cell.styles.fontStyle = "bold"
        }
      },
      margin: { left: 14, right: 14 },
    })
  }
}

export async function exportReportPDF(
  data: ReportResponseData | MultiYearReportItem[],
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

    if (Array.isArray(data)) {
      // Multi-year PDF Export: Render separate tables per year on separate pages
      data.forEach((item, index) => {
        if (index > 0) {
          doc.addPage()
        }
        renderPdfPageContent(
          doc,
          item.data,
          "Jan",
          "Des",
          `Tahun ${item.tahun}`,
          logoObj,
          printDate
        )
      })
    } else {
      // Single Year PDF Export
      const yearLabel = tahun === "semua" ? `Semua Tahun (2024 s.d. ${new Date().getFullYear()})` : `Tahun ${tahun}`
      renderPdfPageContent(
        doc,
        data,
        bulanAwal,
        bulanAkhir,
        yearLabel,
        logoObj,
        printDate
      )
    }

    // Apply Page Numbers Footer across all pages
    const totalPages = (doc as any).internal.getNumberOfPages()
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i)
      doc.setFontSize(7.5)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(148, 163, 184)
      doc.text(`SIM Rumah Tahsin Al Fatih · Waktu Ekspor: ${printDate}`, 14, 202)
      doc.text(`Halaman ${i} dari ${totalPages}`, 283, 202, { align: "right" })
    }

    const firstData = Array.isArray(data) ? data[0].data : data
    const filename = generateReportFilename(firstData, bulanAwal, bulanAkhir, tahun, "pdf")
    doc.save(filename)
    toast.success(`Laporan PDF berhasil diunduh: ${filename}`)
  } catch (e) {
    console.error(e)
    toast.error("Gagal mengunduh berkas laporan PDF")
  }
}

/**
 * Helper to build a modern styled Excel worksheet matching design system (xlsx-js-style)
 */
function buildStyledExcelSheet(
  data: ReportResponseData,
  bulanAwal: string,
  bulanAkhir: string,
  tahunLabel: string
) {
  const activeBulan = data.bulan || []
  const totals: Record<string, number> = {}
  activeBulan.forEach((b) => {
    totals[b.toLowerCase()] = data.rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
  })
  const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0)

  const kelasLabel = !data.kelas || data.kelas === "semua" ? "Semua Kelas" : data.kelas
  const kelompokLabel = !data.kelompok || data.kelompok === "semua" ? "Semua Kelompok" : data.kelompok

  const labelHeader = data.mode === "detail" ? "Siswa / Entitas" : (data.mode === "group_summary" ? "Kelompok Belajar" : "Kategori Kelas")
  const countHeader = data.mode === "detail" ? "NIS" : "Total Siswa"

  const rows: any[][] = []
  const rowTypes: string[] = []

  // Row 0: Title Banner
  rows.push(["RUMAH TAHSIN AL FATIH"])
  rowTypes.push("title")

  // Row 1: Subtitle Banner
  rows.push(["LAPORAN REKAPITULASI KEUANGAN SPP"])
  rowTypes.push("subtitle")

  // Row 2: Parameter Description
  rows.push([`Periode: ${bulanAwal} - ${bulanAkhir} (${tahunLabel}) | Kelas: ${kelasLabel} | Kelompok: ${kelompokLabel}`])
  rowTypes.push("params")

  // Row 3: Blank separator
  rows.push([])
  rowTypes.push("empty")

  // Row 4: Table Header Row
  const tableHeaders = [labelHeader, countHeader, ...activeBulan, "Total Pemasukan"]
  rows.push(tableHeaders)
  rowTypes.push("header")

  // Data Rows
  data.rows.forEach((r: any) => {
    const total = activeBulan.reduce((s, b) => s + (r[b.toLowerCase()] || 0), 0)
    const entityName = data.mode === "detail" ? (r.nama || "—") : (r.kelompok || r.kelas || "—")
    const entityCountOrNis = data.mode === "detail" ? (r.nis || "—") : (r.siswa || 0)

    const rowData = [
      entityName,
      entityCountOrNis,
      ...activeBulan.map((b) => r[b.toLowerCase()] || 0),
      total
    ]
    rows.push(rowData)
    rowTypes.push("data")
  })

  // Total Footer Row
  const totalStudents = data.rows.reduce((s, r: any) => s + (r.siswa || 1), 0)
  const footerRow = [
    "TOTAL PERIODE",
    data.mode === "detail" ? `${data.rows.length} Siswa` : totalStudents,
    ...activeBulan.map((b) => totals[b.toLowerCase()] || 0),
    grandTotal
  ]
  rows.push(footerRow)
  rowTypes.push("footer")

  const worksheet = (XLSX as any).utils.aoa_to_sheet(rows)

  // Apply Cell Styles (xlsx-js-style)
  const range = (XLSX as any).utils.decode_range(worksheet["!ref"])
  for (let R = range.s.r; R <= range.e.r; ++R) {
    const rType = rowTypes[R]
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellRef = (XLSX as any).utils.encode_cell({ r: R, c: C })
      const cell = worksheet[cellRef]
      if (!cell) continue

      cell.s = { font: { name: "Segoe UI", sz: 10 } }

      if (rType === "title") {
        cell.s.font = { name: "Segoe UI", sz: 14, bold: true, color: { rgb: "881337" } }
      } else if (rType === "subtitle") {
        cell.s.font = { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "1E293B" } }
      } else if (rType === "params") {
        cell.s.font = { name: "Segoe UI", sz: 9, italic: true, color: { rgb: "475569" } }
      } else if (rType === "header") {
        cell.s.fill = { fgColor: { rgb: "1E293B" } } // Slate 800
        cell.s.font = { name: "Segoe UI", sz: 10, bold: true, color: { rgb: "FFFFFF" } }
        cell.s.alignment = { horizontal: C === 0 ? "left" : (C === 1 ? "center" : "right"), vertical: "center" }
      } else if (rType === "data") {
        if (C === 0) {
          cell.s.font = { name: "Segoe UI", sz: 10, bold: true }
        } else if (C === 1) {
          cell.s.alignment = { horizontal: "center" }
        } else {
          cell.s.alignment = { horizontal: "right" }
          if (typeof cell.v === "number") {
            cell.z = "Rp#,##0;[Red]-Rp#,##0;\"-\""
          }
        }
      } else if (rType === "footer") {
        cell.s.fill = { fgColor: { rgb: "FFF1F2" } } // Rose 100
        cell.s.font = { name: "Segoe UI", sz: 10, bold: true, color: { rgb: "881337" } }
        if (C === 0) {
          cell.s.alignment = { horizontal: "left" }
        } else if (C === 1) {
          cell.s.alignment = { horizontal: "center" }
        } else {
          cell.s.alignment = { horizontal: "right" }
          if (typeof cell.v === "number") {
            cell.z = "Rp#,##0;[Red]-Rp#,##0;\"-\""
          }
        }
      }
    }
  }

  // Calculate Auto Column Widths
  const colWidths = tableHeaders.map((_, colIdx) => {
    let maxLen = 14
    rows.forEach((row) => {
      const val = row[colIdx]
      if (val !== undefined && val !== null) {
        const strLen = String(val).length
        if (strLen > maxLen) maxLen = strLen
      }
    })
    return { wch: Math.min(maxLen + 4, 35) }
  })
  worksheet["!cols"] = colWidths

  return worksheet
}

export function exportReportExcel(
  data: ReportResponseData | MultiYearReportItem[],
  bulanAwal: string,
  bulanAkhir: string,
  tahun: number | "semua"
) {
  try {
    const wb = (XLSX as any).utils.book_new()

    if (Array.isArray(data)) {
      // Multi-year Excel Export: Generate 1 sheet per year (e.g. Sheet "Tahun 2024", "Tahun 2025", "Tahun 2026")
      const items = data as MultiYearReportItem[]
      items.forEach((item) => {
        const ws = buildStyledExcelSheet(item.data, "Jan", "Des", `Tahun ${item.tahun}`)
        ;(XLSX as any).utils.book_append_sheet(wb, ws, `Tahun ${item.tahun}`)
      })

      const filename = generateReportFilename(items[0].data, "Jan", "Des", "semua", "xlsx")
      ;(XLSX as any).writeFile(wb, filename)
      toast.success(`Laporan Excel multi-tahun berhasil diunduh (${items.length} sheet): ${filename}`)
    } else {
      // Single Year Excel Export
      const yearLabel = tahun === "semua" ? "Semua Tahun" : `Tahun ${tahun}`
      const ws = buildStyledExcelSheet(data, bulanAwal, bulanAkhir, yearLabel)
      const sheetName = tahun === "semua" ? "Laporan SPP" : `Tahun ${tahun}`
      ;(XLSX as any).utils.book_append_sheet(wb, ws, sheetName)

      const filename = generateReportFilename(data, bulanAwal, bulanAkhir, tahun, "xlsx")
      ;(XLSX as any).writeFile(wb, filename)
      toast.success(`Laporan Excel berhasil diunduh: ${filename}`)
    }
  } catch (e) {
    console.error(e)
    toast.error("Gagal mengunduh berkas laporan Excel")
  }
}

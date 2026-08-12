import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx-js-style"
import { Registrant, Kelas, PeriodePendaftaran } from "../types"

const getName = (r: Registrant) => {
  const fd = r.formData || {}
  return fd.nama || fd.nama_lengkap || fd.name || Object.values(fd)[0] || "—"
}

const getStatusLabel = (s: string) => {
  switch (s) {
    case "Disetujui": return "Disetujui"
    case "Menunggu_Verifikasi": return "Menunggu Verifikasi"
    case "Menunggu_Pembayaran": return "Menunggu Pembayaran"
    case "Revisi_Diperlukan": return "Butuh Revisi"
    case "Ditolak": return "Ditolak"
    case "Siswa_Aktif": return "Siswa Aktif"
    default: return s
  }
}

const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val)
}

const formatFieldValue = (val: any): string => {
  if (val === undefined || val === null || val === "") return "—"
  if (typeof val === "boolean") return val ? "Ya" : "Tidak"
  if (Array.isArray(val)) return val.join(", ")
  if (typeof val === "object") return JSON.stringify(val)
  return String(val)
}

// ── 1. Summary PDF Report (Potret - Ringkasan Data & Keuangan) ───────────
export function generatePDFBackground(
  printData: Registrant[], 
  periodes: PeriodePendaftaran[], 
  classes: Kelas[],
  printSelectedPeriodes: string[],
  printSelectedKelas: string[],
  activePeriodId: string
) {
  const doc = new jsPDF()

  doc.setProperties({
    title: "Laporan Pendaftaran Siswa Baru",
    subject: "Data Pendaftaran Siswa",
    author: "Rumah Tahsin Al Fatih",
    creator: "Rumah Tahsin Al Fatih System"
  })

  let grandTotalCount = 0
  let grandTotalCost = 0
  let isFirstPage = true
  let currentY = 48

  printSelectedPeriodes.forEach((pid) => {
    const periodObj = periodes.find(pr => pr.id === pid)
    const periodName = periodObj ? periodObj.nama : "Tanpa Periode"
    
    const periodCandidates = printData.filter(p => (p.periode_id || activePeriodId) === pid)
    if (periodCandidates.length === 0) return

    if (!isFirstPage) {
      doc.addPage()
    }
    isFirstPage = false

    // Draw Header
    doc.setFont("helvetica", "bold")
    doc.setFontSize(14)
    doc.setTextColor(15, 23, 42)
    doc.text("LAPORAN DATA PENDAFTARAN SISWA BARU", 105, 15, { align: "center" })
    
    doc.setFontSize(10)
    doc.setTextColor(71, 85, 105)
    doc.text("RUMAH TAHSIN AL FATIH", 105, 20.5, { align: "center" })
    
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(`Tanggal Cetak: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short' }).format(new Date())}`, 105, 25.5, { align: "center" })
    
    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.5)
    doc.line(15, 29, 195, 29)

    // Draw Period Header
    doc.setFillColor(248, 250, 252)
    doc.rect(15, 33, 180, 10, "F")
    doc.setDrawColor(190, 18, 60)
    doc.setLineWidth(1.2)
    doc.line(15, 33, 15, 43)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(10)
    doc.setTextColor(15, 23, 42)
    doc.text(`PERIODE: ${periodName.toUpperCase()}`, 20, 39)

    currentY = 48
    let periodTotalCount = 0
    let periodTotalCost = 0

    printSelectedKelas.forEach((cid) => {
      const classObj = classes.find(cl => cl.id === cid)
      const className = classObj ? classObj.nama : "Tanpa Kelas"
      
      const candidates = periodCandidates.filter(p => p.kelas_id === cid)
      if (candidates.length === 0) return

      const classTotalCost = candidates.reduce((acc, curr) => acc + (curr.biaya || 0), 0)
      periodTotalCount += candidates.length
      periodTotalCost += classTotalCost

      if (currentY > 240) {
        doc.addPage()
        currentY = 20
      }

      // Class Subheader
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9)
      doc.setTextColor(190, 18, 60)
      doc.text(`KELAS: ${className.toUpperCase()}`, 15, currentY)
      doc.setDrawColor(254, 205, 211)
      doc.setLineWidth(0.3)
      doc.line(15, currentY + 1.5, 195, currentY + 1.5)
      currentY += 5

      // Render Table
      const tableData = candidates.map(p => [
        p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id,
        getName(p),
        getStatusLabel(p.status),
        new Date(p.created_at).toLocaleDateString("id-ID"),
        formatRupiah(p.biaya)
      ])

      autoTable(doc, {
        startY: currentY,
        head: [["No. Pendaftaran", "Nama Pendaftar", "Status", "Tanggal Daftar", "Biaya"]],
        body: tableData,
        theme: "striped",
        styles: {
          fontSize: 8,
          font: "helvetica",
          cellPadding: 2,
        },
        headStyles: {
          fillColor: [71, 85, 105],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        columnStyles: {
          0: { cellWidth: 28 },
          1: { fontStyle: "bold" },
          2: { cellWidth: 35 },
          3: { cellWidth: 28 },
          4: { cellWidth: 28, halign: "right" }
        },
        margin: { left: 15, right: 15 }
      })

      currentY = (doc as any).lastAutoTable.finalY

      // Class Subtotal Row
      currentY += 4
      if (currentY > 265) {
        doc.addPage()
        currentY = 20
      }

      doc.setFillColor(248, 250, 252)
      doc.rect(15, currentY, 180, 6.5, "F")
      doc.setDrawColor(241, 245, 249)
      doc.setLineWidth(0.2)
      doc.rect(15, currentY, 180, 6.5, "S")

      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(71, 85, 105)
      doc.text(`Total Pendaftar Kelas: ${candidates.length}`, 18, currentY + 4.2)
      
      doc.setFont("helvetica", "bold")
      doc.setTextColor(15, 23, 42)
      doc.text(`Subtotal Biaya Kelas: ${formatRupiah(classTotalCost)}`, 192, currentY + 4.2, { align: "right" })

      currentY += 10
    })

    if (periodTotalCount === 0) return
    grandTotalCount += periodTotalCount
    grandTotalCost += periodTotalCost

    // Period Summary Card
    if (currentY > 240) {
      doc.addPage()
      currentY = 20
    }

    doc.setFillColor(255, 241, 242)
    doc.rect(15, currentY, 180, 9, "F")
    doc.setDrawColor(254, 228, 230)
    doc.setLineWidth(0.5)
    doc.rect(15, currentY, 180, 9, "S")

    doc.setFont("helvetica", "bold")
    doc.setFontSize(8.5)
    doc.setTextColor(159, 18, 57)
    doc.text(`RINGKASAN TOTAL PERIODE - ${periodName.toUpperCase()}`, 18, currentY + 5.5)
    
    doc.setFontSize(8.5)
    doc.text(`Total Pendaftar: ${periodTotalCount}  |  Total Biaya: ${formatRupiah(periodTotalCost)}`, 192, currentY + 5.5, { align: "right" })
    
    currentY += 18
  })

  if (grandTotalCount === 0) {
    throw new Error("Tidak ada data pendaftaran yang cocok")
  }

  // Grand Summary Card
  if (currentY > 235) {
    doc.addPage()
    currentY = 20
  }

  doc.setFillColor(241, 245, 249)
  doc.rect(15, currentY, 180, 12, "F")
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.6)
  doc.rect(15, currentY, 180, 12, "S")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(9)
  doc.setTextColor(15, 23, 42)
  doc.text("RINGKASAN KESELURUHAN LAPORAN (GRAND TOTAL)", 18, currentY + 7.5)

  doc.setFontSize(9)
  doc.setTextColor(190, 18, 60)
  doc.text(`Total Pendaftar: ${grandTotalCount}  |  Total Biaya: ${formatRupiah(grandTotalCost)}`, 192, currentY + 7.5, { align: "right" })

  currentY += 20

  // Signature Section
  if (currentY > 240) {
    doc.addPage()
    currentY = 20
  }

  const dateStr = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date())
  
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105)
  doc.text(`Jakarta, ${dateStr}`, 155, currentY, { align: "center" })
  doc.text("Administrator Lembaga,", 155, currentY + 4.5, { align: "center" })

  currentY += 22
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text("Ustadz Admin", 155, currentY, { align: "center" })
  doc.line(135, currentY + 1, 175, currentY + 1)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(7.5)
  doc.setTextColor(100, 116, 139)
  doc.text("NIP. RT-2018-0001", 155, currentY + 5, { align: "center" })

  doc.save(`Laporan_Pendaftaran_Ringkasan_${new Date().toISOString().slice(0, 10)}.pdf`)
}

// ── 2. Summary Excel Report (Ringkasan Data & Keuangan) ────────────────────
export function generateExcelBackground(
  printData: Registrant[],
  periodes: PeriodePendaftaran[],
  classes: Kelas[],
  printSelectedPeriodes: string[],
  printSelectedKelas: string[],
  activePeriodId: string
) {
  const rows: any[][] = []
  const rowStyles: string[] = []

  rows.push(["LAPORAN PENDAFTARAN SISWA BARU - RUMAH TAHSIN AL FATIH"])
  rowStyles.push("title")

  rows.push([`Tanggal Cetak: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date())}`])
  rowStyles.push("subtitle")

  rows.push([])
  rowStyles.push("empty")

  let grandTotalCount = 0
  let grandTotalCost = 0

  printSelectedPeriodes.forEach((pid) => {
    const periodObj = periodes.find(pr => pr.id === pid)
    const periodName = periodObj ? periodObj.nama : "Tanpa Periode"
    
    const periodCandidates = printData.filter(p => (p.periode_id || activePeriodId) === pid)
    if (periodCandidates.length === 0) return

    rows.push([`PERIODE: ${periodName.toUpperCase()}`])
    rowStyles.push("period-header")

    rows.push([])
    rowStyles.push("empty")

    let periodTotalCount = 0
    let periodTotalCost = 0

    printSelectedKelas.forEach((cid) => {
      const classObj = classes.find(cl => cl.id === cid)
      const className = classObj ? classObj.nama : "Tanpa Kelas"
      
      const candidates = periodCandidates.filter(p => p.kelas_id === cid)
      if (candidates.length === 0) return

      const classTotalCost = candidates.reduce((acc, curr) => acc + (curr.biaya || 0), 0)
      periodTotalCount += candidates.length
      periodTotalCost += classTotalCost

      rows.push([`Kelas: ${className}`])
      rowStyles.push("class-header")

      rows.push(["No. Pendaftaran", "Nama Pendaftar", "Status", "Tanggal Daftar", "Biaya"])
      rowStyles.push("table-header")

      candidates.forEach(p => {
        rows.push([
          p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id,
          getName(p),
          getStatusLabel(p.status),
          new Date(p.created_at).toLocaleDateString("id-ID"),
          p.biaya || 0
        ])
        rowStyles.push("data")
      })

      rows.push(["TOTAL PENDAFTAR KELAS", candidates.length, "", "TOTAL BIAYA KELAS", classTotalCost])
      rowStyles.push("class-subtotal")

      rows.push([])
      rowStyles.push("empty")
    })

    grandTotalCount += periodTotalCount
    grandTotalCost += periodTotalCost

    rows.push([`RINGKASAN TOTAL PERIODE - ${periodName.toUpperCase()}`])
    rowStyles.push("period-subtotal-header")

    rows.push(["Total Pendaftar Periode", periodTotalCount, "", "Total Biaya Periode", periodTotalCost])
    rowStyles.push("period-subtotal")

    rows.push([])
    rowStyles.push("empty")
  })

  if (grandTotalCount === 0) {
    throw new Error("Tidak ada data pendaftaran yang cocok")
  }

  rows.push(["RINGKASAN KESELURUHAN LAPORAN (GRAND TOTAL)"])
  rowStyles.push("grand-total-header")

  rows.push(["Total Seluruh Pendaftar", grandTotalCount, "", "Total Seluruh Biaya", grandTotalCost])
  rowStyles.push("grand-total")

  const worksheet = (XLSX as any).utils.aoa_to_sheet(rows)

  // Apply styles and alignments dynamically
  const range = (XLSX as any).utils.decode_range(worksheet["!ref"])
  for (let R = range.s.r; R <= range.e.r; ++R) {
    const rType = rowStyles[R]
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellRef = (XLSX as any).utils.encode_cell({ r: R, c: C })
      const cell = worksheet[cellRef]
      if (!cell) continue

      cell.s = {}
      cell.s.font = { name: "Segoe UI", sz: 10 }

      if (cell.t === "n" && cell.v > 1000) {
        cell.z = "Rp#,##0"
      }

      if (rType === "title") {
        cell.s.font = { name: "Segoe UI", sz: 14, bold: true, color: { rgb: "880E4F" } }
      } else if (rType === "subtitle") {
        cell.s.font = { name: "Segoe UI", sz: 9, italic: true, color: { rgb: "64748B" } }
      } else if (rType === "period-header") {
        cell.s.fill = { fgColor: { rgb: "F1F5F9" } }
        cell.s.font = { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "0F172A" } }
        cell.s.border = {
          left: { style: "medium", color: { rgb: "BE123C" } },
          top: { style: "thin", color: { rgb: "E2E8F0" } },
          bottom: { style: "thin", color: { rgb: "E2E8F0" } },
          right: { style: "thin", color: { rgb: "E2E8F0" } }
        }
      } else if (rType === "class-header") {
        cell.s.font = { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "BE123C" } }
      } else if (rType === "table-header") {
        cell.s.fill = { fgColor: { rgb: "475569" } }
        cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "FFFFFF" } }
        cell.s.alignment = { vertical: "center" }
        cell.s.border = {
          top: { style: "thin", color: { rgb: "334155" } },
          bottom: { style: "thin", color: { rgb: "334155" } },
          left: { style: "thin", color: { rgb: "475569" } },
          right: { style: "thin", color: { rgb: "475569" } }
        }
      } else if (rType === "data") {
        cell.s.border = {
          bottom: { style: "thin", color: { rgb: "F1F5F9" } },
          left: { style: "thin", color: { rgb: "F1F5F9" } },
          right: { style: "thin", color: { rgb: "F1F5F9" } }
        }
        if (C === 0) {
          cell.s.font = { name: "Consolas", sz: 9 }
        }
        if (C === 4) {
          cell.s.alignment = { horizontal: "right" }
        }
      } else if (rType === "class-subtotal") {
        cell.s.fill = { fgColor: { rgb: "F8FAFC" } }
        cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "475569" } }
        cell.s.border = {
          top: { style: "thin", color: { rgb: "CBD5E1" } },
          bottom: { style: "thin", color: { rgb: "CBD5E1" } }
        }
        if (C === 4) {
          cell.s.alignment = { horizontal: "right" }
        }
      } else if (rType === "period-subtotal-header") {
        cell.s.font = { name: "Segoe UI", sz: 10, bold: true, color: { rgb: "9F1239" } }
      } else if (rType === "period-subtotal") {
        cell.s.fill = { fgColor: { rgb: "FFF1F2" } }
        cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "9F1239" } }
        cell.s.border = {
          top: { style: "thin", color: { rgb: "FDA4AF" } },
          bottom: { style: "thin", color: { rgb: "FDA4AF" } }
        }
        if (C === 4) {
          cell.s.alignment = { horizontal: "right" }
        }
      } else if (rType === "grand-total-header") {
        cell.s.font = { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "0F172A" } }
      } else if (rType === "grand-total") {
        cell.s.fill = { fgColor: { rgb: "E2E8F0" } }
        cell.s.font = { name: "Segoe UI", sz: 10, bold: true, color: { rgb: "0F172A" } }
        cell.s.border = {
          top: { style: "medium", color: { rgb: "94A3B8" } },
          bottom: { style: "medium", color: { rgb: "94A3B8" } }
        }
        if (C === 4) {
          cell.s.alignment = { horizontal: "right" }
        }
      }
    }
  }

  const workbook = (XLSX as any).utils.book_new();
  (XLSX as any).utils.book_append_sheet(workbook, worksheet, "Laporan Ringkasan");

  worksheet["!cols"] = [
    { wch: 22 },
    { wch: 30 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 }
  ];

  (XLSX as any).writeFile(workbook, `Laporan_Pendaftaran_Ringkasan_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

// ── 3. Detailed PDF Report (Landscape - Form Input Dinamis per Kelas) ──────
export function generateDetailedPDFReport(
  printData: Registrant[], 
  periodes: PeriodePendaftaran[], 
  classes: Kelas[],
  printSelectedPeriodes: string[],
  printSelectedKelas: string[],
  activePeriodId: string
) {
  // Use Landscape mode for dynamic form fields
  const doc = new jsPDF({ orientation: "landscape" })

  doc.setProperties({
    title: "Laporan Detail Formulir Pendaftaran",
    subject: "Data Detail Input Form Pendaftar",
    author: "Rumah Tahsin Al Fatih",
    creator: "Rumah Tahsin Al Fatih System"
  })

  let grandTotalCount = 0
  let isFirstPage = true
  let currentY = 48

  printSelectedPeriodes.forEach((pid) => {
    const periodObj = periodes.find(pr => pr.id === pid)
    const periodName = periodObj ? periodObj.nama : "Tanpa Periode"
    
    const periodCandidates = printData.filter(p => (p.periode_id || activePeriodId) === pid)
    if (periodCandidates.length === 0) return

    if (!isFirstPage) {
      doc.addPage()
    }
    isFirstPage = false

    // Draw Header
    doc.setFont("helvetica", "bold")
    doc.setFontSize(14)
    doc.setTextColor(15, 23, 42)
    doc.text("LAPORAN DETAIL FORMULIR PENDAFTARAN SISWA", 148.5, 15, { align: "center" })
    
    doc.setFontSize(10)
    doc.setTextColor(71, 85, 105)
    doc.text("RUMAH TAHSIN AL FATIH", 148.5, 20.5, { align: "center" })
    
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(`Tanggal Cetak: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short' }).format(new Date())}`, 148.5, 25.5, { align: "center" })
    
    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.5)
    doc.line(15, 29, 282, 29)

    // Draw Period Header
    doc.setFillColor(248, 250, 252)
    doc.rect(15, 33, 267, 10, "F")
    doc.setDrawColor(190, 18, 60)
    doc.setLineWidth(1.2)
    doc.line(15, 33, 15, 43)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(10)
    doc.setTextColor(15, 23, 42)
    doc.text(`PERIODE: ${periodName.toUpperCase()}`, 20, 39)

    currentY = 48

    printSelectedKelas.forEach((cid) => {
      const classObj = classes.find(cl => cl.id === cid)
      const className = classObj ? classObj.nama : "Tanpa Kelas"
      
      const candidates = periodCandidates.filter(p => p.kelas_id === cid)
      if (candidates.length === 0) return
      grandTotalCount += candidates.length

      if (currentY > 175) {
        doc.addPage()
        currentY = 20
      }

      // Extract dynamic form fields for this class
      const formFields: Array<{ id: string; label: string }> = []
      if (classObj?.formSchema && Array.isArray(classObj.formSchema)) {
        classObj.formSchema.forEach((f: any) => {
          if (f && f.id && f.label) {
            formFields.push({ id: f.id, label: f.label })
          }
        })
      }

      // Class Subheader
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9.5)
      doc.setTextColor(190, 18, 60)
      doc.text(`KELAS: ${className.toUpperCase()}`, 15, currentY)
      doc.setDrawColor(254, 205, 211)
      doc.setLineWidth(0.3)
      doc.line(15, currentY + 1.5, 282, currentY + 1.5)
      currentY += 5

      // Construct dynamic columns
      const headers = [
        "No. Pendaftaran",
        "Nama Pendaftar",
        ...formFields.map(f => f.label),
        "Status",
        "Tgl Daftar"
      ]

      const tableData = candidates.map(p => {
        const rowData = [
          p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id,
          getName(p)
        ]

        // Extract custom form field values
        formFields.forEach(f => {
          const rawVal = (p.formData || {})[f.id]
          rowData.push(formatFieldValue(rawVal))
        })

        rowData.push(getStatusLabel(p.status))
        rowData.push(new Date(p.created_at).toLocaleDateString("id-ID"))
        return rowData
      })

      autoTable(doc, {
        startY: currentY,
        head: [headers],
        body: tableData,
        theme: "striped",
        styles: {
          fontSize: 7.5,
          font: "helvetica",
          cellPadding: 2,
          overflow: "linebreak"
        },
        headStyles: {
          fillColor: [71, 85, 105],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        margin: { left: 15, right: 15 }
      })

      currentY = (doc as any).lastAutoTable.finalY + 10
    })
  })

  if (grandTotalCount === 0) {
    throw new Error("Tidak ada data pendaftaran yang cocok untuk dicetak")
  }

  doc.save(`Laporan_Detail_Formulir_${new Date().toISOString().slice(0, 10)}.pdf`)
}

// ── 4. Detailed Excel Report (Multi-Sheet per Kelas dengan Form Input Dinamis) ──
export function generateDetailedExcelReport(
  printData: Registrant[],
  periodes: PeriodePendaftaran[],
  classes: Kelas[],
  printSelectedPeriodes: string[],
  printSelectedKelas: string[],
  activePeriodId: string
) {
  const workbook = (XLSX as any).utils.book_new()
  let hasCreatedSheets = false

  printSelectedKelas.forEach((cid) => {
    const classObj = classes.find(cl => cl.id === cid)
    const className = classObj ? classObj.nama : "Tanpa Kelas"

    const candidates = printData.filter(p => {
      const pId = p.periode_id || activePeriodId
      return printSelectedPeriodes.includes(pId) && p.kelas_id === cid
    })

    if (candidates.length === 0) return

    // Extract dynamic form fields for this class
    const formFields: Array<{ id: string; label: string }> = []
    if (classObj?.formSchema && Array.isArray(classObj.formSchema)) {
      classObj.formSchema.forEach((f: any) => {
        if (f && f.id && f.label) {
          formFields.push({ id: f.id, label: f.label })
        }
      })
    }

    const rows: any[][] = []
    const rowStyles: string[] = []

    rows.push([`LAPORAN DETAIL FORMULIR PENDAFTARAN - KELAS: ${className.toUpperCase()}`])
    rowStyles.push("title")

    rows.push([`Tanggal Cetak: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date())}`])
    rowStyles.push("subtitle")

    rows.push([])
    rowStyles.push("empty")

    // Dynamic headers
    const headers = [
      "No. Pendaftaran",
      "Nama Pendaftar",
      ...formFields.map(f => f.label),
      "Status",
      "Tanggal Daftar",
      "Biaya"
    ]
    rows.push(headers)
    rowStyles.push("table-header")

    candidates.forEach(p => {
      const rowData = [
        p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id,
        getName(p)
      ]

      formFields.forEach(f => {
        const rawVal = (p.formData || {})[f.id]
        rowData.push(formatFieldValue(rawVal))
      })

      rowData.push(getStatusLabel(p.status))
      rowData.push(new Date(p.created_at).toLocaleDateString("id-ID"))
      rowData.push(p.biaya || 0)

      rows.push(rowData)
      rowStyles.push("data")
    })

    rows.push([])
    rowStyles.push("empty")

    const totalCost = candidates.reduce((acc, curr) => acc + (curr.biaya || 0), 0)
    rows.push(["TOTAL PENDAFTAR KELAS", candidates.length, "", "TOTAL BIAYA", totalCost])
    rowStyles.push("class-subtotal")

    const worksheet = (XLSX as any).utils.aoa_to_sheet(rows)
    const range = (XLSX as any).utils.decode_range(worksheet["!ref"])

    for (let R = range.s.r; R <= range.e.r; ++R) {
      const rType = rowStyles[R]
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellRef = (XLSX as any).utils.encode_cell({ r: R, c: C })
        const cell = worksheet[cellRef]
        if (!cell) continue

        cell.s = {}
        cell.s.font = { name: "Segoe UI", sz: 10 }

        if (cell.t === "n" && cell.v > 1000) {
          cell.z = "Rp#,##0"
        }

        if (rType === "title") {
          cell.s.font = { name: "Segoe UI", sz: 13, bold: true, color: { rgb: "880E4F" } }
        } else if (rType === "subtitle") {
          cell.s.font = { name: "Segoe UI", sz: 9, italic: true, color: { rgb: "64748B" } }
        } else if (rType === "table-header") {
          cell.s.fill = { fgColor: { rgb: "475569" } }
          cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "FFFFFF" } }
          cell.s.alignment = { vertical: "center" }
          cell.s.border = {
            top: { style: "thin", color: { rgb: "334155" } },
            bottom: { style: "thin", color: { rgb: "334155" } }
          }
        } else if (rType === "data") {
          cell.s.border = {
            bottom: { style: "thin", color: { rgb: "F1F5F9" } }
          }
        } else if (rType === "class-subtotal") {
          cell.s.fill = { fgColor: { rgb: "F8FAFC" } }
          cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "475569" } }
        }
      }
    }

    // Auto calculate column widths
    const cols = headers.map(h => ({ wch: Math.max(h.length + 5, 18) }))
    worksheet["!cols"] = cols

    // Clean sheet name (max 31 characters, remove invalid chars)
    const cleanSheetName = className.replace(/[:\\/?*\[\]]/g, " ").slice(0, 30).trim() || `Kelas ${cid}`;
    (XLSX as any).utils.book_append_sheet(workbook, worksheet, cleanSheetName)
    hasCreatedSheets = true
  })

  if (!hasCreatedSheets) {
    throw new Error("Tidak ada data pendaftaran yang cocok untuk diekspor")
  }

  (XLSX as any).writeFile(workbook, `Laporan_Detail_Formulir_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx-js-style"
import { Registrant, Kelas, PeriodePendaftaran } from "../types"

// ── Shared Helpers ─────────────────────────────────────────────────────────

const getName = (r: Registrant) => {
  const fd = r.formData || {}
  return fd.nama || fd.nama_lengkap || fd.name || Object.values(fd)[0] || "—"
}

const getStatusLabel = (s: string) => {
  switch (s) {
    case "Disetujui": return "Disetujui"
    case "Menunggu_Verifikasi": return "Menunggu Verifikasi"
    case "Follow_Up":
    case "Follow Up": return "Follow Up"
    case "Menunggu_Pembayaran": return "Menunggu Pembayaran"
    case "Revisi_Diperlukan": return "Butuh Revisi"
    case "Ditolak": return "Ditolak"
    case "Siswa_Aktif": return "Siswa Aktif"
    default: return s
  }
}

const getStatusBadgeColors = (status: string) => {
  switch (status) {
    case "Disetujui":
    case "Siswa_Aktif":
      return { bg: [220, 252, 231], text: [22, 101, 52] } // Emerald
    case "Follow_Up":
    case "Follow Up":
      return { bg: [237, 233, 254], text: [109, 40, 217] } // Violet
    case "Menunggu_Pembayaran":
    case "Menunggu_Verifikasi":
      return { bg: [254, 243, 199], text: [146, 64, 14] } // Amber
    case "Revisi_Diperlukan":
      return { bg: [255, 237, 213], text: [154, 52, 18] } // Orange
    case "Ditolak":
      return { bg: [254, 226, 226], text: [153, 27, 27] } // Red
    default:
      return { bg: [241, 245, 249], text: [51, 65, 85] }  // Slate
  }
}

const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val)
}

const formatFieldValue = (val: any): string => {
  if (val === undefined || val === null || val === "") return "-"
  if (typeof val === "boolean") return val ? "Ya" : "Tidak"
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "-"
  if (typeof val === "object") {
    if (val.filename) return val.filename
    if (val.name) return val.name
    return JSON.stringify(val)
  }
  return String(val)
}

export interface ParsedFile {
  isFile: boolean
  url: string | null
  rawPath: string | null
}

export function parseFileField(val: any): ParsedFile {
  if (val === undefined || val === null || val === "") {
    return { isFile: false, url: null, rawPath: null }
  }

  let pathStr = ""

  if (typeof val === "object") {
    pathStr = val.path || val.url || val.storagePath || ""
  } else if (typeof val === "string") {
    const trimmed = val.trim()
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed)
        if (parsed && typeof parsed === "object") {
          pathStr = parsed.path || parsed.url || parsed.storagePath || ""
        }
      } catch {
        pathStr = trimmed
      }
    } else {
      pathStr = trimmed
    }
  }

  if (!pathStr) return { isFile: false, url: null, rawPath: null }

  const isLikelyFile =
    pathStr.startsWith("http://") ||
    pathStr.startsWith("https://") ||
    pathStr.includes("/") ||
    /\.(jpg|jpeg|png|webp|pdf|gif|doc|docx)$/i.test(pathStr) ||
    pathStr.startsWith("sim-rumah-tahsin/")

  if (!isLikelyFile) {
    return { isFile: false, url: null, rawPath: null }
  }

  let fullUrl = ""
  if (pathStr.startsWith("http://") || pathStr.startsWith("https://")) {
    fullUrl = pathStr
  } else {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME
    if (cloudName) {
      const ext = pathStr.split(".").pop()?.toLowerCase() || ""
      const resourceType = ext === "pdf" ? "raw" : "image"
      fullUrl = `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${pathStr}`
    } else if (typeof window !== "undefined") {
      fullUrl = `${window.location.origin}/api/files/${pathStr}`
    } else {
      fullUrl = `/api/files/${pathStr}`
    }
  }

  return { isFile: true, url: fullUrl, rawPath: pathStr }
}

// ── 1. Summary PDF Report (Landscape - Ringkasan Data & Keuangan) ──────────
export function generatePDFBackground(
  printData: Registrant[], 
  periodes: PeriodePendaftaran[], 
  classes: Kelas[],
  printSelectedPeriodes: string[],
  printSelectedKelas: string[],
  activePeriodId: string
) {
  // Landscape orientation (297mm width, printable 267mm)
  const doc = new jsPDF({ orientation: "landscape" })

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

    // Header
    doc.setFont("helvetica", "bold")
    doc.setFontSize(14)
    doc.setTextColor(15, 23, 42)
    doc.text("LAPORAN DATA PENDAFTARAN SISWA BARU", 148.5, 15, { align: "center" })
    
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

    // Period Header Box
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

      if (currentY > 155) {
        doc.addPage()
        currentY = 20
      }

      // Class Subheader
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9.5)
      doc.setTextColor(190, 18, 60)
      doc.text(`KELAS: ${className.toUpperCase()}`, 15, currentY)
      doc.setDrawColor(254, 205, 211)
      doc.setLineWidth(0.3)
      doc.line(15, currentY + 2, 282, currentY + 2)
      currentY += 7

      // Prepare Table Data with Proof Link column
      const cellLinkMap: Record<string, string> = {}

      const tableData = candidates.map((p, rowIndex) => {
        const proof = parseFileField(p.buktiPath)
        let proofText = "-"
        if (proof.isFile && proof.url) {
          proofText = "Lihat Bukti"
          cellLinkMap[`${rowIndex}-5`] = proof.url
        }

        return [
          p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id,
          getName(p),
          getStatusLabel(p.status),
          new Date(p.created_at).toLocaleDateString("id-ID"),
          p.biaya ? formatRupiah(p.biaya) : "-",
          proofText
        ]
      })

      autoTable(doc, {
        startY: currentY,
        head: [["No. Pendaftaran", "Nama Pendaftar", "Status", "Tanggal Daftar", "Biaya", "Bukti Pembayaran"]],
        body: tableData,
        theme: "striped",
        styles: {
          fontSize: 8.5,
          font: "helvetica",
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [71, 85, 105],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        columnStyles: {
          0: { cellWidth: 42, fontStyle: "bold" },
          1: { fontStyle: "bold" },
          2: { cellWidth: 40 },
          3: { cellWidth: 30 },
          4: { cellWidth: 36, halign: "center" },
          5: { cellWidth: 36, halign: "center" }
        },
        margin: { left: 15, right: 15 },
        didParseCell: (data) => {
          // Align Biaya header and data cells to center
          if (data.column.index === 4) {
            data.cell.styles.halign = "center"
          }
          if (data.section === "body" && data.column.index === 5 && data.cell.raw === "Lihat Bukti") {
            data.cell.styles.textColor = [37, 99, 235]
            data.cell.styles.fontStyle = "bold"
          }
        },
        didDrawCell: (data) => {
          if (data.section === "body") {
            const key = `${data.row.index}-${data.column.index}`
            const url = cellLinkMap[key]
            if (url) {
              doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, { url })
            }
          }
        }
      })

      currentY = (doc as any).lastAutoTable.finalY

      // Class Subtotal Row
      currentY += 4
      if (currentY > 175) {
        doc.addPage()
        currentY = 20
      }

      doc.setFillColor(248, 250, 252)
      doc.rect(15, currentY, 267, 7, "F")
      doc.setDrawColor(241, 245, 249)
      doc.setLineWidth(0.2)
      doc.rect(15, currentY, 267, 7, "S")

      doc.setFont("helvetica", "normal")
      doc.setFontSize(8)
      doc.setTextColor(71, 85, 105)
      doc.text(`Total Pendaftar Kelas: ${candidates.length}`, 18, currentY + 4.5)
      
      doc.setFont("helvetica", "bold")
      doc.setTextColor(15, 23, 42)
      doc.text(`Subtotal Biaya Kelas: ${formatRupiah(classTotalCost)}`, 279, currentY + 4.5, { align: "right" })

      // Generous space between classes (22mm clearance)
      currentY += 22
    })

    if (periodTotalCount === 0) return
    grandTotalCount += periodTotalCount
    grandTotalCost += periodTotalCost

    // Period Summary Card
    if (currentY > 165) {
      doc.addPage()
      currentY = 20
    }

    doc.setFillColor(255, 241, 242)
    doc.rect(15, currentY, 267, 10, "F")
    doc.setDrawColor(254, 228, 230)
    doc.setLineWidth(0.5)
    doc.rect(15, currentY, 267, 10, "S")

    doc.setFont("helvetica", "bold")
    doc.setFontSize(9)
    doc.setTextColor(159, 18, 57)
    doc.text(`RINGKASAN TOTAL PERIODE - ${periodName.toUpperCase()}`, 18, currentY + 6.2)
    
    doc.setFontSize(9)
    doc.text(`Total Pendaftar: ${periodTotalCount}  |  Total Biaya: ${formatRupiah(periodTotalCost)}`, 279, currentY + 6.2, { align: "right" })
    
    // Generous space between periods
    currentY += 22
  })

  if (grandTotalCount === 0) {
    throw new Error("Tidak ada data pendaftaran yang cocok")
  }

  // Grand Summary Card
  if (currentY > 165) {
    doc.addPage()
    currentY = 20
  }

  doc.setFillColor(241, 245, 249)
  doc.rect(15, currentY, 267, 12, "F")
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.6)
  doc.rect(15, currentY, 267, 12, "S")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(9.5)
  doc.setTextColor(15, 23, 42)
  doc.text("RINGKASAN KESELURUHAN LAPORAN (GRAND TOTAL)", 18, currentY + 7.5)

  doc.setFontSize(9.5)
  doc.setTextColor(190, 18, 60)
  doc.text(`Total Pendaftar: ${grandTotalCount}  |  Total Biaya: ${formatRupiah(grandTotalCost)}`, 279, currentY + 7.5, { align: "right" })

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

      rows.push(["No. Pendaftaran", "Nama Pendaftar", "Status", "Tanggal Daftar", "Biaya", "Bukti Pembayaran"])
      rowStyles.push("table-header")

      candidates.forEach(p => {
        const proof = parseFileField(p.buktiPath)
        let proofCell: any = "-"
        if (proof.isFile && proof.url) {
          proofCell = { v: "Lihat Bukti", l: { Target: proof.url, Tooltip: "Buka Bukti Pembayaran" } }
        }

        rows.push([
          p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id,
          getName(p),
          getStatusLabel(p.status),
          new Date(p.created_at).toLocaleDateString("id-ID"),
          p.biaya || 0,
          proofCell
        ])
        rowStyles.push("data")
      })

      rows.push(["TOTAL PENDAFTAR KELAS", candidates.length, "", "TOTAL BIAYA KELAS", classTotalCost, ""])
      rowStyles.push("class-subtotal")

      rows.push([])
      rowStyles.push("empty")
    })

    grandTotalCount += periodTotalCount
    grandTotalCost += periodTotalCost

    rows.push([`RINGKASAN TOTAL PERIODE - ${periodName.toUpperCase()}`])
    rowStyles.push("period-subtotal-header")

    rows.push(["Total Pendaftar Periode", periodTotalCount, "", "Total Biaya Periode", periodTotalCost, ""])
    rowStyles.push("period-subtotal")

    rows.push([])
    rowStyles.push("empty")
  })

  if (grandTotalCount === 0) {
    throw new Error("Tidak ada data pendaftaran yang cocok")
  }

  rows.push(["RINGKASAN KESELURUHAN LAPORAN (GRAND TOTAL)"])
  rowStyles.push("grand-total-header")

  rows.push(["Total Seluruh Pendaftar", grandTotalCount, "", "Total Seluruh Biaya", grandTotalCost, ""])
  rowStyles.push("grand-total")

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
        cell.s.font = { name: "Segoe UI", sz: 14, bold: true, color: { rgb: "880E4F" } }
      } else if (rType === "subtitle") {
        cell.s.font = { name: "Segoe UI", sz: 9, italic: true, color: { rgb: "64748B" } }
      } else if (rType === "period-header") {
        cell.s.fill = { fgColor: { rgb: "F1F5F9" } }
        cell.s.font = { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "0F172A" } }
      } else if (rType === "class-header") {
        cell.s.font = { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "BE123C" } }
      } else if (rType === "table-header") {
        cell.s.fill = { fgColor: { rgb: "475569" } }
        cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "FFFFFF" } }
      } else if (rType === "data") {
        if (C === 0) cell.s.font = { name: "Consolas", sz: 9 }
        if (C === 4) cell.s.alignment = { horizontal: "right" }
        if (cell.l && cell.l.Target) {
          cell.s.font = { name: "Segoe UI", sz: 10, color: { rgb: "2563EB" }, underline: true }
          cell.s.alignment = { horizontal: "center" }
        }
      } else if (rType === "class-subtotal" || rType === "period-subtotal" || rType === "grand-total") {
        cell.s.font = { name: "Segoe UI", sz: 9, bold: true }
      }
    }
  }

  const workbook = (XLSX as any).utils.book_new();
  (XLSX as any).utils.book_append_sheet(workbook, worksheet, "Laporan Ringkasan");

  worksheet["!cols"] = [
    { wch: 24 },
    { wch: 30 },
    { wch: 22 },
    { wch: 16 },
    { wch: 18 },
    { wch: 25 }
  ];

  (XLSX as any).writeFile(workbook, `Laporan_Pendaftaran_Ringkasan_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

// ── 3. Detailed PDF Report (Landscape - Format Lembar Berkas Pendaftaran Siswa) ──
export function generateDetailedPDFReport(
  printData: Registrant[], 
  periodes: PeriodePendaftaran[], 
  classes: Kelas[],
  printSelectedPeriodes: string[],
  printSelectedKelas: string[],
  activePeriodId: string
) {
  // Use Landscape for wide card layout (297mm width, 267mm printable area)
  const doc = new jsPDF({ orientation: "landscape" })

  doc.setProperties({
    title: "Laporan Detail Berkas Pendaftaran",
    subject: "Lembar Berkas Formulir Pendaftar",
    author: "Rumah Tahsin Al Fatih",
    creator: "Rumah Tahsin Al Fatih System"
  })

  let grandTotalCount = 0
  let isFirstPage = true
  let currentY = 48

  // Helper to check if field key is redundant with student name or cost
  const isRedundantFieldKey = (key: string) => {
    const lower = key.toLowerCase().replace(/[^a-z]/g, "")
    return lower === "nama" || lower === "namalengkap" || lower === "name" || lower === "namapendaftar" || lower === "biaya"
  }

  printSelectedPeriodes.forEach((pid) => {
    const periodObj = periodes.find(pr => pr.id === pid)
    const periodName = periodObj ? periodObj.nama : "Tanpa Periode"
    
    const periodCandidates = printData.filter(p => (p.periode_id || activePeriodId) === pid)
    if (periodCandidates.length === 0) return

    if (!isFirstPage) {
      doc.addPage()
    }
    isFirstPage = false

    // Header Document
    doc.setFont("helvetica", "bold")
    doc.setFontSize(14)
    doc.setTextColor(15, 23, 42)
    doc.text("LAPORAN DETAIL BERKAS PENDAFTARAN SISWA", 148.5, 15, { align: "center" })
    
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

    // Period Header Box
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

      if (currentY > 155) {
        doc.addPage()
        currentY = 20
      }

      // Extract dynamic form fields schema for this class
      const formFields: Array<{ id: string; label: string }> = []
      if (classObj?.formSchema && Array.isArray(classObj.formSchema) && classObj.formSchema.length > 0) {
        classObj.formSchema.forEach((f: any) => {
          if (f && f.id && f.label && !isRedundantFieldKey(f.id) && !isRedundantFieldKey(f.label)) {
            formFields.push({ id: f.id, label: f.label })
          }
        })
      } else {
        const keySet = new Set<string>()
        candidates.forEach(p => {
          if (p.formData && typeof p.formData === "object") {
            Object.keys(p.formData).forEach(k => {
              if (!isRedundantFieldKey(k)) keySet.add(k)
            })
          }
        })
        keySet.forEach(k => {
          const label = k.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
          formFields.push({ id: k, label })
        })
      }

      // Class Subheader
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9.5)
      doc.setTextColor(190, 18, 60)
      doc.text(`KELAS: ${className.toUpperCase()}`, 15, currentY)
      doc.setDrawColor(254, 205, 211)
      doc.setLineWidth(0.3)
      doc.line(15, currentY + 2, 282, currentY + 2)
      currentY += 8

      // Render Student Profile Dossier Cards
      candidates.forEach((p) => {
        if (currentY > 148) {
          doc.addPage()
          currentY = 20
        }

        const noPendaftaran = p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id
        const studentName = getName(p)
        const dateStr = new Date(p.created_at).toLocaleDateString("id-ID")
        const statusStr = getStatusLabel(p.status)

        // 1. Student Header Bar (Dark Slate background)
        doc.setFillColor(51, 65, 85)
        doc.rect(15, currentY, 267, 9, "F")

        // Left Side: Registration No (No prefix "NO:")
        doc.setFont("helvetica", "bold")
        doc.setFontSize(9)
        doc.setTextColor(255, 255, 255)
        doc.text(noPendaftaran, 18, currentY + 5.8)

        // Vertical Divider Line at X = 57mm (aligned 100% with column 0 right border below)
        doc.setDrawColor(148, 163, 184)
        doc.setLineWidth(0.4)
        doc.line(57, currentY + 1.8, 57, currentY + 7.2)

        // Student Name (Original casing from DB, bold)
        doc.setFont("helvetica", "bold")
        doc.setFontSize(9.5)
        doc.text(studentName, 60, currentY + 5.8)

        // Right Side: Date & Status Badges
        // Date Badge
        const dateText = `Tgl: ${dateStr}`
        doc.setFont("helvetica", "bold")
        doc.setFontSize(7.5)
        const dateWidth = doc.getTextWidth(dateText) + 5
        const dateX = 282 - 3 - dateWidth
        const badgeY = currentY + 1.8
        const badgeH = 5.4

        doc.setFillColor(241, 245, 249)
        doc.roundedRect(dateX, badgeY, dateWidth, badgeH, 1.5, 1.5, "F")

        doc.setTextColor(51, 65, 85)
        doc.text(dateText, dateX + dateWidth / 2, badgeY + 3.8, { align: "center" })

        // Status Badge
        const statusBadgeColors = getStatusBadgeColors(p.status)
        const statusText = statusStr
        const statusWidth = doc.getTextWidth(statusText) + 6
        const statusX = dateX - 3 - statusWidth

        doc.setFillColor(statusBadgeColors.bg[0], statusBadgeColors.bg[1], statusBadgeColors.bg[2])
        doc.roundedRect(statusX, badgeY, statusWidth, badgeH, 1.5, 1.5, "F")

        doc.setTextColor(statusBadgeColors.text[0], statusBadgeColors.text[1], statusBadgeColors.text[2])
        doc.text(statusText, statusX + statusWidth / 2, badgeY + 3.8, { align: "center" })

        currentY += 9

        // 2. Prepare Field Pairs for Dossier Body
        interface FieldItem {
          label: string
          value: string
          url?: string
          isLong?: boolean
        }

        const fieldPairs: FieldItem[] = []

        formFields.forEach((f) => {
          const rawVal = (p.formData || {})[f.id]
          const parsed = parseFileField(rawVal)

          if (parsed.isFile && parsed.url) {
            fieldPairs.push({ label: f.label, value: "Lihat File", url: parsed.url })
          } else {
            const strVal = formatFieldValue(rawVal)
            const isLong = strVal.length > 40 || strVal.includes("\n")
            fieldPairs.push({ label: f.label, value: strVal, isLong })
          }
        })

        // Add Bukti Pembayaran as final field pair
        const proof = parseFileField(p.buktiPath)
        if (proof.isFile && proof.url) {
          fieldPairs.push({ label: "Bukti Pembayaran", value: "Lihat Bukti", url: proof.url })
        } else {
          fieldPairs.push({ label: "Bukti Pembayaran", value: "-" })
        }

        // Construct 4-Column AutoTable Rows
        const autoTableRows: any[] = []
        let pendingPair: FieldItem | null = null

        for (const item of fieldPairs) {
          if (item.isLong) {
            if (pendingPair) {
              autoTableRows.push([pendingPair.label, pendingPair.value, "-", "-"])
              pendingPair = null
            }
            autoTableRows.push([
              item.label,
              { content: item.value, colSpan: 3, styles: { fontStyle: "normal" } }
            ])
          } else {
            if (pendingPair) {
              autoTableRows.push([
                pendingPair.label,
                pendingPair.value,
                item.label,
                item.value
              ])
              pendingPair = null
            } else {
              pendingPair = item
            }
          }
        }

        if (pendingPair) {
          const pItem: FieldItem = pendingPair
          autoTableRows.push([pItem.label, pItem.value, "-", "-"])
          pendingPair = null
        }

        autoTable(doc, {
          startY: currentY,
          body: autoTableRows,
          theme: "grid",
          styles: {
            fontSize: 8,
            font: "helvetica",
            cellPadding: 2.5,
            overflow: "linebreak",
            lineColor: [226, 232, 240],
            lineWidth: 0.2
          },
          columnStyles: {
            0: { cellWidth: 42, fontStyle: "bold", fillColor: [248, 250, 252], textColor: [51, 65, 85] },
            1: { cellWidth: 91.5 },
            2: { cellWidth: 42, fontStyle: "bold", fillColor: [248, 250, 252], textColor: [51, 65, 85] },
            3: { cellWidth: 91.5 }
          },
          margin: { left: 15, right: 15 },
          didParseCell: (data) => {
            if (data.section === "body") {
              if (data.cell.raw === "Lihat File" || data.cell.raw === "Lihat Bukti") {
                data.cell.styles.textColor = [37, 99, 235]
                data.cell.styles.fontStyle = "bold"
              }
            }
          },
          didDrawCell: (data) => {
            if (data.section === "body") {
              if (data.cell.raw === "Lihat File" || data.cell.raw === "Lihat Bukti") {
                const matched = fieldPairs.find(fp => fp.value === data.cell.raw && fp.url)
                if (matched && matched.url) {
                  doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, { url: matched.url })
                }
              }
            }
          }
        })

        currentY = (doc as any).lastAutoTable.finalY + 8
      })

      // Generous clearance between classes
      currentY += 14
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

  const isRedundantFieldKey = (key: string) => {
    const lower = key.toLowerCase().replace(/[^a-z]/g, "")
    return lower === "nama" || lower === "namalengkap" || lower === "name" || lower === "namapendaftar" || lower === "biaya"
  }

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
    if (classObj?.formSchema && Array.isArray(classObj.formSchema) && classObj.formSchema.length > 0) {
      classObj.formSchema.forEach((f: any) => {
        if (f && f.id && f.label && !isRedundantFieldKey(f.id) && !isRedundantFieldKey(f.label)) {
          formFields.push({ id: f.id, label: f.label })
        }
      })
    } else {
      const keySet = new Set<string>()
      candidates.forEach(p => {
        if (p.formData && typeof p.formData === "object") {
          Object.keys(p.formData).forEach(k => {
            if (!isRedundantFieldKey(k)) keySet.add(k)
          })
        }
      })
      keySet.forEach(k => {
        const label = k.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
        formFields.push({ id: k, label })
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
      "Bukti Pembayaran"
    ]
    rows.push(headers)
    rowStyles.push("table-header")

    candidates.forEach(p => {
      const rowData: any[] = [
        p.nomor_pendaftaran || (p as any).nomorPendaftaran || p.id,
        getName(p)
      ]

      formFields.forEach(f => {
        const rawVal = (p.formData || {})[f.id]
        const parsed = parseFileField(rawVal)
        if (parsed.isFile && parsed.url) {
          rowData.push({ v: "Lihat File", l: { Target: parsed.url, Tooltip: `Buka ${f.label}` } })
        } else {
          rowData.push(formatFieldValue(rawVal))
        }
      })

      const proof = parseFileField(p.buktiPath)
      const proofCell = proof.isFile && proof.url 
        ? { v: "Lihat Bukti", l: { Target: proof.url, Tooltip: "Buka Bukti Pembayaran" } }
        : "-"

      rowData.push(getStatusLabel(p.status))
      rowData.push(new Date(p.created_at).toLocaleDateString("id-ID"))
      rowData.push(proofCell)

      rows.push(rowData)
      rowStyles.push("data")
    })

    rows.push([])
    rowStyles.push("empty")

    rows.push(["TOTAL PENDAFTAR KELAS", candidates.length, ""])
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
        } else if (rType === "data") {
          cell.s.border = { bottom: { style: "thin", color: { rgb: "F1F5F9" } } }
          if (cell.l && cell.l.Target) {
            cell.s.font = { name: "Segoe UI", sz: 10, color: { rgb: "2563EB" }, underline: true }
            cell.s.alignment = { horizontal: "center" }
          }
        } else if (rType === "class-subtotal") {
          cell.s.fill = { fgColor: { rgb: "F8FAFC" } }
          cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "475569" } }
        }
      }
    }

    const cols = headers.map(h => ({ wch: Math.max(h.length + 5, 18) }))
    worksheet["!cols"] = cols

    const cleanSheetName = className.replace(/[:\\/?*\[\]]/g, " ").slice(0, 30).trim() || `Kelas ${cid}`;
    (XLSX as any).utils.book_append_sheet(workbook, worksheet, cleanSheetName)
    hasCreatedSheets = true
  })

  if (!hasCreatedSheets) {
    throw new Error("Tidak ada data pendaftaran yang cocok untuk diekspor")
  }

  (XLSX as any).writeFile(workbook, `Laporan_Detail_Formulir_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

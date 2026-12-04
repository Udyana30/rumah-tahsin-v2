import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx-js-style"
import { Student } from "../types"

export interface PrintablePeriod {
  id: string
  nama: string
  aktif?: boolean
}

export interface PrintableClass {
  id: string
  nama: string
}

export interface PrintableGroup {
  id: string
  nama: string
  kelasId: string
}

export const NO_PERIOD_ID = "__no_period__"
export const NO_CLASS_ID = "__no_class__"
export const NO_GROUP_ID = "__no_group__"

const formatDateLongIndo = () =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeStyle: "short" }).format(new Date())

const getStatusBadgeColors = (status: string): { bg: [number, number, number]; text: [number, number, number] } => {
  switch (status) {
    case "Aktif":
      return { bg: [220, 252, 231], text: [22, 101, 52] }
    case "Cuti":
      return { bg: [254, 243, 199], text: [146, 64, 14] }
    case "Lulus":
      return { bg: [243, 232, 255], text: [107, 33, 168] }
    case "Keluar":
      return { bg: [254, 226, 226], text: [153, 27, 27] }
    default:
      return { bg: [241, 245, 249], text: [51, 65, 85] }
  }
}

function getStudentPeriodId(student: Student): string {
  return student.periodeId || NO_PERIOD_ID
}

function getStudentPrimaryClassId(student: Student): string {
  return student.kelas_ids?.[0] || NO_CLASS_ID
}

function getParentContactText(student: Student): string {
  const parts: string[] = []
  if (student.namaAyah) {
    parts.push(`Ayah: ${student.namaAyah}${student.hpAyah ? ` (${student.hpAyah})` : ""}`)
  }
  if (student.namaIbu) {
    parts.push(`Ibu: ${student.namaIbu}${student.hpIbu ? ` (${student.hpIbu})` : ""}`)
  }
  return parts.length > 0 ? parts.join(" | ") : "-"
}

function addPdfPageFooters(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(148, 163, 184)
    doc.text(
      `Rumah Tahsin Al Fatih  •  Halaman ${i} dari ${pageCount}`,
      148.5,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" }
    )
  }
}

function drawPdfHeaderAndPeriod(doc: jsPDF, title: string, periodName: string) {
  doc.setFont("helvetica", "bold")
  doc.setFontSize(14)
  doc.setTextColor(15, 23, 42)
  doc.text(title, 148.5, 15, { align: "center" })

  doc.setFontSize(10)
  doc.setTextColor(71, 85, 105)
  doc.text("RUMAH TAHSIN AL FATIH", 148.5, 20.5, { align: "center" })

  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(`Tanggal Cetak: ${formatDateLongIndo()}`, 148.5, 25.5, { align: "center" })

  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.5)
  doc.line(15, 29, 282, 29)

  // Period Banner
  doc.setFillColor(248, 250, 252)
  doc.rect(15, 33, 267, 10, "F")
  doc.setDrawColor(190, 18, 60)
  doc.setLineWidth(1.2)
  doc.line(15, 33, 15, 43)

  doc.setFont("helvetica", "bold")
  doc.setFontSize(10)
  doc.setTextColor(15, 23, 42)
  doc.text(`PERIODE: ${periodName.toUpperCase()}`, 20, 39)
}

function buildGroupedStudentReport(
  mode: "summary" | "detailed",
  students: Student[],
  periodes: PrintablePeriod[],
  classes: PrintableClass[],
  selectedPeriodIds: string[],
  selectedClassIds: string[]
) {
  const doc = new jsPDF({ orientation: "landscape" })
  const isDetailed = mode === "detailed"

  doc.setProperties({
    title: isDetailed ? "Laporan Biodata Lengkap Siswa" : "Laporan Data Siswa Rumah Tahsin",
    subject: "Data Siswa Rumah Tahsin Al Fatih",
    author: "Rumah Tahsin Al Fatih",
    creator: "Rumah Tahsin Al Fatih System",
  })

  const periodOrder = [
    ...selectedPeriodIds.filter((id) => id !== NO_PERIOD_ID),
    ...(selectedPeriodIds.includes(NO_PERIOD_ID) ? [NO_PERIOD_ID] : []),
  ]
  const classOrder = [
    ...selectedClassIds.filter((id) => id !== NO_CLASS_ID),
    ...(selectedClassIds.includes(NO_CLASS_ID) ? [NO_CLASS_ID] : []),
  ]

  let grandTotalCount = 0
  let isFirstPage = true

  periodOrder.forEach((pid) => {
    const periodObj = periodes.find((p) => p.id === pid)
    const periodName = pid === NO_PERIOD_ID ? "Tanpa Periode" : (periodObj?.nama || "Tanpa Periode")
    const periodStudents = students.filter((s) => getStudentPeriodId(s) === pid)
    if (periodStudents.length === 0) return

    if (!isFirstPage) doc.addPage()
    isFirstPage = false

    drawPdfHeaderAndPeriod(
      doc,
      isDetailed ? "LAPORAN BIODATA LENGKAP SISWA" : "LAPORAN RINGKASAN DATA SISWA",
      periodName
    )

    let currentY = 48
    let periodTotalCount = 0

    classOrder.forEach((cid) => {
      const classObj = classes.find((c) => c.id === cid)
      const className = cid === NO_CLASS_ID ? "Belum Masuk Kelas" : (classObj?.nama || "Tanpa Kelas")
      const classStudents = periodStudents.filter((s) => getStudentPrimaryClassId(s) === cid)
      if (classStudents.length === 0) return

      periodTotalCount += classStudents.length

      if (currentY > 155) {
        doc.addPage()
        currentY = 20
      }

      doc.setFont("helvetica", "bold")
      doc.setFontSize(9.5)
      doc.setTextColor(190, 18, 60)
      doc.text(`KELAS: ${className.toUpperCase()}`, 15, currentY)
      doc.setDrawColor(254, 205, 211)
      doc.setLineWidth(0.3)
      doc.line(15, currentY + 2, 282, currentY + 2)
      currentY += 6

      const head = isDetailed
        ? [["No", "NIS", "Nama Lengkap", "L/P", "Kelompok", "Status", "WhatsApp", "TTL", "Alamat", "Orang Tua"]]
        : [["No", "NIS", "Nama Lengkap", "Jenis Kelamin", "Kelompok", "Status", "No. WhatsApp", "Tanggal Daftar"]]

      const body = classStudents.map((s, idx) =>
        isDetailed
          ? [
              String(idx + 1),
              s.nis,
              s.nama || "-",
              s.jenisKelamin === "Perempuan" ? "P" : "L",
              s.kelompok_nama || "-",
              s.status,
              s.whatsapp || "-",
              s.ttl || "-",
              s.alamat || "-",
              getParentContactText(s),
            ]
          : [
              String(idx + 1),
              s.nis,
              s.nama || "-",
              s.jenisKelamin || "-",
              s.kelompok_nama || "-",
              s.status,
              s.whatsapp || "-",
              s.tanggalDaftar || "-",
            ]
      )

      const statusColIdx = 5

      autoTable(doc, {
        startY: currentY,
        head,
        body,
        theme: "striped",
        styles: {
          fontSize: isDetailed ? 7.5 : 8.5,
          font: "helvetica",
          cellPadding: isDetailed ? 2.2 : 2.8,
          overflow: "linebreak",
        },
        headStyles: {
          fillColor: [71, 85, 105],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        columnStyles: isDetailed
          ? {
              0: { cellWidth: 10, halign: "center" },
              1: { cellWidth: 26, fontStyle: "bold" },
              2: { cellWidth: 34, fontStyle: "bold" },
              3: { cellWidth: 10, halign: "center" },
              4: { cellWidth: 26 },
              5: { cellWidth: 20, halign: "center" },
              6: { cellWidth: 26 },
              7: { cellWidth: 30 },
              8: { cellWidth: 45 },
              9: { cellWidth: 40 },
            }
          : {
              0: { cellWidth: 12, halign: "center" },
              1: { cellWidth: 34, fontStyle: "bold" },
              2: { fontStyle: "bold" },
              3: { cellWidth: 28, halign: "center" },
              4: { cellWidth: 36 },
              5: { cellWidth: 26, halign: "center" },
              6: { cellWidth: 34 },
              7: { cellWidth: 32, halign: "center" },
            },
        margin: { left: 15, right: 15 },
        didParseCell: (data) => {
          if (data.section === "body" && data.column.index === statusColIdx) {
            const rawStatus = String(data.cell.raw || "")
            const palette = getStatusBadgeColors(rawStatus)
            data.cell.styles.fillColor = palette.bg
            data.cell.styles.textColor = palette.text
            data.cell.styles.fontStyle = "bold"
          }
        },
      })

      currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4

      if (currentY > 175) {
        doc.addPage()
        currentY = 20
      }

      doc.setFillColor(248, 250, 252)
      doc.rect(15, currentY, 267, 7, "F")
      doc.setDrawColor(241, 245, 249)
      doc.setLineWidth(0.2)
      doc.rect(15, currentY, 267, 7, "S")

      doc.setFont("helvetica", "bold")
      doc.setFontSize(8)
      doc.setTextColor(71, 85, 105)
      doc.text(`Subtotal Kelas ${className}: ${classStudents.length} siswa`, 18, currentY + 4.7)

      currentY += 16
    })

    if (periodTotalCount === 0) return
    grandTotalCount += periodTotalCount

    if (currentY > 168) {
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
    doc.text(`RINGKASAN PERIODE — ${periodName.toUpperCase()}`, 18, currentY + 6.3)
    doc.text(`Total Siswa: ${periodTotalCount} orang`, 279, currentY + 6.3, { align: "right" })
    currentY += 18
  })

  if (grandTotalCount === 0) {
    throw new Error("Tidak ada data siswa yang cocok dengan filter")
  }

  let finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150
  if (finalY > 155) {
    doc.addPage()
    finalY = 20
  } else {
    finalY = Math.min(finalY + 26, 178)
  }

  doc.setFillColor(241, 245, 249)
  doc.rect(15, finalY, 267, 11, "F")
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.6)
  doc.rect(15, finalY, 267, 11, "S")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(9.5)
  doc.setTextColor(15, 23, 42)
  doc.text("TOTAL KESELURUHAN DATA SISWA", 18, finalY + 7)
  doc.setTextColor(190, 18, 60)
  doc.text(`${grandTotalCount} Siswa`, 279, finalY + 7, { align: "right" })

  addPdfPageFooters(doc)

  const prefixName = isDetailed ? "Laporan_Siswa_Biodata" : "Laporan_Siswa_Ringkasan"
  doc.save(`${prefixName}_${new Date().toISOString().slice(0, 10)}.pdf`)
}

export function generateStudentSummaryPDF(
  students: Student[],
  periodes: PrintablePeriod[],
  classes: PrintableClass[],
  selectedPeriodIds: string[],
  selectedClassIds: string[]
) {
  buildGroupedStudentReport("summary", students, periodes, classes, selectedPeriodIds, selectedClassIds)
}

export function generateStudentDetailedPDF(
  students: Student[],
  periodes: PrintablePeriod[],
  classes: PrintableClass[],
  selectedPeriodIds: string[],
  selectedClassIds: string[]
) {
  buildGroupedStudentReport("detailed", students, periodes, classes, selectedPeriodIds, selectedClassIds)
}

function buildStudentExcelReport(
  mode: "summary" | "detailed",
  students: Student[],
  periodes: PrintablePeriod[],
  classes: PrintableClass[],
  selectedPeriodIds: string[],
  selectedClassIds: string[]
) {
  const isDetailed = mode === "detailed"
  const rows: (string | number)[][] = []
  const rowStyles: string[] = []

  rows.push([isDetailed ? "LAPORAN BIODATA LENGKAP SISWA — RUMAH TAHSIN AL FATIH" : "LAPORAN DATA SISWA — RUMAH TAHSIN AL FATIH"])
  rowStyles.push("title")

  rows.push([`Tanggal Cetak: ${formatDateLongIndo()}`])
  rowStyles.push("subtitle")
  rows.push([])
  rowStyles.push("empty")

  const periodOrder = [
    ...selectedPeriodIds.filter((id) => id !== NO_PERIOD_ID),
    ...(selectedPeriodIds.includes(NO_PERIOD_ID) ? [NO_PERIOD_ID] : []),
  ]
  const classOrder = [
    ...selectedClassIds.filter((id) => id !== NO_CLASS_ID),
    ...(selectedClassIds.includes(NO_CLASS_ID) ? [NO_CLASS_ID] : []),
  ]

  let grandTotalCount = 0

  periodOrder.forEach((pid) => {
    const periodObj = periodes.find((p) => p.id === pid)
    const periodName = pid === NO_PERIOD_ID ? "Tanpa Periode" : (periodObj?.nama || "Tanpa Periode")
    const periodStudents = students.filter((s) => getStudentPeriodId(s) === pid)
    if (periodStudents.length === 0) return

    rows.push([`PERIODE: ${periodName.toUpperCase()}`])
    rowStyles.push("period-header")

    let periodTotalCount = 0

    classOrder.forEach((cid) => {
      const classObj = classes.find((c) => c.id === cid)
      const className = cid === NO_CLASS_ID ? "Belum Masuk Kelas" : (classObj?.nama || "Tanpa Kelas")
      const classStudents = periodStudents.filter((s) => getStudentPrimaryClassId(s) === cid)
      if (classStudents.length === 0) return

      periodTotalCount += classStudents.length

      rows.push([`KELAS: ${className.toUpperCase()}`])
      rowStyles.push("class-header")

      rows.push(
        isDetailed
          ? ["No", "NIS", "Nama Lengkap", "Jenis Kelamin", "Kelompok", "Status", "No. WhatsApp", "Tempat/Tanggal Lahir", "Alamat", "Orang Tua / Wali", "Tanggal Daftar"]
          : ["No", "NIS", "Nama Lengkap", "Jenis Kelamin", "Kelompok", "Status", "No. WhatsApp", "Tanggal Daftar"]
      )
      rowStyles.push("table-header")

      classStudents.forEach((s, idx) => {
        rows.push(
          isDetailed
            ? [
                idx + 1,
                s.nis,
                s.nama || "-",
                s.jenisKelamin || "-",
                s.kelompok_nama || "-",
                s.status,
                s.whatsapp || "-",
                s.ttl || "-",
                s.alamat || "-",
                getParentContactText(s),
                s.tanggalDaftar || "-",
              ]
            : [
                idx + 1,
                s.nis,
                s.nama || "-",
                s.jenisKelamin || "-",
                s.kelompok_nama || "-",
                s.status,
                s.whatsapp || "-",
                s.tanggalDaftar || "-",
              ]
        )
        rowStyles.push("data")
      })

      rows.push(["SUBTOTAL KELAS", className, `${classStudents.length} siswa`])
      rowStyles.push("subtotal")
      rows.push([])
      rowStyles.push("empty")
    })

    grandTotalCount += periodTotalCount
    rows.push([`TOTAL PERIODE ${periodName.toUpperCase()}`, `${periodTotalCount} siswa`])
    rowStyles.push("subtotal")
    rows.push([])
    rowStyles.push("empty")
  })

  if (grandTotalCount === 0) {
    throw new Error("Tidak ada data siswa yang cocok dengan filter")
  }

  rows.push(["TOTAL KESELURUHAN SISWA", `${grandTotalCount} siswa`])
  rowStyles.push("grand-total")

  const worksheet = XLSX.utils.aoa_to_sheet(rows)
  const range = XLSX.utils.decode_range(worksheet["!ref"] || "A1")

  for (let R = range.s.r; R <= range.e.r; ++R) {
    const rType = rowStyles[R]
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellRef = XLSX.utils.encode_cell({ r: R, c: C })
      const cell = worksheet[cellRef]
      if (!cell) continue

      cell.s = { font: { name: "Segoe UI", sz: 10 } }
      if (rType === "title") {
        cell.s.font = { name: "Segoe UI", sz: 14, bold: true, color: { rgb: "880E4F" } }
      } else if (rType === "subtitle") {
        cell.s.font = { name: "Segoe UI", sz: 9, italic: true, color: { rgb: "64748B" } }
      } else if (rType === "period-header") {
        cell.s.fill = { fgColor: { rgb: "F1F5F9" } }
        cell.s.font = { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "0F172A" } }
      } else if (rType === "class-header") {
        cell.s.font = { name: "Segoe UI", sz: 10.5, bold: true, color: { rgb: "BE123C" } }
      } else if (rType === "table-header") {
        cell.s.fill = { fgColor: { rgb: "475569" } }
        cell.s.font = { name: "Segoe UI", sz: 9, bold: true, color: { rgb: "FFFFFF" } }
      } else if (rType === "data") {
        if (C === 1 || C === 6) {
          cell.s.font = { name: "Consolas", sz: 9.5 }
        }
      } else if (rType === "subtotal" || rType === "grand-total") {
        cell.s.font = { name: "Segoe UI", sz: 9.5, bold: true }
      }
    }
  }

  worksheet["!cols"] = isDetailed
    ? [
        { wch: 6 },
        { wch: 18 },
        { wch: 28 },
        { wch: 14 },
        { wch: 20 },
        { wch: 12 },
        { wch: 18 },
        { wch: 24 },
        { wch: 36 },
        { wch: 32 },
        { wch: 16 },
      ]
    : [
        { wch: 6 },
        { wch: 18 },
        { wch: 30 },
        { wch: 15 },
        { wch: 22 },
        { wch: 14 },
        { wch: 18 },
        { wch: 16 },
      ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, isDetailed ? "Biodata Siswa" : "Ringkasan Siswa")

  const prefixName = isDetailed ? "Laporan_Siswa_Biodata" : "Laporan_Siswa_Ringkasan"
  XLSX.writeFile(workbook, `${prefixName}_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

export function generateStudentSummaryExcel(
  students: Student[],
  periodes: PrintablePeriod[],
  classes: PrintableClass[],
  selectedPeriodIds: string[],
  selectedClassIds: string[]
) {
  buildStudentExcelReport("summary", students, periodes, classes, selectedPeriodIds, selectedClassIds)
}

export function generateStudentDetailedExcel(
  students: Student[],
  periodes: PrintablePeriod[],
  classes: PrintableClass[],
  selectedPeriodIds: string[],
  selectedClassIds: string[]
) {
  buildStudentExcelReport("detailed", students, periodes, classes, selectedPeriodIds, selectedClassIds)
}

import { jsPDF } from "jspdf"
import { formatRupiah } from "@/utils/currency-utils"
import { formatDateIndo } from "@/utils/date-utils"

export class ReportService {
  static formatRupiah(value: number): string {
    return formatRupiah(value)
  }

  static formatDateIndo(dateInput: Date | string | null): string {
    return formatDateIndo(dateInput, "long")
  }

  static async generateReceipt(params: {
    type: "spp" | "registration"
    id: string
    name: string
    identifier: string // NIS for student, ID for registrant
    className: string
    date: Date | string | null
    total: number
    items: { description: string; amount: number }[]
    notes?: string | null
    validatorName?: string | null
  }): Promise<Buffer> {
    // Initialize jsPDF with A5 page size in portrait mode
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a5"
    })

    const pageWidth = doc.internal.pageSize.getWidth() // A5: 148mm
    const pageHeight = doc.internal.pageSize.getHeight() // A5: 210mm

    // Color Palette
    const primaryColor = { r: 6, g: 95, b: 70 } // Emerald Green (#065F46)
    const secondaryColor = { r: 55, g: 65, b: 81 } // Slate Gray (#374151)
    const lightBgColor = { r: 243, g: 244, b: 246 } // Cool Gray Light (#F3F4F6)

    // --- Header Section ---
    doc.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b)
    doc.rect(0, 0, pageWidth, 28, "F")

    doc.setTextColor(255, 255, 255)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(14)
    doc.text("RUMAH TAHSIN AL FATIH", 10, 11)

    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.text("Rumah Tahsin Al Fatih — Sistem Informasi Manajemen Pembayaran SPP & Pendaftaran", 10, 16)
    doc.text("Hubungi: wa.me/6285857831087 | Email: info@rumahtahsinalfatih.org", 10, 20)

    // --- Receipt Title Block ---
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(12)
    doc.text("KUITANSI PEMBAYARAN RESMI", 10, 38)

    // Draw accent line under title
    doc.setDrawColor(primaryColor.r, primaryColor.g, primaryColor.b)
    doc.setLineWidth(0.8)
    doc.line(10, 40, 50, 40)

    // --- Meta Details (Two Columns) ---
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8.5)
    doc.setTextColor(100, 100, 100)

    // Left Column
    doc.text("Nomor Transaksi:", 10, 48)
    doc.text("Tanggal Bayar:", 10, 53)
    doc.text("Diterima Dari:", 10, 58)
    doc.text(params.type === "spp" ? "NIS / Kelas:" : "Kelas Tujuan:", 10, 63)

    doc.setFont("helvetica", "bold")
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b)
    doc.text(params.id, 38, 48)
    doc.text(this.formatDateIndo(params.date), 38, 53)
    doc.text(params.name.toUpperCase(), 38, 58)

    const identText = params.type === "spp"
      ? `${params.identifier} / ${params.className}`
      : params.className
    doc.text(identText, 38, 63)

    // Right Column Box for Payment Status
    doc.setFillColor(lightBgColor.r, lightBgColor.g, lightBgColor.b)
    doc.rect(98, 44, 40, 19, "F")
    doc.setDrawColor(209, 213, 219)
    doc.setLineWidth(0.2)
    doc.rect(98, 44, 40, 19, "S")

    doc.setFont("helvetica", "normal")
    doc.setFontSize(7)
    doc.setTextColor(120, 120, 120)
    doc.text("STATUS PEMBAYARAN:", 101, 49)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(10.5)
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b)
    doc.text("LUNAS", 101, 56)

    // --- Table of Items ---
    const tableTop = 72
    doc.setDrawColor(209, 213, 219)
    doc.setLineWidth(0.3)
    doc.line(10, tableTop, pageWidth - 10, tableTop)

    // Table Header
    doc.setFont("helvetica", "bold")
    doc.setFontSize(8.5)
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b)
    doc.text("DESKRIPSI ITEM", 12, tableTop + 5)
    doc.text("NOMINAL", pageWidth - 35, tableTop + 5)

    doc.line(10, tableTop + 8, pageWidth - 10, tableTop + 8)

    // Table Rows
    doc.setFont("helvetica", "normal")
    let currentY = tableTop + 13
    params.items.forEach((item) => {
      doc.text(item.description, 12, currentY)
      doc.text(this.formatRupiah(item.amount), pageWidth - 35, currentY)
      currentY += 6
    })

    doc.line(10, currentY - 2, pageWidth - 10, currentY - 2)

    // Total Amount Box
    doc.setFillColor(lightBgColor.r, lightBgColor.g, lightBgColor.b)
    doc.rect(10, currentY + 1, pageWidth - 20, 10, "F")

    doc.setFont("helvetica", "bold")
    doc.setFontSize(9.5)
    doc.text("TOTAL DIBAYAR", 12, currentY + 7.5)
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b)
    doc.text(this.formatRupiah(params.total), pageWidth - 35, currentY + 7.5)

    // --- Signatures & Footnotes ---
    const notesY = currentY + 22
    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.5)
    doc.setTextColor(120, 120, 120)
    doc.text("Catatan:", 10, notesY)

    const notesContent = params.notes || "Terima kasih atas pembayaran Anda. Kuitansi ini sah diterbitkan secara elektronik."
    doc.text(doc.splitTextToSize(notesContent, 75), 10, notesY + 4)

    // Signature Area
    const sigX = 100
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b)
    doc.text("Bandahara Rumah Tahsin,", sigX, notesY)

    // Seal / Validator text
    doc.setFont("helvetica", "italic")
    doc.setFontSize(7)
    doc.setTextColor(140, 140, 140)
    doc.text(`Tervalidasi oleh: ${params.validatorName || "Sistem"}`, sigX, notesY + 12)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(8)
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b)
    doc.text("Rumah Tahsin Al Fatih", sigX, notesY + 16)

    // --- Bottom Decorative Bar ---
    doc.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b)
    doc.rect(0, pageHeight - 3, pageWidth, 3, "F")

    // Output as Buffer
    const arrayBuffer = doc.output("arraybuffer")
    return Buffer.from(arrayBuffer)
  }
}

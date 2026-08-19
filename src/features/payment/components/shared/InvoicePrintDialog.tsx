"use client"

import * as React from "react"
import { Printer } from "lucide-react"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/utils/currency-utils"

// =============================================================================
// InvoicePrintDialog — select months and export SPP invoice PDF for a student
// =============================================================================

export interface PaidMonthItem {
  id: string           // Unique identifier key, e.g. `${trx_id}-${bulan}-${tahun}`
  bulan: string        // Raw month string "Januari"
  tahun: number        // Year 2026
  namaBulan: string    // Formatted Month & Year, e.g. "Januari 2026"
  idx: number          // Sorting index
  trx_id: string
  tanggal: string
  nominal: number
  pengirim: string | null
  buktiPath: string | null
}

interface InvoicePrintDialogProps {
  open: boolean
  onClose: () => void
  siswa: {
    nis: string
    nama: string
    kelas: string
    kelompok: string
    periode: string
  }
  paidMonthsList: PaidMonthItem[]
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

export function InvoicePrintDialog({
  open,
  onClose,
  siswa,
  paidMonthsList,
}: InvoicePrintDialogProps) {
  const [selected, setSelected] = React.useState<string[]>([])
  const [isGenerating, setIsGenerating] = React.useState(false)

  // Pre-select all items on open
  React.useEffect(() => {
    if (open) {
      setSelected(paidMonthsList.map((i) => i.id))
      setIsGenerating(false)
    }
  }, [open, paidMonthsList])

  const toggleItem = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const totalSelected = paidMonthsList
    .filter((i) => selected.includes(i.id))
    .reduce((sum, i) => sum + i.nominal, 0)

  const handlePrint = async () => {
    const selectedData = paidMonthsList.filter((i) => selected.includes(i.id))
    if (selectedData.length === 0) return

    setIsGenerating(true)

    try {
      const timeStampStr = Date.now().toString().slice(-6)
      const invoiceNo = `INV-SPP-${timeStampStr}`
      const documentFileName = `${siswa.nis}-${invoiceNo}.pdf`

      const printDate = new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })

      // Load logo PNG with aspect ratio
      const logoObj = await loadPngFromWebp("/RTA.webp")

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      })

      // ── 1. Header Section ──────────────────────────────────────────────────
      let currentY = 18

      // Judul Lembaga (Kiri)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(16)
      doc.setTextColor(136, 19, 55) // Crimson #881337
      doc.text("RUMAH TAHSIN AL FATIH", 15, currentY)

      // No. Invoice & Tanggal
      currentY += 6.5
      doc.setFont("helvetica", "bold")
      doc.setFontSize(10)
      doc.setTextColor(30, 41, 59) // Slate 800
      doc.text(`No. Invoice: ${invoiceNo}`, 15, currentY)

      currentY += 5
      doc.setFont("helvetica", "normal")
      doc.setFontSize(9.5)
      doc.setTextColor(71, 85, 105) // Slate 600
      doc.text(`Tanggal: ${printDate}`, 15, currentY)

      // Logo Lembaga (Pojok Kanan Atas - Aspect Ratio Dijaga)
      if (logoObj) {
        const logoTargetHeight = 17
        const logoTargetWidth = logoTargetHeight * (logoObj.width / logoObj.height)
        const logoX = 195 - logoTargetWidth
        const logoY = 13
        doc.addImage(logoObj.dataUrl, "PNG", logoX, logoY, logoTargetWidth, logoTargetHeight)
      }

      // Decorative Header Line
      currentY += 6
      doc.setDrawColor(30, 41, 59)
      doc.setLineWidth(0.6)
      doc.line(15, currentY, 195, currentY)

      // ── 2. INFORMASI SISWA Card ────────────────────────────────────────────
      currentY += 7
      const cardY = currentY
      const cardHeight = 32

      doc.setFillColor(248, 250, 252) // #F8FAFC
      doc.rect(15, cardY, 180, cardHeight, "F")
      doc.setDrawColor(226, 232, 240) // #E2E8F0
      doc.setLineWidth(0.3)
      doc.rect(15, cardY, 180, cardHeight, "S")

      // Card Header Line: Left = INFORMASI SISWA, Right = NAMA SISWA (Bold)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(8.5)
      doc.setTextColor(71, 85, 105)
      doc.text("INFORMASI SISWA", 19, cardY + 5.5)

      // Nama Siswa di Pojok Kanan Atas Area Informasi Siswa
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9.5)
      doc.setTextColor(15, 23, 42)
      doc.text(siswa.nama, 191, cardY + 5.5, { align: "right" })

      // Card Header Separator Line
      doc.setDrawColor(226, 232, 240)
      doc.setLineWidth(0.2)
      doc.line(19, cardY + 7.5, 191, cardY + 7.5)

      // Row 1: NIS (Left) & Periode Pendaftaran (Right)
      // NIS
      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text("NIS", 19, cardY + 12.5)

      doc.setFont("courier", "bold")
      doc.setFontSize(9)
      doc.setTextColor(15, 23, 42)
      doc.text(siswa.nis, 19, cardY + 17)

      // Periode Pendaftaran
      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text("PERIODE PENDAFTARAN", 110, cardY + 12.5)

      doc.setFont("helvetica", "bold")
      doc.setFontSize(9)
      doc.setTextColor(15, 23, 42)
      doc.text(siswa.periode || "—", 110, cardY + 17)

      // Row 2: Kelas (Left) & Kelompok Belajar (Right)
      // Kelas
      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text("KELAS", 19, cardY + 22.5)

      doc.setFont("helvetica", "bold")
      doc.setFontSize(9)
      doc.setTextColor(15, 23, 42)
      doc.text(siswa.kelas || "—", 19, cardY + 27)

      // Kelompok Belajar
      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text("KELOMPOK BELAJAR", 110, cardY + 22.5)

      doc.setFont("helvetica", "bold")
      doc.setFontSize(9)
      doc.setTextColor(15, 23, 42)
      doc.text(siswa.kelompok || "—", 110, cardY + 27)

      // ── 3. Itemized Table ──────────────────────────────────────────────────
      currentY = cardY + cardHeight + 8

      const tableData = selectedData.map((item, idx) => [
        (idx + 1).toString(),
        item.namaBulan, // Month & Year without "SPP" prefix
        new Date(item.tanggal).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        formatRupiah(item.nominal),
        item.buktiPath ? (item.buktiPath.startsWith("http") ? "Lihat Bukti" : "Tersedia") : "-",
      ])

      autoTable(doc, {
        startY: currentY,
        head: [["No", "Pembayaran SPP", "Tanggal Bayar", "Nominal", "Bukti Pembayaran"]],
        body: tableData,
        theme: "striped",
        styles: {
          fontSize: 8.5,
          font: "helvetica",
          cellPadding: 3.5,
        },
        headStyles: {
          fillColor: [51, 65, 85], // Slate 700
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8.5,
        },
        columnStyles: {
          0: { halign: "center", cellWidth: 12, fontStyle: "bold" },
          1: { fontStyle: "bold", cellWidth: 45 },
          2: { cellWidth: 40 },
          3: { halign: "right", fontStyle: "bold", cellWidth: 38 },
          4: { halign: "center", cellWidth: 45 },
        },
        didParseCell: (data) => {
          // Align header cells: Nominal (right), Bukti Pembayaran (right)
          if (data.section === "head") {
            if (data.column.index === 3) {
              data.cell.styles.halign = "right"
            }
            if (data.column.index === 4) {
              data.cell.styles.halign = "right"
            }
          }
        },
        didDrawCell: (data) => {
          // Clickable link for Bukti Pembayaran if URL exists
          if (data.section === "body" && data.column.index === 4) {
            const item = selectedData[data.row.index]
            if (item?.buktiPath && item.buktiPath.startsWith("http")) {
              doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, {
                url: item.buktiPath,
              })
            }
          }
        },
        margin: { left: 15, right: 15 },
      })

      const finalTableY = (doc as any).lastAutoTable.finalY

      // ── 4. Total Summary Box ───────────────────────────────────────────────
      currentY = finalTableY + 6
      const totalBoxWidth = 80
      const totalBoxHeight = 14
      const totalBoxX = 195 - totalBoxWidth

      doc.setFillColor(255, 241, 242) // #FFF1F2
      doc.rect(totalBoxX, currentY, totalBoxWidth, totalBoxHeight, "F")
      doc.setDrawColor(254, 205, 211) // #FECDD3
      doc.setLineWidth(0.4)
      doc.rect(totalBoxX, currentY, totalBoxWidth, totalBoxHeight, "S")

      doc.setFont("helvetica", "bold")
      doc.setFontSize(8)
      doc.setTextColor(159, 18, 57)
      doc.text("TOTAL PEMBAYARAN SPP", 191, currentY + 5.2, { align: "right" })

      doc.setFontSize(11.5)
      doc.setTextColor(136, 19, 55)
      doc.text(formatRupiah(totalSelected), 191, currentY + 11, { align: "right" })

      // ── 5. Footer (Signature Only) ─────────────────────────────────────────
      currentY += totalBoxHeight + 16

      doc.setFont("helvetica", "normal")
      doc.setFontSize(8.5)
      doc.setTextColor(71, 85, 105)
      doc.text(`Bandung, ${printDate}`, 195, currentY, { align: "right" })

      doc.setFont("helvetica", "bold")
      doc.setTextColor(15, 23, 42)
      doc.text("Bendahara Keuangan,", 195, currentY + 4.5, { align: "right" })

      // Signature line
      doc.setDrawColor(148, 163, 184)
      doc.setLineWidth(0.3)
      doc.line(145, currentY + 17, 195, currentY + 17)

      doc.setFont("helvetica", "normal")
      doc.setFontSize(8)
      doc.setTextColor(100, 116, 139)
      doc.text("Rumah Tahsin Al Fatih", 195, currentY + 21, { align: "right" })

      // Direct save without opening print dialog & notify user
      doc.save(documentFileName)
      toast.success(`Invoice berhasil diunduh: ${documentFileName}`)
      onClose()
    } catch (error) {
      console.error("PDF generation failed:", error)
      toast.error("Gagal mengunduh berkas invoice PDF.")
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="max-w-md w-[90vw] rounded-2xl shadow-xl border border-border/15 bg-card p-6"
        data-testid="invoice-print-dialog"
      >
        <DialogTitle className="text-lg font-black text-foreground">Cetak Invoice SPP</DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground">
          Pilih bulan-bulan SPP terbayar yang ingin dimasukkan ke dalam kuitansi invoice.
        </DialogDescription>

        <div className="mt-4 space-y-4">
          {/* Selection controls */}
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-foreground">Daftar Bulan SPP Terbayar</span>
            <div className="flex gap-2">
              <button
                onClick={() => setSelected(paidMonthsList.map((i) => i.id))}
                className="text-primary hover:text-primary/80 font-bold cursor-pointer"
              >
                Pilih Semua
              </button>
              <span className="text-border">|</span>
              <button
                onClick={() => setSelected([])}
                className="text-muted-foreground hover:text-foreground font-bold cursor-pointer"
              >
                Kosongkan
              </button>
            </div>
          </div>

          {/* Month list */}
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {paidMonthsList.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6 italic">
                Belum ada bulan SPP yang tervalidasi.
              </p>
            )}
            {paidMonthsList.map((item) => {
              const isChecked = selected.includes(item.id)
              return (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                    isChecked
                      ? "bg-primary/5 border-primary/30"
                      : "bg-card border-border/10 hover:bg-foreground/3"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      className="w-4 h-4 accent-primary pointer-events-none"
                    />
                    <span className="text-xs font-bold text-foreground">
                      SPP Bulan {item.namaBulan}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-black text-foreground">
                      {formatRupiah(item.nominal)}
                    </div>
                    <div className="text-[9px] text-muted-foreground font-mono mt-0.5">
                      {item.trx_id}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Total */}
          <div className="border-t border-border/10 pt-3 flex justify-between items-center text-xs">
            <span className="text-muted-foreground font-bold">
              Total Terpilih ({selected.length} Item)
            </span>
            <span className="text-base font-black text-primary">
              {formatRupiah(totalSelected)}
            </span>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <Button onClick={onClose} variant="outline" className="flex-1 rounded-xl font-bold cursor-pointer">
            Batal
          </Button>
          <Button
            onClick={handlePrint}
            disabled={selected.length === 0 || isGenerating}
            data-testid="btn-cetak-invoice"
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-black gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> {isGenerating ? "Proses..." : "Cetak"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

"use client"

import * as React from "react"
import { Printer } from "lucide-react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/utils/currency-utils"
import { INDO_MONTHS_LONG } from "@/utils/date-utils"

// =============================================================================
// InvoicePrintDialog — select months and print SPP invoice for a student
// =============================================================================

export interface PaidMonthItem {
  bulan: string        // "Jan 2024"
  namaBulan: string    // "Januari"
  idx: number          // 0-11 month index
  trx_id: string
  tanggal: string
  nominal: number
  pengirim: string | null
}

interface InvoicePrintDialogProps {
  open: boolean
  onClose: () => void
  siswa: {
    nis: string
    nama: string
    kelas: string
  }
  paidMonthsList: PaidMonthItem[]
}

export function InvoicePrintDialog({
  open,
  onClose,
  siswa,
  paidMonthsList,
}: InvoicePrintDialogProps) {
  const [selected, setSelected] = React.useState<string[]>([])

  // Pre-select all on open
  React.useEffect(() => {
    if (open) {
      setSelected(paidMonthsList.map((i) => i.bulan))
    }
  }, [open, paidMonthsList])

  const toggleItem = (bulan: string) => {
    setSelected((prev) =>
      prev.includes(bulan) ? prev.filter((b) => b !== bulan) : [...prev, bulan]
    )
  }

  const totalSelected = paidMonthsList
    .filter((i) => selected.includes(i.bulan))
    .reduce((sum, i) => sum + i.nominal, 0)

  const handlePrint = () => {
    const selectedData = paidMonthsList.filter((i) => selected.includes(i.bulan))
    if (selectedData.length === 0) return

    const invoiceNo = `INV-SPP-${siswa.nis}-${Date.now().toString().slice(-6)}`
    const printDate = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })

    const invoiceHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Invoice_SPP_${siswa.nama.replace(/[^a-zA-Z0-9]/g, "_")}_${siswa.nis}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', system-ui, sans-serif; color: #1e293b; background: white; padding: 40px; font-size: 13px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { font-size: 22px; color: #881337; font-weight: 800; }
    .header p { font-size: 11px; color: #64748b; margin-top: 4px; }
    .header-right { text-align: right; }
    .header-right h2 { font-size: 20px; font-weight: 700; }
    .header-right p { font-size: 11px; color: #64748b; margin-top: 3px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
    .info-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px 16px; border-radius: 10px; }
    .info-box .label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; margin-bottom: 8px; }
    .info-box p { font-size: 12px; color: #475569; margin-bottom: 3px; }
    .info-box strong { color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    thead tr { background: #f8fafc; }
    th { padding: 10px 12px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; border-bottom: 1px solid #e2e8f0; }
    th.right { text-align: right; }
    td { padding: 13px 12px; font-size: 12px; border-bottom: 1px solid #f1f5f9; color: #334155; }
    td.bold { font-weight: 600; color: #0f172a; }
    td.mono { font-family: monospace; font-size: 11px; }
    td.right { text-align: right; }
    .total-row td { border-bottom: none; border-top: 2px solid #e2e8f0; padding-top: 14px; font-weight: 700; color: #475569; }
    .total-row .amount { font-size: 15px; font-weight: 800; color: #881337; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 50px; }
    .stamp { border: 2px dashed #cbd5e1; border-radius: 8px; padding: 10px 22px; text-align: center; color: #94a3b8; font-size: 12px; font-weight: 700; text-transform: uppercase; }
    .signature { text-align: right; width: 200px; font-size: 11px; }
    .signature .line { border-bottom: 1px solid #94a3b8; height: 56px; margin: 6px 0; }
    @media print { body { padding: 30px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>RUMAH TAHSIN AL FATIH</h1>
      <p>Jl. Kompleks Masjid Al Fatih, Bandung&nbsp;|&nbsp;Telp: 0899-1234-5678</p>
    </div>
    <div class="header-right">
      <h2>INVOICE</h2>
      <p>No: ${invoiceNo}</p>
      <p>Tanggal: ${printDate}</p>
    </div>
  </div>
  <div class="info-grid">
    <div class="info-box">
      <div class="label">Ditagihkan Kepada</div>
      <p>Nama Siswa: <strong>${siswa.nama}</strong></p>
      <p>NIS: <strong style="font-family:monospace">${siswa.nis}</strong></p>
      <p>Kelas: <strong>${siswa.kelas}</strong></p>
    </div>
    <div class="info-box">
      <div class="label">Metode Pembayaran</div>
      <p>Metode: <strong>Transfer Bank</strong></p>
      <p>Rekening: <strong>BSN - 7088 2024 0001</strong></p>
      <p>Atas Nama: <strong>Yayasan Al Fatih</strong></p>
    </div>
  </div>
  <table>
    <thead><tr>
      <th style="width:40px">No</th>
      <th>Item Pembayaran SPP</th>
      <th>ID Transaksi</th>
      <th>Tanggal Bayar</th>
      <th class="right">Nominal</th>
    </tr></thead>
    <tbody>
      ${selectedData
        .map(
          (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td class="bold">SPP Bulan ${item.namaBulan}</td>
        <td class="mono">${item.trx_id}</td>
        <td>${new Date(item.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</td>
        <td class="right bold">${formatRupiah(item.nominal)}</td>
      </tr>`
        )
        .join("")}
      <tr class="total-row">
        <td colspan="4" class="right">GRAND TOTAL</td>
        <td class="right amount">${formatRupiah(totalSelected)}</td>
      </tr>
    </tbody>
  </table>
  <div class="footer">
    <div class="stamp">LUNAS<br/><small style="font-size:8px;font-weight:400">Rumah Tahsin Al Fatih</small></div>
    <div class="signature">
      <p style="color:#94a3b8">Bandung, ${printDate}</p>
      <p style="font-weight:700">Bendahara,</p>
      <div class="line"></div>
      <p style="color:#64748b">Rumah Tahsin Al Fatih</p>
    </div>
  </div>
  <script>
    window.onload = function() { window.print(); window.onafterprint = function() { window.close(); }; };
  </script>
</body>
</html>`

    const iframe = document.createElement("iframe")
    iframe.style.cssText = "position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:none;visibility:hidden;"
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument || iframe.contentWindow!.document
    doc.open()
    doc.write(invoiceHtml)
    doc.close()
    iframe.contentWindow!.onafterprint = () => iframe.remove()
    setTimeout(() => { if (document.body.contains(iframe)) iframe.remove() }, 60000)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="max-w-md w-[90vw] rounded-2xl shadow-xl border border-border/15 bg-card p-6"
        data-testid="invoice-print-dialog"
      >
        <DialogTitle className="text-lg font-black text-foreground">Cetak Invoice SPP</DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground">
          Pilih bulan-bulan yang ingin dimasukkan ke dalam cetakan invoice.
        </DialogDescription>

        <div className="mt-4 space-y-4">
          {/* Selection controls */}
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-foreground">Daftar Bulan SPP Terbayar</span>
            <div className="flex gap-2">
              <button
                onClick={() => setSelected(paidMonthsList.map((i) => i.bulan))}
                className="text-primary hover:text-primary/80 font-bold"
              >
                Pilih Semua
              </button>
              <span className="text-border">|</span>
              <button
                onClick={() => setSelected([])}
                className="text-muted-foreground hover:text-foreground font-bold"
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
              const isChecked = selected.includes(item.bulan)
              return (
                <div
                  key={item.bulan}
                  onClick={() => toggleItem(item.bulan)}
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
          <Button onClick={onClose} variant="outline" className="flex-1 rounded-xl font-bold">
            Batal
          </Button>
          <Button
            onClick={handlePrint}
            disabled={selected.length === 0}
            data-testid="btn-cetak-invoice"
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-black gap-1.5"
          >
            <Printer className="w-4 h-4" /> Cetak
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

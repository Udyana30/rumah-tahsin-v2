"use client"

import * as React from "react"
import { IconWhatsApp } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kelas, SppPerKelasRow } from "../../types"

interface ReminderSppDialogProps {
  student: SppPerKelasRow | null
  onClose: () => void
  selectedYear: number
  kelasList: Kelas[]
  waConfig: any
  INDO_MONTHS_SHORT: string[]
  INDO_MONTHS_LONG: string[]
}

const formatWaNumber = (num: string | null) => {
  if (!num) return ""
  let clean = num.replace(/\D/g, "")
  if (clean.startsWith("0")) {
    clean = "62" + clean.slice(1)
  }
  if (!clean.startsWith("62") && clean.length > 0) {
    clean = "62" + clean
  }
  return clean
}

const isBeforeRegistration = (
  monthIndex: number,
  year: number,
  tanggalDaftar: string | null
) => {
  if (!tanggalDaftar) return false
  const regDate = new Date(tanggalDaftar)
  const targetDate = new Date(year, monthIndex, 28) // check end of target month
  return targetDate < regDate
}

export function ReminderSppDialog({
  student,
  onClose,
  selectedYear,
  kelasList,
  waConfig,
  INDO_MONTHS_SHORT,
  INDO_MONTHS_LONG,
}: ReminderSppDialogProps) {
  const [selectedMonths, setSelectedMonths] = React.useState<number[]>([])

  // Calculate unpaid months for this student
  const unpaid = React.useMemo(() => {
    if (!student) return []
    return Array.from({ length: 12 }, (_, index) => index).filter((index) => {
      const status = student.pembayaran[index]
      const isBeforeReg = isBeforeRegistration(index, selectedYear, student.tanggalDaftar)
      return status === 0 && !isBeforeReg
    })
  }, [student, selectedYear])

  // Reset selected months to empty list when dialog is first opened
  React.useEffect(() => {
    if (student) {
      setSelectedMonths([])
    }
  }, [student])

  if (!student) return null

  const classObj = kelasList.find((k) => k.nama === student.kelas)
  const classRate = classObj?.biaya ?? 150000
  const totalAmount = selectedMonths.length * classRate

  const handleSend = () => {
    if (selectedMonths.length === 0) return

    const sortedSelected = [...selectedMonths].sort((a, b) => a - b)
    const formatRupiah = (val: number) => {
      return "Rp " + val.toLocaleString("id-ID")
    }

    const padR = (str: any, len: number) => String(str).padEnd(len)
    const padL = (str: any, len: number) => String(str).padStart(len)

    const line = "-".repeat(38)
    const headerRow  = `| ${padR("No", 3)}| ${padR("Bulan", 12)}| ${padL("Nominal", 14)} |`
    const divider    = `|${"-".repeat(4)}|${"-".repeat(13)}|${"-".repeat(16)}|`

    const dataRows = sortedSelected.map((idx, no) => {
      return `| ${padR(no + 1, 3)}| ${padR(INDO_MONTHS_LONG[idx], 12)}| ${padL(formatRupiah(classRate), 14)} |`
    })

    const totalRow = `| ${padR("", 3)}| ${padR("*TOTAL*", 12)}| ${padL(formatRupiah(totalAmount), 14)} |`

    const tableStr = [line, headerRow, divider, ...dataRows, divider, totalRow, line].join("\n")

    let template = waConfig?.templates?.reminder_table || `Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}* (NIS: {nis})\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan tagihan SPP yang belum diselesaikan untuk tahun {tahun}:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n\n*Rincian Tagihan SPP:*\n\`\`\`\n{tabel_tagihan}\n\`\`\`\n\nPembayaran via transfer ke:\nBank BSN *7088 2024 0001*\na.n. *Yayasan Al Fatih*\n\nSetelah transfer, mohon kirimkan bukti pembayaran ke nomor ini.\n\nSyukran jazakumullah khairan.`

    template = template
      .replaceAll("{nama}", student.nama)
      .replaceAll("{nis}", student.nis)
      .replaceAll("{kelas}", student.kelas || "-")
      .replaceAll("{tahun}", String(selectedYear))
      .replaceAll("{tabel_tagihan}", tableStr)

    const formattedWa = formatWaNumber(student.whatsapp)
    window.open(`https://wa.me/${formattedWa}?text=${encodeURIComponent(template)}`, "_blank")
    onClose()
  }

  return (
    <Dialog open={!!student} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="bg-[#f0f2f8]/95 dark:bg-[#161b25]/95 border-border/15 max-w-md rounded-2xl p-6 shadow-xl">
        <DialogHeader className="pb-3 border-b border-border/10">
          <DialogTitle className="text-sm font-black uppercase tracking-wider text-foreground flex items-center gap-2">
            <IconWhatsApp className="w-5 h-5 text-emerald-500" />
            <span>Kirim Pengingat Tagihan SPP</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          {/* Student details only */}
          <div className="bg-card/50 border border-border/10 rounded-xl p-3 space-y-1.5 shadow-inner">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-bold">Siswa:</span>
              <span className="font-bold text-foreground">{student.nama}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-bold">NIS:</span>
              <span className="font-mono text-foreground">{student.nis}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-bold">Kelas:</span>
              <span className="font-bold text-foreground">{student.kelas || "—"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-bold">No. WhatsApp:</span>
              <span className="font-bold text-foreground">{student.whatsapp || "—"}</span>
            </div>
          </div>

          {/* Month checkboxes grid */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Pilih Bulan Tunggakan
              </label>
              {unpaid.length > 0 && (
                <div className="flex items-center gap-2 select-none">
                  {selectedMonths.length === unpaid.length ? (
                    <button
                      type="button"
                      onClick={() => setSelectedMonths([])}
                      className="text-[9px] font-bold text-muted-foreground hover:text-foreground transition-all"
                    >
                      Hapus Semua
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedMonths(unpaid)}
                      className="text-[9px] font-bold text-primary hover:underline transition-all"
                    >
                      Pilih Semua
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {unpaid.map((index) => {
                const isChecked = selectedMonths.includes(index)
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => {
                      setSelectedMonths((prev) =>
                        prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
                      )
                    }}
                    className={`py-1.5 rounded-lg border text-[11px] text-center transition-all font-bold ${
                      isChecked
                        ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/10 active:scale-95"
                        : "bg-card text-muted-foreground border-border/15 hover:bg-muted/50 active:scale-95"
                    }`}
                  >
                    {INDO_MONTHS_SHORT[index]}
                  </button>
                )
              })}
              {unpaid.length === 0 && (
                <div className="col-span-4 text-center text-muted-foreground italic py-2">
                  Tidak ada bulan tunggakan
                </div>
              )}
            </div>
          </div>

          {/* Total Calculation (Tariff calculated automatically) */}
          <div className="bg-primary/5 border border-primary/10 rounded-xl p-3 flex justify-between items-center">
            <div>
              <div className="text-[10px] font-black uppercase text-primary">Total Tagihan</div>
              <div className="text-xs text-muted-foreground font-semibold mt-0.5">
                {selectedMonths.length} Bulan SPP (@ Rp {classRate.toLocaleString("id-ID")})
              </div>
            </div>
            <div className="text-base font-black text-primary">
              Rp {totalAmount.toLocaleString("id-ID")}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1 rounded-xl text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleSend}
              variant="success"
              disabled={selectedMonths.length === 0}
              className="flex-1 rounded-xl text-xs font-bold transition-all"
            >
              Kirim ke WA
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

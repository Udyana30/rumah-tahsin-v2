"use client"

import { LoadingSpinner } from "@/components/loading-spinner"

import * as React from "react"
import useSWR from "swr"
import { Phone, Save, Loader2, Info, Code, Tag, Sparkles, RotateCcw, HelpCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SectionHeader } from "../SectionHeader"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { IconWhatsApp } from "@/components/icons"

interface TemplateMeta {
  label: string
  desc: string
  placeholder: string
  variables: { tag: string; desc: string }[]
  sampleData: Record<string, string>
}

const TEMPLATE_LABELS: Record<string, TemplateMeta> = {
  siswa_kontak: {
    label: "Kontak Siswa",
    desc: "Sapaan umum saat menghubungi siswa aktif dari halaman Data Siswa.",
    placeholder: "Assalamu'alaikum {nama},",
    variables: [
      { tag: "{nama}", desc: "Nama Lengkap Siswa" },
    ],
    sampleData: {
      nama: "Ahmad Fauzi",
    },
  },
  invoice: {
    label: "Tagihan Biaya Pendaftaran",
    desc: "Dikirim saat pendaftar selesai mengisi formulir dan menunggu transfer biaya pendaftaran.",
    placeholder: "Assalamu'alaikum {nama},\n\nTerima kasih telah melakukan pendaftaran di kelas {kelas} di Rumah Tahsin Al Fatih.\n\nBerikut detail pendaftaran Anda:\n- ID Pendaftaran: {id_pendaftaran}\n- Nama Calon Siswa: {nama}\n- Kelas Tujuan: {kelas}\n- Total Pembayaran: {nominal}\n\nSilakan selesaikan pembayaran dan unggah bukti transfer melalui tautan pendaftaran berikut:\n{daftar_url}\n\nTerima kasih.",
    variables: [
      { tag: "{nama}", desc: "Nama Calon Siswa" },
      { tag: "{id_pendaftaran}", desc: "ID Registrasi Pendaftaran" },
      { tag: "{kelas}", desc: "Nama Kelas Pendaftaran" },
      { tag: "{nominal}", desc: "Total Biaya Pendaftaran" },
      { tag: "{daftar_url}", desc: "Link Halaman Status Pendaftaran" },
    ],
    sampleData: {
      nama: "Ahmad Fauzi",
      id_pendaftaran: "PD-20260707-0001",
      kelas: "Tahsin Dasar",
      nominal: "Rp 150.000",
      daftar_url: "https://tahsin-alfatih.id/daftar/status/PD-20260707-0001",
    },
  },
  rejection: {
    label: "Penolakan Pendaftaran Siswa",
    desc: "Dikirim saat admin menolak bukti transfer atau berkas pendaftaran calon siswa.",
    placeholder: "Assalamu'alaikum {nama},\n\nMohon maaf, bukti pembayaran pendaftaran Anda dengan ID {id_pendaftaran} untuk kelas {kelas} di Rumah Tahsin Al Fatih ditolak oleh admin dengan alasan:\n\n\"{alasan}\"\n\nSilakan unggah kembali bukti transfer yang benar melalui tautan berikut:\n{daftar_url}\n\nTerima kasih.",
    variables: [
      { tag: "{nama}", desc: "Nama Calon Siswa" },
      { tag: "{id_pendaftaran}", desc: "ID Registrasi Pendaftaran" },
      { tag: "{kelas}", desc: "Nama Kelas Pendaftaran" },
      { tag: "{alasan}", desc: "Alasan Penolakan dari Admin" },
      { tag: "{daftar_url}", desc: "Link Halaman Status Pendaftaran" },
    ],
    sampleData: {
      nama: "Ahmad Fauzi",
      id_pendaftaran: "PD-20260707-0001",
      kelas: "Tahsin Dasar",
      alasan: "Bukti transfer kurang jelas atau blur",
      daftar_url: "https://tahsin-alfatih.id/daftar/status/PD-20260707-0001",
    },
  },
  confirm: {
    label: "Konfirmasi Pendaftaran Siswa",
    desc: "Pesan konfirmasi pendaftaran yang dikirimkan saat pendaftaran siswa baru disetujui.",
    placeholder: "Assalamu'alaikum {nama}, kami dari panitia pendaftaran Rumah Tahsin Al Fatih ingin mengonfirmasi pendaftaran Anda.",
    variables: [
      { tag: "{nama}", desc: "Nama Calon Siswa" },
      { tag: "{id_pendaftaran}", desc: "ID Registrasi Pendaftaran" },
      { tag: "{kelas}", desc: "Nama Kelas Pendaftaran" },
    ],
    sampleData: {
      nama: "Ahmad Fauzi",
      id_pendaftaran: "PD-20260707-0001",
      kelas: "Tahsin Dasar",
    },
  },
  spp_rejection: {
    label: "Penolakan Pembayaran SPP",
    desc: "Pesan pemberitahuan saat pembayaran SPP santri ditolak oleh admin.",
    placeholder: `Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nMohon maaf, pembayaran SPP untuk bulan *{bulan}* sejumlah *{nominal}* ditolak oleh admin dengan alasan:\n\n"{alasan}"\n\nSilakan lakukan pembayaran ulang dan unggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.`,
    variables: [
      { tag: "{nama}", desc: "Nama Lengkap Siswa" },
      { tag: "{bulan}", desc: "Bulan SPP yang Dibayar" },
      { tag: "{nominal}", desc: "Nominal Pembayaran SPP" },
      { tag: "{alasan}", desc: "Alasan Penolakan dari Admin" },
      { tag: "{portal_url}", desc: "Link Portal Pembayaran SPP (/spp)" },
    ],
    sampleData: {
      nama: "Ahmad Fauzi",
      bulan: "Juli 2026",
      nominal: "Rp 150.000",
      alasan: "Bukti transfer kurang jelas / buram",
      portal_url: "https://tahsin-alfatih.id/spp",
    },
  },
  reminder_simple: {
    label: "Notifikasi Tunggakan SPP",
    desc: "Pesan pengingat singkat tunggakan SPP santri dari dasbor atau mode tunggakan.",
    placeholder: `Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan pengingat tagihan SPP yang belum diselesaikan:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Bulan Tunggakan SPP:*\n{bulan}\n\n*Total Tagihan: {nominal}* ({tunggakan_count} bulan)\n\nMohon untuk melakukan pembayaran dan mengunggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.`,
    variables: [
      { tag: "{nama}", desc: "Nama Lengkap Siswa" },
      { tag: "{kelas}", desc: "Kelas Siswa" },
      { tag: "{kelompok}", desc: "Nama Kelompok Belajar Siswa" },
      { tag: "{bulan}", desc: "Bulan Tunggakan SPP" },
      { tag: "{nominal}", desc: "Total Nominal Tagihan SPP" },
      { tag: "{tunggakan_count}", desc: "Jumlah Bulan Tunggakan" },
      { tag: "{portal_url}", desc: "Link Portal Pembayaran SPP (/spp)" },
    ],
    sampleData: {
      nama: "Ahmad Fauzi",
      kelas: "Tahsin Dasar",
      kelompok: "Kelompok A1",
      bulan: "Juli - Desember 2025, Januari dan Februari 2026",
      nominal: "Rp 1.200.000",
      tunggakan_count: "8",
      portal_url: "https://tahsin-alfatih.id/spp",
    },
  },
  reminder_table: {
    label: "Tabel Rincian SPP Bulanan",
    desc: "Pesan rincian tagihan tunggakan SPP per bulan dari halaman status SPP santri.",
    placeholder: `Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}* (NIS: {nis})\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan tagihan SPP yang belum diselesaikan untuk tahun {tahun}:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Rincian Tagihan SPP:*\n{tabel_tagihan}\n\nPembayaran via transfer ke:\nBank BSN *7088 2024 0001*\na.n. *Rumah Tahsin Al Fatih*\n\nSetelah transfer, mohon unggah bukti pembayaran melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.`,
    variables: [
      { tag: "{nama}", desc: "Nama Siswa" },
      { tag: "{nis}", desc: "Nomor Induk Siswa" },
      { tag: "{kelas}", desc: "Kelas Siswa" },
      { tag: "{kelompok}", desc: "Nama Kelompok Belajar Siswa" },
      { tag: "{tahun}", desc: "Tahun Tagihan" },
      { tag: "{tabel_tagihan}", desc: "Daftar rincian tunggakan SPP (digenerate otomatis)" },
      { tag: "{portal_url}", desc: "Link Portal Pembayaran SPP (/spp)" },
    ],
    sampleData: {
      nama: "Ahmad Fauzi",
      nis: "2026070001",
      kelas: "Tahsin Dasar",
      kelompok: "Kelompok A1",
      tahun: "2026",
      tabel_tagihan: `1. Juli — *Rp 150.000*\n2. Agustus — *Rp 150.000*\n\n*Total: Rp 300.000* (2 bulan)`,
      portal_url: "https://tahsin-alfatih.id/spp",
    },
  },
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

// WhatsApp Formatting Helper (*bold*, _italic_, `code`)
function renderWhatsAppFormatted(rawText: string, sampleData: Record<string, string>) {
  if (!rawText) return null

  // 1. Substitute dynamic variables with sample data
  let text = rawText
  Object.entries(sampleData).forEach(([k, v]) => {
    text = text.replaceAll(`{${k}}`, v)
  })

  // 2. Parse lines
  const lines = text.split("\n")

  return lines.map((line, lIdx) => {
    // Split by inline formatting tokens: `code`, *bold*, _italic_
    const parts = line.split(/(`[^`]+`|\*[^*]+\*|_[^_]+_)/g)

    return (
      <React.Fragment key={lIdx}>
        {parts.map((part, pIdx) => {
          if (part.startsWith("`") && part.endsWith("`")) {
            const codeContent = part.slice(1, -1)
            return (
              <code
                key={pIdx}
                className="bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 px-1 py-0.5 rounded font-mono text-[11px] border border-emerald-500/20 whitespace-pre block my-1"
              >
                {codeContent}
              </code>
            )
          }
          if (part.startsWith("*") && part.endsWith("*")) {
            return <strong key={pIdx} className="font-bold text-foreground dark:text-white">{part.slice(1, -1)}</strong>
          }
          if (part.startsWith("_") && part.endsWith("_")) {
            return <em key={pIdx} className="italic">{part.slice(1, -1)}</em>
          }
          return part
        })}
        {lIdx < lines.length - 1 && <br />}
      </React.Fragment>
    )
  })
}

export function WhatsAppTab() {
  const { data: initialData, isLoading: fetching, mutate } = useSWR(
    "/api/settings/whatsapp",
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    }
  )

  const [config, setConfig] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(false)
  const [activeKey, setActiveKey] = React.useState<string>("siswa_kontak")
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null)

  React.useEffect(() => {
    if (initialData) {
      setConfig(initialData)
    }
  }, [initialData])

  const handlePhoneChange = (val: string) => {
    setConfig((c: any) => ({ ...c, admin_phone: val }))
  }

  const handleTemplateChange = (key: string, val: string) => {
    setConfig((c: any) => ({ ...c, templates: { ...c.templates, [key]: val } }))
  }

  const handleResetActiveTemplate = () => {
    const meta = TEMPLATE_LABELS[activeKey]
    if (!meta || !config) return

    // Update local state with default placeholder
    const newTemplates = { ...config.templates, [activeKey]: meta.placeholder }
    setConfig((c: any) => ({ ...c, templates: newTemplates }))

    toast.success(`Template "${meta.label}" berhasil dikembalikan ke format bawaan`)
  }

  const insertVariable = (tag: string) => {
    const el = textareaRef.current
    const currentText = config?.templates?.[activeKey] ?? TEMPLATE_LABELS[activeKey]?.placeholder ?? ""

    if (!el) {
      handleTemplateChange(activeKey, currentText + " " + tag)
      return
    }

    const start = el.selectionStart ?? currentText.length
    const end = el.selectionEnd ?? currentText.length
    const newText = currentText.substring(0, start) + tag + currentText.substring(end)

    handleTemplateChange(activeKey, newText)

    setTimeout(() => {
      el.focus()
      const newPos = start + tag.length
      el.setSelectionRange(newPos, newPos)
    }, 50)
  }

  const executeSave = async () => {
    if (!config) return
    setLoading(true)
    try {
      const res = await fetch("/api/settings/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_phone: config.admin_phone, templates: config.templates }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      toast.success("Konfigurasi WhatsApp berhasil disimpan")
      mutate()
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan konfigurasi")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveClick = () => {
    if (!config) return
    setConfirmOpen(true)
  }

  const currentMeta = TEMPLATE_LABELS[activeKey] || TEMPLATE_LABELS.siswa_kontak
  const currentRawText = config?.templates?.[activeKey] ?? currentMeta.placeholder

  // Current time for chat bubble
  const previewTime = React.useMemo(() => {
    const d = new Date()
    const hh = String(d.getHours()).padStart(2, "0")
    const mm = String(d.getMinutes()).padStart(2, "0")
    return `${hh}:${mm}`
  }, [])

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<IconWhatsApp variant="outline" className="w-4 h-4 text-primary" />}
        title="Template WhatsApp"
        desc="Konfigurasi nomor admin dan template pesan otomatis yang digunakan untuk notifikasi kepada wali murid dan siswa."
      />

      {fetching ? (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner label="Memuat Template WhatsApp..." size="sm" />
        </div>
      ) : config ? (
        <div className="space-y-6">
          {/* TOP ROW: Nomor WhatsApp Admin (Left) & Pilih Template Pesan Options (Right) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            
            {/* TOP LEFT (col-span-5): Nomor WhatsApp Bendahara Card */}
            <div className="xl:col-span-5 flex flex-col">
              <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm h-full flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-foreground tracking-tight">
                    Nomor WhatsApp Bendahara
                  </h3>

                  <Input
                    type="tel"
                    inputMode="tel"
                    leftIcon={<IconWhatsApp variant="colored" className="w-4.5 h-4.5 shrink-0" />}
                    value={config.admin_phone || ""}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="Masukkan nomor WhatsApp berawalan 62"
                    className="font-mono font-bold placeholder:font-sans placeholder:font-medium rounded-xl text-sm h-11"
                  />
                </div>

                <div className="flex items-start gap-2.5 rounded-xl bg-muted/40 dark:bg-white/[0.03] border border-border/60 px-3.5 py-2.5 text-[11px] text-muted-foreground leading-relaxed">
                  <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                  <span>
                    Awali kode <b className="text-foreground font-semibold">62</b> tanpa spasi atau tanda hubung. Tujuan utama konfirmasi SPP sekaligus nomor cadangan kelas.
                  </span>
                </div>
              </div>
            </div>

            {/* TOP RIGHT (col-span-7): Pilih Template Pesan Options Card (Scrollable) */}
            <div className="xl:col-span-7 flex flex-col">
              <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm h-full flex flex-col justify-between">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Pilih Template Pesan
                </h4>

                <div className="max-h-[165px] overflow-y-auto pr-1 space-y-2">
                  {Object.entries(TEMPLATE_LABELS).map(([key, meta]) => {
                    const isSelected = activeKey === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveKey(key)}
                        className={cn(
                          "w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer select-none",
                          isSelected
                            ? "border-rose-500/50 bg-rose-500/10 text-rose-900 dark:text-rose-200 font-bold shadow-xs"
                            : "border-border/60 bg-background hover:bg-muted/40 text-foreground font-medium"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-colors",
                            isSelected
                              ? "bg-rose-500/20 border-rose-500/30 text-rose-600 dark:text-rose-400"
                              : "bg-muted border-border/40 text-muted-foreground"
                          )}>
                            <Code className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs sm:text-sm font-semibold">{meta.label}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

          </div>

          {/* BOTTOM ROW: Preview Chat WA (Left) & Template Detail Editor (Right) — Equalized Bottom Height */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">

            {/* BOTTOM LEFT (col-span-5): Preview Tampilan WhatsApp Card */}
            <div className="xl:col-span-5 flex flex-col space-y-2.5">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-1 flex items-center gap-1.5 shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Preview Tampilan WhatsApp
              </h4>

              <div className="flex-1 flex flex-col rounded-2xl overflow-hidden shadow-lg border border-border bg-[#E5DDD5] dark:bg-[#0b141a] transition-all">
                {/* WhatsApp Top Header */}
                <div className="bg-[#075E54] dark:bg-[#1f2c34] text-white px-4 py-3 flex items-center gap-3 shrink-0">
                  <div className="w-9 h-9 rounded-full bg-[#128C7E] dark:bg-[#00a884] text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs border border-white/20">
                    RT
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate leading-tight">Rumah Tahsin Al Fatih</p>
                    <p className="text-[11px] text-white/80 font-medium leading-none mt-0.5">Online</p>
                  </div>
                </div>

                {/* WhatsApp Chat Wall Body — Rich Realtime WhatsApp Formatted Output */}
                <div className="p-4 sm:p-5 flex-1 min-h-[260px] overflow-y-auto bg-[radial-gradient(#0000000a_1px,transparent_1px)] dark:bg-[radial-gradient(#ffffff0d_1px,transparent_1px)] [background-size:16px_16px]">
                  <div className="bg-white dark:bg-[#202c33] text-foreground dark:text-white rounded-2xl rounded-tl-xs p-4 max-w-[94%] shadow-md space-y-2 border border-black/5 dark:border-white/5 animate-in fade-in duration-200">
                    <div className="text-xs sm:text-sm leading-relaxed font-sans select-text">
                      {renderWhatsAppFormatted(currentRawText, currentMeta.sampleData)}
                    </div>
                    <div className="text-[10px] text-muted-foreground dark:text-white/60 text-right font-medium pt-1">
                      {previewTime}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM RIGHT (col-span-7): Template Detail Editor Card */}
            <div className="xl:col-span-7 flex flex-col space-y-2.5">
              {/* Spacer to align top with Preview Tampilan WhatsApp header */}
              <div className="h-4.5 hidden xl:block shrink-0" />

              <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm flex-1 flex flex-col justify-between">
                <div className="space-y-4 flex-1 flex flex-col min-h-0">
                  {/* Header Detail Template with Reset Bawaan Button */}
                  <div className="flex items-start justify-between gap-4 border-b border-border/40 pb-3 shrink-0">
                    <div>
                      <h3 className="text-base font-black text-foreground">
                        {currentMeta.label}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {currentMeta.desc}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResetActiveTemplate}
                      className="rounded-xl h-8 text-xs font-bold border-border/80 text-muted-foreground hover:text-foreground gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
                      Reset Bawaan
                    </Button>
                  </div>

                  {/* Textarea Input (Dynamic vertical stretching) */}
                  <div className="space-y-1.5 flex-1 flex flex-col min-h-0">
                    <label className="text-xs font-medium text-foreground/80 shrink-0">
                      Edit Pesan
                    </label>
                    <textarea
                      ref={textareaRef}
                      value={config.templates?.[activeKey] ?? ""}
                      onChange={(e) => handleTemplateChange(activeKey, e.target.value)}
                      placeholder={currentMeta.placeholder}
                      className="w-full flex-1 min-h-[170px] text-xs sm:text-sm rounded-xl border border-border bg-background p-3.5 resize-y focus:outline-none focus:ring-2 focus:ring-primary/30 font-sans leading-relaxed shadow-xs"
                    />
                  </div>
                </div>

                {/* Dynamic Variables Helper Box (Rose/Red Tinted Container) */}
                <div className="bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20 rounded-xl p-3.5 space-y-2 shrink-0 mt-2">
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    Variabel Dinamis (Klik untuk Memasukkan)
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {currentMeta.variables.map((v) => (
                      <button
                        key={v.tag}
                        type="button"
                        onClick={() => insertVariable(v.tag)}
                        title={v.desc}
                        className="inline-flex items-center text-xs font-mono font-bold bg-card hover:bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 px-2.5 py-1 rounded-lg transition-all shadow-2xs cursor-pointer"
                      >
                        {v.tag}
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* Footer Save Button */}
          <div className="flex justify-end pt-4 border-t border-border">
            <Button
              onClick={handleSaveClick}
              disabled={loading || fetching}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold px-6 h-10 shadow-md gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Simpan Konfigurasi
            </Button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Simpan Konfigurasi WhatsApp?"
        description="Apakah Anda yakin ingin menyimpan perubahan pada nomor admin dan template pesan WhatsApp?"
        confirmText="Ya, Simpan Konfigurasi"
        variant="primary"
        loading={loading}
        onConfirm={executeSave}
      />
    </div>
  )
}

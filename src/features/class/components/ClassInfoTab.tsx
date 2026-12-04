import * as React from "react"
import { useRouter } from "next/navigation"
import { Trash2, ImageIcon, Upload, Loader2, Calendar, Plus, UploadCloud, GitFork, AlertCircle, Edit3 } from "lucide-react"
import { toast } from "sonner"
import axios from "axios"
import { Button } from "@/components/ui/button"
import { Input, NumberInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select"
import { useClassList } from "../hooks/useClassList"
import { Kelas, Periode } from "../types"
import { WEEKDAYS, CONFIRM_MESSAGES } from "../class.constants"
import { slugify } from "../class.utils"
import { FileUpload } from "@/components/ui/file-upload"
import { ImageCard } from "@/components/ui/image-card"
import { resolveImageUrl } from "@/lib/image-utils"
import { formatRupiah } from "@/utils/currency-utils"
import { DatePicker } from "@/components/ui/date-picker"
import { InfoTooltip } from "@/components/ui/tooltip"
import { IconWhatsApp } from "@/components/icons"

function ddmmyyyyToYmd(ddmmyyyy: string): string {
  if (!ddmmyyyy) return ""
  const parts = ddmmyyyy.split("-")
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`
  }
  return ddmmyyyy
}

function ymdToDdmmyyyy(ymd: string): string {
  if (!ymd) return ""
  const parts = ymd.split("-")
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`
  }
  return ymd
}

interface ClassInfoTabProps {
  kelas: Kelas
  periodes: Periode[]
  isStaff: boolean
  infoState: Partial<Kelas>
  setInfoState: React.Dispatch<React.SetStateAction<Partial<Kelas>>>
  pendingFiles: Map<string, File>
  setPendingFiles: React.Dispatch<React.SetStateAction<Map<string, File>>>
  deletedUrls: Set<string>
  setDeletedUrls: React.Dispatch<React.SetStateAction<Set<string>>>
  onDelete: () => Promise<void>
  triggerConfirm: (
    title: string,
    description: string,
    onConfirm: () => void,
    confirmText?: string,
    variant?: "default" | "destructive"
  ) => void
  updateKelas: (payload: Partial<Kelas>) => Promise<any>
}

export function ClassInfoTab({ 
  kelas, 
  periodes, 
  isStaff, 
  infoState, 
  setInfoState,
  pendingFiles,
  setPendingFiles,
  deletedUrls,
  setDeletedUrls,
  onDelete,
  triggerConfirm,
  updateKelas
}: ClassInfoTabProps) {
  const router = useRouter()
  const { classes: availableClasses = [] } = useClassList()
  const [uploading, setUploading] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const [sessionTimestamp] = React.useState(() => Date.now())

  // Fee Adjustment Modal states
  const [feeModalOpen, setFeeModalOpen] = React.useState(false)
  const [tempBiaya, setTempBiaya] = React.useState(0)
  const initialEffectiveDate = React.useMemo(() => {
    const raw = infoState.biayaBerlakuMulai || kelas.biayaBerlakuMulai
    if (!raw) {
      const now = new Date()
      return `01-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`
    }
    const d = new Date(raw)
    if (isNaN(d.getTime())) {
      return typeof raw === "string" ? raw : "01-08-2026"
    }
    return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
  }, [infoState, kelas])

  const [effectiveDate, setEffectiveDate] = React.useState(initialEffectiveDate)
  const [tempEffectiveDate, setTempEffectiveDate] = React.useState("")

  React.useEffect(() => {
    setEffectiveDate(initialEffectiveDate)
  }, [initialEffectiveDate])

  // Map values from parent state, falling back directly to fetched `kelas` data to prevent 1-frame hydration flicker
  const nama = infoState.nama !== undefined ? infoState.nama : (kelas?.nama ?? "")
  const biaya = infoState.biaya !== undefined ? infoState.biaya : (kelas?.biaya ?? 0)
  const kapasitas = infoState.kapasitas !== undefined ? infoState.kapasitas : (kelas?.kapasitas ?? 30)
  const periodeId = (infoState.periodeId !== undefined ? infoState.periodeId : (kelas?.periodeId || "global")) || "global"
  const deskripsi = (infoState.deskripsi !== undefined ? infoState.deskripsi : (kelas?.deskripsi ?? "")) || ""
  const instruksi = (infoState.instruksi !== undefined ? infoState.instruksi : (kelas?.instruksi ?? "")) || ""
  const nomorAdmin = (infoState.nomorAdmin !== undefined ? infoState.nomorAdmin : (kelas?.nomorAdmin ?? "")) || ""
  const aktif = infoState.aktif !== undefined ? infoState.aktif : (kelas?.aktif ?? false)
  const gambarUrls = infoState.gambarUrls !== undefined ? infoState.gambarUrls : (kelas?.gambarUrls ?? [])
  const jadwal = infoState.jadwal !== undefined ? infoState.jadwal : (Array.isArray(kelas?.jadwal) ? kelas.jadwal : [])
  const prerequisiteIds = infoState.prerequisiteIds !== undefined ? infoState.prerequisiteIds : (kelas?.prerequisiteIds ?? [])

  // Filter out current class from prerequisite options
  const classOptions: MultiSelectOption[] = React.useMemo(() => {
    return availableClasses
      .filter((c) => c.id !== kelas.id)
      .map((c) => ({
        value: c.id,
        label: c.nama,
        description: `Kapasitas: ${c.kapasitas} siswa`
      }))
  }, [availableClasses, kelas.id])

  const prerequisiteClasses = React.useMemo(() => {
    return (prerequisiteIds || []).map((pid) => {
      const foundInAvailable = availableClasses.find((c) => c.id === pid)
      if (foundInAvailable) return foundInAvailable
      const foundInKelas = (kelas?.prerequisiteClasses as any[])?.find((c: any) => c.id === pid)
      if (foundInKelas) return foundInKelas
      return { id: pid, nama: pid, slug: pid }
    })
  }, [prerequisiteIds, availableClasses, kelas?.prerequisiteClasses])

  // Compute slug automatically from name
  const slug = React.useMemo(() => slugify(nama), [nama])

  const toggleDay = (day: string) => {
    const nextJadwal = jadwal.includes(day) 
      ? jadwal.filter((d: string) => d !== day) 
      : [...jadwal, day]
    setInfoState((prev) => ({ ...prev, jadwal: nextJadwal }))
  }

  const handleSelectAllDays = () => {
    const isAllSelected = WEEKDAYS.every((day) => jadwal.includes(day))
    setInfoState((prev) => ({
      ...prev,
      jadwal: isAllSelected ? [] : [...WEEKDAYS]
    }))
  }

  const handleSelectWeekdays = () => {
    const weekdays = WEEKDAYS.slice(0, 5)
    const isWeekdaysSelected = weekdays.every((day) => jadwal.includes(day)) && 
                               !jadwal.includes(WEEKDAYS[5]) && 
                               !jadwal.includes(WEEKDAYS[6])
    setInfoState((prev) => ({
      ...prev,
      jadwal: isWeekdaysSelected ? [] : weekdays
    }))
  }

  const handleNameChange = (val: string) => {
    const computedSlug = slugify(val)
    setInfoState((prev) => ({ ...prev, nama: val, slug: computedSlug }))
  }

  const handlePeriodChange = (val: string) => {
    setInfoState((prev) => ({ ...prev, periodeId: val }))
  }

  const handleFileUpload = (fileOrEvent: File | React.ChangeEvent<HTMLInputElement>) => {
    const file = fileOrEvent instanceof File 
      ? fileOrEvent 
      : fileOrEvent.target.files?.[0]
    if (!file) return
    
    // Validate image format
    if (!file.type.startsWith("image/")) {
      toast.error("Format File Tidak Sesuai", {
        description: "Hanya file gambar (JPG, PNG, WebP) yang diperbolehkan."
      })
      return
    }

    // Validate size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File Terlalu Besar", {
        description: "Ukuran file pamflet maksimal 5MB."
      })
      return
    }

    // Local-first preview URL buffering (No server API call yet)
    const localUrl = URL.createObjectURL(file)
    setPendingFiles((prev) => {
      const next = new Map(prev)
      next.set(localUrl, file)
      return next
    })

    const nextUrls = [...gambarUrls, localUrl]
    setInfoState((prev) => ({ ...prev, gambarUrls: nextUrls }))
    toast.info("Gambar pamflet ditambahkan ke draf", {
      description: "Klik 'Simpan Form' untuk mengunggah dan menyimpan secara permanen."
    })
  }

  const handleRemoveImage = (idx: number) => {
    const msg = CONFIRM_MESSAGES.deletePamphlet
    triggerConfirm(
      msg.title,
      msg.description,
      () => {
        const targetUrl = gambarUrls[idx]
        if (targetUrl.startsWith("blob:")) {
          // Revoke local object URL and remove from pending files Map
          URL.revokeObjectURL(targetUrl)
          setPendingFiles((prev) => {
            const next = new Map(prev)
            next.delete(targetUrl)
            return next
          })
        } else {
          // Queue existing server URL for deletion upon save
          setDeletedUrls((prev) => {
            const next = new Set(prev)
            next.add(targetUrl)
            return next
          })
        }

        const nextUrls = gambarUrls.filter((_: string, i: number) => i !== idx)
        setInfoState((prev) => ({ ...prev, gambarUrls: nextUrls }))
        toast.info("Gambar pamflet dihapus dari draf", {
          description: "Klik 'Simpan Form' untuk menerapkan penghapusan permanen."
        })
      },
      msg.confirmText,
      "destructive"
    )
  }

  const handleDeleteClass = async () => {
    setDeleting(true)
    try {
      await onDelete()
    } catch (err: any) {
      toast.error("Gagal menghapus kelas", {
        description: err.response?.data?.detail || "Terjadi kesalahan saat menghapus kelas."
      })
    } finally {
      setDeleting(false)
    }
  }

  const handleToggleAktif = (checked: boolean) => {
    setInfoState((prev) => ({ ...prev, aktif: checked }))
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in-50 duration-300" data-testid="class-info-tab">
      
      {/* Column 1 & 2: Primary Form Fields (Tactile Outset Card) */}
      <div className="lg:col-span-2 space-y-6 bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-6 rounded-2xl">
        
        {/* 2x2 Grid for Class Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Class Name */}
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Nama Kelas</Label>
            <Input 
              value={nama} 
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleNameChange(e.target.value)} 
              placeholder="Contoh: Tahsin Lanjutan A"
              className="rounded-xl bg-[#e4e8f1] dark:bg-[#131722] border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_rgba(0,0,0,0.06),inset_-1px_-1px_2.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)] h-10 text-xs font-bold focus-visible:ring-primary/20"
            />
          </div>

          {/* Registration Period Dropdown (Replaced registration slug preview) */}
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Periode Pendaftaran</Label>
            <Select value={periodeId} onValueChange={handlePeriodChange}>
              <SelectTrigger className="w-full rounded-xl bg-[#e4e8f1] dark:bg-[#131722] border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_rgba(0,0,0,0.06),inset_-1px_-1px_2.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)] focus:ring-primary/20 text-xs h-10 font-bold" data-testid="select-periode-kelas">
                <SelectValue placeholder="Pilih Periode" />
              </SelectTrigger>
              <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                <SelectItem value="global" className="text-xs font-bold">
                  Bawaan (Periode Aktif Global)
                </SelectItem>
                {periodes.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-xs font-bold">
                    {p.nama} {p.aktif && " (Aktif)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Monthly Fees - Interactive Tactile Button */}
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Biaya Bulanan</Label>
            <button
              type="button"
              onClick={() => {
                setTempBiaya(biaya)
                setTempEffectiveDate(effectiveDate)
                setFeeModalOpen(true)
              }}
              className="w-full h-10 px-3 rounded-xl bg-[#e4e8f1] dark:bg-[#131722] border border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_rgba(0,0,0,0.06),inset_-1px_-1px_2.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)] flex items-center justify-between hover:border-primary/40 hover:bg-[#dfe4ef] dark:hover:bg-[#181e2b] active:scale-[0.99] transition-all duration-200 cursor-pointer group"
              title="Klik untuk mengubah tarif SPP & bulan efektif"
              data-testid="btn-biaya-bulanan"
            >
              <span className="text-xs font-bold text-foreground">
                {formatRupiah(biaya)}
              </span>
              <span className="text-[10px] font-bold text-muted-foreground bg-black/5 dark:bg-white/5 group-hover:bg-primary/10 group-hover:text-primary group-active:bg-primary/20 px-2 py-0.5 rounded-md transition-all duration-200">
                Berlaku: {effectiveDate}
              </span>
            </button>
          </div>

          {/* Capacity limit */}
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kapasitas Maksimal</Label>
            <NumberInput 
              value={kapasitas} 
              onChange={(val) => setInfoState((prev) => ({ ...prev, kapasitas: val }))}
              min={1}
              max={9999}
              className="rounded-xl bg-[#e4e8f1] dark:bg-[#131722] border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_rgba(0,0,0,0.06),inset_-1px_-1px_2.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)] h-10 text-xs font-bold focus-visible:ring-primary/20"
            />
          </div>
        </div>

        {/* Nomor WhatsApp Admin Kelas */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Nomor WhatsApp Admin Kelas
            </Label>
            <InfoTooltip
              content="Penerima konfirmasi pendaftaran kelas ini (awali kode 62 tanpa spasi/simbol). Jika dikosongkan, otomatis beralih ke nomor pusat di Pengaturan."
            />
          </div>
          <Input
            data-testid="input-edit-nomor-admin-kelas"
            type="tel"
            inputMode="tel"
            leftIcon={<IconWhatsApp variant="colored" className="w-4 h-4 shrink-0" />}
            value={nomorAdmin}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setInfoState((prev) => ({ ...prev, nomorAdmin: e.target.value }))
            }
            placeholder="Masukkan nomor admin..."
            className="rounded-xl bg-[#e4e8f1] dark:bg-[#131722] border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_rgba(0,0,0,0.06),inset_-1px_-1px_2.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)] h-10 text-xs font-bold font-mono placeholder:font-sans placeholder:font-medium focus-visible:ring-primary/20"
          />
        </div>

        {/* Schedule Picker - Full row */}
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-1.5">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Jadwal Belajar</Label>
            <div className="flex items-center gap-3">
              {/* Hari Kerja Template */}
              <button
                type="button"
                onClick={handleSelectWeekdays}
                className="group flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-muted-foreground hover:text-primary transition-all duration-200 cursor-pointer focus:outline-none bg-transparent border-0 p-0"
              >
                <span className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                  WEEKDAYS.slice(0, 5).every((d) => jadwal.includes(d)) &&
                  !jadwal.includes(WEEKDAYS[5]) &&
                  !jadwal.includes(WEEKDAYS[6])
                    ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] scale-110"
                    : "bg-black/20 dark:bg-white/20 group-hover:bg-primary/50"
                }`} />
                Hari Kerja
              </button>

              {/* Separator Dot */}
              <span className="text-black/10 dark:text-white/10 text-[9px]">•</span>

              {/* Semua Hari Template */}
              <button
                type="button"
                onClick={handleSelectAllDays}
                className="group flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-muted-foreground hover:text-primary transition-all duration-200 cursor-pointer focus:outline-none bg-transparent border-0 p-0"
              >
                <span className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                  WEEKDAYS.every((d) => jadwal.includes(d))
                    ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] scale-110"
                    : "bg-black/20 dark:bg-white/20 group-hover:bg-primary/50"
                }`} />
                Semua Hari
              </button>
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 w-full">
            {WEEKDAYS.map((day) => {
              const selected = jadwal.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`w-full py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                    selected
                      ? "bg-gradient-to-r from-primary to-pink-600 text-primary-foreground shadow-[0_2px_4px_rgba(236,72,153,0.3),inset_0_1px_1px_rgba(255,255,255,0.3)]"
                      : "bg-[#e4e8f1] dark:bg-[#131722] text-muted-foreground hover:text-foreground border border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2px_rgba(0,0,0,0.05),inset_-1px_-1px_2px_rgba(255,255,255,0.7)] dark:shadow-[inset_1px_1px_2px_rgba(0,0,0,0.3),inset_-1px_-1px_2px_rgba(255,255,255,0.05)]"
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </div>

        {/* Textarea Descriptions - Full row */}
        <div className="space-y-2">
          <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Deskripsi Kelas</Label>
          <Textarea 
            value={deskripsi} 
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInfoState((prev) => ({ ...prev, deskripsi: e.target.value }))} 
            className="rounded-xl bg-[#e4e8f1] dark:bg-[#131722] border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_rgba(0,0,0,0.06),inset_-1px_-1px_2.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)] text-xs font-bold focus-visible:ring-primary/20"
            rows={3} 
          />
        </div>

        <div className="space-y-2">
          <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Instruksi Pendaftar</Label>
          <Textarea 
            value={instruksi} 
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInfoState((prev) => ({ ...prev, instruksi: e.target.value }))} 
            className="rounded-xl bg-[#e4e8f1] dark:bg-[#131722] border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_rgba(0,0,0,0.06),inset_-1px_-1px_2.5px_rgba(255,255,255,0.7)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)] text-xs font-bold focus-visible:ring-primary/20"
            placeholder="Muncul pada halaman pendaftaran siswa saat mengisi formulir..."
            rows={2} 
          />
        </div>

        {/* Tipe Kelas & Syarat Kelulusan (Hanya tampil untuk Kelas Tingkatan) */}
        {prerequisiteIds.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-black/5 dark:border-white/5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <GitFork className="w-3.5 h-3.5 text-primary" />
                Tipe Kelas & Syarat Kelulusan
              </Label>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                Kelas Tingkatan / Prasyarat
              </span>
            </div>

            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                Kelas ini bertipe <b>Tingkat Lanjut</b> (Inherit). Form pendaftaran publik otomatis diset ke <b>Non-aktif</b> karena peserta harus lulus/aktif dari kelas prasyarat.
              </span>
            </div>

            {isStaff && (
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold text-muted-foreground block">Ubah Syarat Kelas Prasyarat:</Label>
                <MultiSelect
                  options={classOptions}
                  value={prerequisiteIds}
                  onChange={(selected) => {
                    setInfoState((prev) => ({
                      ...prev,
                      prerequisiteIds: selected,
                      aktif: selected.length > 0 ? false : prev.aktif
                    }))
                  }}
                  placeholder="Pilih kelas prasyarat..."
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Column 3: Pamphlet uploads, status switch & delete actions */}
      <div className="flex flex-col gap-6 lg:h-full justify-between">
        
        {/* Pamflet Uploader Box (Tactile Outset Card) */}
        <div className="bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-6 rounded-2xl flex flex-col flex-1 gap-4 overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex-1">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Pamflet / Brosur Informasi
              </Label>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">
                Brosur ini akan tampil di form pendaftaran pendaftar umum.
              </p>
            </div>
            
            {/* Upload Button next to header - only show when there is at least 1 image */}
            {gambarUrls.length > 0 && (
              <label className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl bg-[#e4e8f1] dark:bg-[#131722] shadow-[2px_2px_5px_rgba(0,0,0,0.06),-2px_-2px_5px_rgba(255,255,255,0.7)] dark:shadow-[2px_2px_5px_rgba(0,0,0,0.4),-2px_-2px_5px_rgba(255,255,255,0.05)] hover:scale-105 active:scale-95 border border-black/5 dark:border-white/5 cursor-pointer transition-all">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading}
                />
                {uploading ? (
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 text-primary" />
                )}
              </label>
            )}
          </div>

          {gambarUrls.length === 0 ? (
            <div className="flex-1 flex flex-col min-h-0 w-full">
              <FileUpload
                accept="image/*"
                autoCompress={false}
                maxSizeMB={5}
                multiple={false}
                loading={uploading}
                showProgress={false}
                hideFileList={true}
                onFilesSelected={(files) => {
                  if (files.length > 0) {
                    handleFileUpload(files[0])
                  }
                }}
                className="flex-1 flex flex-col h-full w-full min-h-0"
                dropzoneClassName="p-6 flex-1 flex flex-col justify-center items-center h-full w-full min-h-[220px] transition-all duration-300"
                labelClassName="text-xs font-bold"
                descriptionClassName="text-[10px]"
                placeholder={
                  <>
                    Belum ada pamflet, klik untuk <span className="text-primary hover:underline font-extrabold">Pilih File</span>
                  </>
                }
                description="Maksimal ukuran file 5MB"
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0 justify-center">
              <div className="flex-1 flex gap-4 overflow-x-auto py-2 px-1 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent items-center">
                {gambarUrls.map((imgUrl: string, imgIdx: number) => {
                  const isDraft = imgUrl.startsWith("blob:")
                  return (
                    <div key={imgIdx} className="relative group shrink-0">
                      <ImageCard
                        src={imgUrl}
                        alt={`Pamflet ${imgIdx + 1}`}
                        width={210}
                        height={300}
                        enablePreview={true}
                        onRemove={() => handleRemoveImage(imgIdx)}
                        timestamp={sessionTimestamp}
                      />
                      {isDraft && (
                        <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase bg-amber-500 text-white shadow-md pointer-events-none">
                          Draf (Belum Disimpan)
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Status Settings Box (Tactile Outset Card) */}
        <div className="bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-5 rounded-2xl flex flex-col">
          <div className="flex items-center justify-between gap-4">
            {/* Minimalist Inset background panel grouping Switch and Label + Chip */}
            <div className="flex items-center gap-4 bg-[#e6eaf3] dark:bg-[#11151e] shadow-[inset_1px_1px_3px_rgba(0,0,0,0.06)] dark:shadow-[inset_1px_1px_3px_rgba(0,0,0,0.2)] px-4 py-2.5 rounded-xl border border-black/5 dark:border-white/5">
              <Switch
                id="aktif-toggle"
                checked={aktif}
                onCheckedChange={handleToggleAktif}
                className="data-[state=checked]:bg-emerald-500"
                data-testid="switch-aktif"
              />
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black tracking-wider text-muted-foreground uppercase leading-none">
                  STATUS PENDAFTARAN
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider leading-none uppercase transition-all duration-300 ${
                  aktif 
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.05)]' 
                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shadow-[0_0_8px_rgba(244,63,94,0.05)]'
                }`}>
                  {aktif ? "Aktif" : "Nonaktif"}
                </span>
              </div>
            </div>

            {isStaff && (
              <Button
                type="button"
                variant="destructiveLow"
                size="sm"
                onClick={handleDeleteClass}
                disabled={deleting}
                className="rounded-xl font-bold gap-1.5 cursor-pointer"
              >
                {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Trash2 className="w-3.5 h-3.5" /> Hapus Kelas</>}
              </Button>
            )}
          </div>

          <p className="text-[10px] text-muted-foreground leading-relaxed mt-3 pt-3 border-t border-black/5 dark:border-white/5">
            Aktifkan status untuk membuka pendaftaran siswa, atau gunakan tombol hapus untuk menghapus kelas ini secara permanen dari basis data.
          </p>
        </div>

      </div>

      {/* Fee Adjustment Modal Dialog */}
      <Dialog open={feeModalOpen} onOpenChange={setFeeModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-border/15 bg-card/95 backdrop-blur-md">
          <DialogHeader>
            <DialogTitle className="text-foreground font-black text-base flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-primary" />
              Penyesuaian Biaya SPP Bulanan
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Tentukan tarif SPP baru dan tanggal efektif berlakunya tarif tersebut untuk kelas ini.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Nominal SPP Baru (Rp)</Label>
              <NumberInput
                value={tempBiaya}
                onChange={setTempBiaya}
                min={0}
                max={100000000}
                step={10000}
                className="rounded-xl text-xs font-bold"
                placeholder="200000"
              />
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                Preview Nominal: {formatRupiah(tempBiaya)}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Tanggal Mulai Berlaku</Label>
              <DatePicker
                value={ddmmyyyyToYmd(tempEffectiveDate)}
                onChange={(newYmd) => {
                  setTempEffectiveDate(ymdToDdmmyyyy(newYmd))
                }}
                placeholder="Pilih tanggal mulai berlaku"
                showTime={false}
                className="rounded-xl text-xs font-bold bg-[#e4e8f1] dark:bg-[#131722] border-black/5 dark:border-white/5"
              />
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Perubahan tarif hanya berlaku untuk tagihan SPP mulai tanggal/bulan tersebut. Tagihan historis yang sudah lunas tidak akan terpengaruh.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2 border-t border-border/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFeeModalOpen(false)}
              className="rounded-xl text-xs font-bold h-9 cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => {
                const finalDate = tempEffectiveDate || effectiveDate
                setInfoState((prev) => ({
                  ...prev,
                  biaya: tempBiaya,
                  biayaBerlakuMulai: finalDate
                }))
                setEffectiveDate(finalDate)
                setFeeModalOpen(false)
                toast.success("Penyesuaian tarif SPP diterapkan", {
                  description: `Biaya diubah ke ${formatRupiah(tempBiaya)} (Berlaku: ${finalDate}). Klik 'Simpan Form' untuk menyimpan permanently.`
                })
              }}
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold h-9 cursor-pointer"
            >
              Terapkan Penyesuaian
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

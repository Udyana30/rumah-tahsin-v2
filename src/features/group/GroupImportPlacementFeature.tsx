"use client"

import * as React from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import {
  AlertCircle,
  AlertTriangle,
  Armchair,
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileUp,
  FolderGit2,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react"
import { PageLayout } from "@/components/page-layout"
import { LoadingSpinner } from "@/components/loading-spinner"
import { StudentAvatar } from "@/components/student-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { NumberInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TactileTabs } from "@/components/ui/tactile-tabs"
import { cn } from "@/lib/utils"
import { useGroups } from "./hooks/useGroups"
import {
  useGroupPlacementImport,
  type PlacementImportStep,
} from "./hooks/useGroupPlacementImport"

const STEP_ITEMS: {
  id: PlacementImportStep
  label: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { id: "input", label: "Unggah Berkas", icon: FileUp },
  { id: "preview", label: "Validasi Data", icon: ShieldCheck },
  { id: "done", label: "Hasil Penempatan", icon: CheckCircle2 },
]

export function GroupImportPlacementFeature() {
  const { data: session, status: sessionStatus } = useSession()
  const { classes, periodes, isLoading, mutate } = useGroups()
  const inputId = React.useId()
  const [dragActive, setDragActive] = React.useState(false)
  const [confirmExecuteOpen, setConfirmExecuteOpen] = React.useState(false)
  const [confirmRollbackOpen, setConfirmRollbackOpen] = React.useState(false)

  const canManageGroup =
    session?.user?.role === "master_admin" || session?.user?.role === "admin"

  const {
    step,
    setStep,
    kelasId,
    periodeId,
    defaultKapasitas,
    setDefaultKapasitas,
    fileName,
    sheetName,
    parsedRows,
    isParsing,
    isChecking,
    isExecuting,
    isRollingBack,
    previewData,
    executeResult,
    filterStatus,
    setFilterStatus,
    selectedGroupFilter,
    toggleGroupFilter,
    filteredPreviewRows,
    handleKelasChange,
    handlePeriodeChange,
    handleFileSelect,
    runPreview,
    handleResolveAmbiguous,
    handleRemoveErrorRows,
    handleExecute,
    handleRollback,
    handleDownloadTemplate,
    resetForNextBatch,
  } = useGroupPlacementImport({
    classes,
    periodes,
    onSuccess: mutate,
  })

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const dropped = e.dataTransfer.files?.[0]
    if (dropped) {
      handleFileSelect(dropped)
    }
  }

  if (sessionStatus === "loading" || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <LoadingSpinner label="Memuat Data Penempatan Kelompok..." size="md" />
      </div>
    )
  }

  if (!canManageGroup) {
    return (
      <PageLayout
        title="Penempatan Kelompok"
        actions={
          <Button asChild variant="outline" className="rounded-xl text-xs font-bold gap-1.5">
            <Link href="/groups">
              <ArrowLeft className="w-4 h-4" /> Kembali
            </Link>
          </Button>
        }
      >
        <Card className="p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-destructive mx-auto mb-3" />
          <p className="text-sm font-bold text-foreground">
            Anda tidak memiliki izin untuk mengakses halaman penempatan kelompok.
          </p>
        </Card>
      </PageLayout>
    )
  }

  const stepOrder: Record<PlacementImportStep, number> = {
    input: 0,
    preview: 1,
    done: 2,
  }
  const currentStepIdx = stepOrder[step]

  return (
    <div className="relative w-full space-y-6" data-testid="kelompok-import-placement-page">
      <PageLayout
        title="Penempatan Kelompok"
        subtitle="Buat kelompok belajar otomatis berdasarkan data pendaftar kelas yang telah disetujui."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadTemplate}
              className="rounded-xl border-primary/25 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold gap-1.5 h-9.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Template</span>
            </Button>
            <Button
              asChild
              variant="outline"
              className="rounded-xl border-border/20 bg-card/60 text-xs font-bold gap-1.5 h-9.5"
            >
              <Link href="/groups">
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </Link>
            </Button>
          </>
        }
      >
        {/* Minimalist Stepper */}
        <nav aria-label="Tahapan penempatan kelompok" className="flex flex-wrap items-center gap-2">
          {STEP_ITEMS.map((item, idx) => {
            const StepIcon = item.icon
            const isActive = currentStepIdx === idx
            const isPassed = currentStepIdx > idx

            return (
              <React.Fragment key={item.id}>
                <div
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all select-none",
                    isActive
                      ? "bg-primary/10 text-primary border-primary/30 shadow-xs"
                      : isPassed
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                        : "bg-card/60 text-muted-foreground border-border/15"
                  )}
                >
                  <span
                    className={cn(
                      "w-6 h-6 rounded-lg flex items-center justify-center shrink-0",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : isPassed
                          ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                          : "bg-muted/60 text-muted-foreground"
                    )}
                  >
                    {isPassed ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <StepIcon className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <span className="whitespace-nowrap">{item.label}</span>
                </div>
                {idx < STEP_ITEMS.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-muted-foreground/35 shrink-0" />
                )}
              </React.Fragment>
            )
          })}
        </nav>

        {/* TAHAP 1: INPUT BERKAS */}
        {step === "input" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <Card className="lg:col-span-8 h-full flex flex-col">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-black">
                  Konfigurasi Penempatan
                </CardTitle>
                <CardDescription className="text-xs">
                  Pilih kelas beserta periode pendaftaran acuan, lalu unggah berkas Excel atau CSV.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-primary" />
                      <span>Kelas Target *</span>
                    </Label>
                    <Select value={kelasId} onValueChange={handleKelasChange}>
                      <SelectTrigger className="h-10 text-xs font-semibold">
                        <SelectValue placeholder="Pilih Kelas Target" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                        {classes.map((c) => (
                          <SelectItem key={c.id} value={c.id} className="text-xs">
                            {c.nama}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-500" />
                      <span>Angkatan Target *</span>
                    </Label>
                    <Select value={periodeId} onValueChange={handlePeriodeChange}>
                      <SelectTrigger className="h-10 text-xs font-semibold">
                        <SelectValue placeholder="Pilih Angkatan" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                        {periodes.map((p) => (
                          <SelectItem key={p.id} value={p.id} className="text-xs">
                            {p.nama} {p.aktif ? "(Aktif)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Armchair className="w-3.5 h-3.5 text-sky-500" />
                      <span>Kapasitas Default</span>
                    </Label>
                    <NumberInput
                      variant="surface"
                      value={defaultKapasitas}
                      onChange={setDefaultKapasitas}
                      min={1}
                      max={200}
                      className="h-10 text-xs font-semibold"
                    />
                  </div>
                </div>

                {/* Dropzone */}
                <div>
                  <input
                    id={inputId}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null
                      if (f) handleFileSelect(f)
                      e.target.value = ""
                    }}
                  />
                  <label
                    htmlFor={inputId}
                    onDragEnter={(e) => {
                      e.preventDefault()
                      setDragActive(true)
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragActive(true)
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault()
                      setDragActive(false)
                    }}
                    onDrop={handleDrop}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all cursor-pointer select-none",
                      "bg-input/40 shadow-inset",
                      dragActive
                        ? "border-primary bg-primary/5 scale-[1.005]"
                        : fileName
                          ? "border-emerald-500/40 bg-emerald-500/[0.04] hover:border-emerald-500/60"
                          : "border-border/35 hover:border-primary/50 hover:bg-input/60"
                    )}
                  >
                    {isParsing || isChecking ? (
                      <div className="flex flex-col items-center gap-2 py-2">
                        <Loader2 className="w-7 h-7 text-primary animate-spin" />
                        <p className="text-xs font-bold text-foreground">
                          {isParsing
                            ? "Membaca berkas spreadsheet..."
                            : "Memvalidasi data ke database..."}
                        </p>
                      </div>
                    ) : fileName ? (
                      <>
                        <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-foreground break-all max-w-md">
                          {fileName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Berkas siap divalidasi · klik area ini untuk mengganti berkas
                        </p>
                        {parsedRows.length > 0 && (
                          <Badge variant="success" className="mt-3 gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {parsedRows.length} baris · {sheetName}
                            </span>
                          </Badge>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                          <Upload className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-foreground">
                          Pilih atau tarik berkas Excel / CSV
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Mendukung format .xlsx, .xls, atau .csv (maks. 10 MB)
                        </p>
                      </>
                    )}
                  </label>
                </div>

                </div>
                <div className="flex items-center justify-end pt-1">
                  <Button
                    type="button"
                    onClick={() => runPreview()}
                    disabled={
                      parsedRows.length === 0 ||
                      isChecking ||
                      isParsing ||
                      !kelasId ||
                      !periodeId
                    }
                    className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-2 h-10 px-5 cursor-pointer"
                  >
                    {isChecking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Memeriksa Data...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Validasi Data</span>
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Ketentuan Validasi */}
            <Card className="lg:col-span-4 h-full flex flex-col">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                  <span>Ketentuan Validasi</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Pemeriksaan otomatis sebelum penempatan siswa diproses.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between gap-3 text-xs text-muted-foreground leading-relaxed">
                <Card
                  inset
                  className="flex-1 flex flex-col justify-center rounded-xl p-3.5 space-y-1.5 bg-muted/65 dark:bg-white/[0.04] border-border/70 dark:border-white/10"
                >
                  <div className="font-bold text-foreground">Pembersihan Otomatis</div>
                  <div className="leading-relaxed">
                    Prefix teks seperti{" "}
                    <Badge
                      variant="outline"
                      className="px-2 py-0 text-[11px] font-mono bg-card border-border/70 dark:border-white/15 align-middle"
                    >
                      NIS:
                    </Badge>{" "}
                    <Badge
                      variant="outline"
                      className="px-2 py-0 text-[11px] font-mono bg-card border-border/70 dark:border-white/15 align-middle"
                    >
                      Nama:
                    </Badge>{" "}
                    atau{" "}
                    <Badge
                      variant="outline"
                      className="px-2 py-0 text-[11px] font-mono bg-card border-border/70 dark:border-white/15 align-middle"
                    >
                      Kelompok:
                    </Badge>{" "}
                    dibersihkan sebelum dipetakan.
                  </div>
                </Card>

                <Card
                  inset
                  className="flex-1 flex flex-col justify-center rounded-xl p-3.5 space-y-1.5 bg-muted/65 dark:bg-white/[0.04] border-border/70 dark:border-white/10"
                >
                  <div className="font-bold text-foreground">Kecocokan Pendaftar Kelas</div>
                  <div className="leading-relaxed">
                    Peserta hanya diambil dari pendaftar berstatus{" "}
                    <Badge variant="success" className="px-2 py-0 text-[11px] align-middle">
                      Disetujui
                    </Badge>{" "}
                    pada kelas dan angkatan yang dipilih.
                  </div>
                </Card>

                <Card
                  inset
                  className="flex-1 flex flex-col justify-center rounded-xl p-3.5 space-y-1.5 bg-muted/65 dark:bg-white/[0.04] border-border/70 dark:border-white/10"
                >
                  <div className="font-bold text-foreground">Keunikan NIS</div>
                  <div className="leading-relaxed">
                    Setiap{" "}
                    <Badge variant="info" className="px-2 py-0 text-[11px] align-middle">
                      NIS
                    </Badge>{" "}
                    harus unik serta belum terdaftar pada siswa lain di database.
                  </div>
                </Card>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAHAP 2: VALIDASI KETAT */}
        {step === "preview" && previewData && (
          <div className="space-y-5">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                  Total Baris
                </div>
                <div className="text-2xl font-black text-foreground mt-1">
                  {previewData.summary.totalRows}
                </div>
              </Card>
              <Card className="p-4 border-emerald-500/25 bg-emerald-500/5">
                <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Lolos Validasi
                </div>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-300 mt-1">
                  {previewData.summary.validCount}
                </div>
              </Card>
              <Card className="p-4 border-amber-500/25 bg-amber-500/5">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Ambigu
                </div>
                <div className="text-2xl font-black text-amber-600 dark:text-amber-300 mt-1">
                  {previewData.summary.ambiguousCount}
                </div>
              </Card>
              <Card className="p-4 border-rose-500/25 bg-rose-500/5">
                <div className="text-[10px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  Ditolak
                </div>
                <div className="text-2xl font-black text-rose-600 dark:text-rose-300 mt-1">
                  {previewData.summary.errorCount}
                </div>
              </Card>
            </div>

            {/* Target & Rencana Kelompok */}
            <Card className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/15 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">{previewData.kelas.nama}</Badge>
                  <Badge variant="warning">{previewData.periode.nama}</Badge>
                </div>
                <span className="text-muted-foreground font-semibold">
                  Mulai SPP:{" "}
                  <strong className="text-foreground">{previewData.sppStartMonthLabel}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {previewData.groups.map((g) => {
                  const isSelected = selectedGroupFilter === g.nama
                  return (
                    <button
                      key={g.nama}
                      type="button"
                      onClick={() => toggleGroupFilter(g.nama)}
                      aria-pressed={isSelected}
                      title={
                        isSelected
                          ? `Tampilkan semua kelompok`
                          : `Filter peserta Kelompok ${g.nama}`
                      }
                      className={cn(
                        "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer select-none active:translate-y-[1px] active:scale-[0.98]",
                        g.action === "conflict"
                          ? isSelected
                            ? "bg-rose-500/20 border-rose-500 text-rose-700 dark:text-rose-200 ring-2 ring-rose-500/30 shadow-sm"
                            : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/15"
                          : isSelected
                            ? "bg-primary/15 border-primary text-primary ring-2 ring-primary/25 shadow-sm"
                            : g.action === "append"
                              ? "bg-sky-500/10 border-sky-500/25 text-sky-700 dark:text-sky-300 hover:bg-sky-500/15"
                              : "bg-background border-border/25 text-foreground hover:border-primary/40 hover:bg-primary/5"
                      )}
                    >
                      <FolderGit2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Kelompok {g.nama}</span>
                      <span
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] opacity-85"
                        title={`${g.incomingCount} peserta · kapasitas ${g.targetCapacity}`}
                      >
                        <span>(</span>
                        <span className="inline-flex items-center gap-0.5">
                          <span>{g.incomingCount}</span>
                          <Users className="w-3 h-3 shrink-0" />
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <span>{g.targetCapacity}</span>
                          <Armchair className="w-3 h-3 shrink-0" />
                        </span>
                        <span>)</span>
                      </span>
                      <Badge
                        variant={
                          g.action === "conflict"
                            ? "destructive"
                            : g.action === "append"
                              ? "info"
                              : "success"
                        }
                        className="text-[9px] px-2 py-0"
                      >
                        {g.action === "conflict"
                          ? "Konflik"
                          : g.action === "append"
                            ? "Tambah"
                            : "Baru"}
                      </Badge>
                    </button>
                  )
                })}
              </div>
            </Card>

            {/* Filter & Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TactileTabs
                tabs={[
                  { id: "all", label: `Semua (${previewData.rows.length})` },
                  {
                    id: "issues",
                    label: `Bermasalah (${previewData.summary.ambiguousCount + previewData.summary.errorCount})`,
                  },
                  { id: "valid", label: `Valid (${previewData.summary.validCount})` },
                ]}
                activeTab={filterStatus}
                onChange={(id) => setFilterStatus(id as "all" | "issues" | "valid")}
                layoutId="placementPreviewFilter"
              />

              {previewData.summary.errorCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRemoveErrorRows}
                  disabled={isChecking}
                  className="rounded-xl border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-bold gap-1.5 h-9.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Keluarkan {previewData.summary.errorCount} Baris Error</span>
                </Button>
              )}
            </div>

            {/* Preview Table */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Baris</TableHead>
                  <TableHead className="w-36">NIS</TableHead>
                  <TableHead>Nama Peserta</TableHead>
                  <TableHead className="w-36">Kelompok</TableHead>
                  <TableHead>Status Validasi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPreviewRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-12 text-center text-xs text-muted-foreground font-semibold"
                    >
                      Tidak ada baris pada filter ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPreviewRows.map((row) => (
                    <TableRow
                      key={row.rowNumber}
                      className={cn(
                        row.status === "error"
                          ? "bg-rose-500/5"
                          : row.status === "ambiguous"
                            ? "bg-amber-500/5"
                            : ""
                      )}
                    >
                      <TableCell className="font-mono text-xs font-bold text-muted-foreground">
                        #{row.rowNumber}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-black text-primary">
                        {row.nis || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3 min-w-0">
                          <StudentAvatar
                            nama={row.nama || "P"}
                            size="sm"
                            variant="candidate"
                          />
                          <div className="min-w-0">
                            <div className="font-extrabold text-xs text-foreground truncate">
                              {row.nama || "—"}
                            </div>
                            {row.cleanedFields.length > 0 && (
                              <div className="text-[10px] text-muted-foreground font-mono mt-0.5 truncate">
                                Dibersihkan: {row.cleanedFields.join(" · ")}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {row.kelompok ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs text-foreground font-bold">
                              <Layers className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <span className="truncate max-w-[140px]">
                                Kelompok {row.kelompok}
                              </span>
                            </div>
                            {row.angkatan && (
                              <div className="text-[10px] text-muted-foreground font-semibold pl-5">
                                Angk. {row.angkatan}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">—</span>
                        )}
                      </TableCell>
                      <TableCell className="space-y-2">
                        {row.status === "valid" && (
                          <Badge variant="success" className="gap-1 text-[10px]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Valid ({row.matchedNomorPendaftaran})</span>
                          </Badge>
                        )}
                        {row.status === "ambiguous" && (
                          <Badge variant="warning" className="gap-1 text-[10px]">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Nama Kembar di Kelas Ini</span>
                          </Badge>
                        )}
                        {row.status === "error" && (
                          <Badge variant="destructive" className="gap-1 text-[10px]">
                            <AlertCircle className="w-3 h-3" />
                            <span>Ditolak</span>
                          </Badge>
                        )}

                        {row.messages.length > 0 && (
                          <ul className="space-y-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            {row.messages.map((m, idx) => (
                              <li key={idx}>• {m}</li>
                            ))}
                          </ul>
                        )}

                        {row.status === "ambiguous" && row.ambiguousCandidates && (
                          <div className="pt-1 max-w-md space-y-1.5">
                            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                              Pilih peserta yang dimaksud:
                            </p>
                            <Select
                              value={row.selectedPendaftarId || ""}
                              onValueChange={(val) =>
                                handleResolveAmbiguous(row.rowNumber, val)
                              }
                            >
                              <SelectTrigger className="w-full rounded-xl border-amber-500/35 bg-background h-9 text-xs font-semibold">
                                <SelectValue placeholder="Pilih No. Pendaftaran / WA / Alamat..." />
                              </SelectTrigger>
                              <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                                {row.ambiguousCandidates.map((cand) => (
                                  <SelectItem
                                    key={cand.pendaftarId}
                                    value={cand.pendaftarId}
                                    className="text-xs"
                                  >
                                    {cand.nomorPendaftaran} · {cand.nama}
                                    {cand.whatsapp ? ` · WA: ${cand.whatsapp}` : ""}
                                    {cand.thirdInfo ? ` · ${cand.thirdInfo.value}` : ""}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Bottom Action Bar */}
            <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep("input")}
                disabled={isExecuting || isChecking}
                className="rounded-xl border-border/25 text-xs font-bold gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ubah Berkas</span>
              </Button>

              <div className="flex flex-wrap items-center gap-3 justify-end">
                {!previewData.summary.canExecute && (
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    Selesaikan seluruh error sebelum melanjutkan
                  </span>
                )}
                <Button
                  type="button"
                  onClick={() => setConfirmExecuteOpen(true)}
                  disabled={!previewData.summary.canExecute || isExecuting || isChecking}
                  className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-black gap-2 h-10 px-5 cursor-pointer"
                >
                  {isExecuting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memetakan Siswa...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Proses Penempatan ({previewData.summary.validCount} Siswa)</span>
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* TAHAP 3: PEMETAAN SELESAI */}
        {step === "done" && executeResult && (
          <div className="space-y-5">
            <Card className="p-5 border-emerald-500/30 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                    Penempatan Kelompok Berhasil
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    <strong className="text-foreground">
                      {executeResult.placedCount} siswa
                    </strong>{" "}
                    telah diaktifkan dengan tagihan SPP mulai{" "}
                    <strong className="text-foreground">
                      {executeResult.sppStartMonthLabel}
                    </strong>
                    .
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Badge variant="success">+{executeResult.createdGroupsCount} Kelompok Baru</Badge>
                {executeResult.updatedGroupsCount > 0 && (
                  <Badge variant="info">
                    {executeResult.updatedGroupsCount} Kelompok Diperbarui
                  </Badge>
                )}
              </div>
            </Card>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-44">NIS</TableHead>
                  <TableHead>Nama Siswa</TableHead>
                  <TableHead className="w-48">Kelompok</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {executeResult.results.map((item) => (
                  <TableRow key={item.nis}>
                    <TableCell className="font-mono text-xs font-black text-primary">
                      {item.nis}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 min-w-0">
                        <StudentAvatar nama={item.nama} size="sm" variant="student" />
                        <span className="text-xs font-bold text-foreground truncate">
                          {item.nama}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-foreground font-bold">
                        <Layers className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[140px]">
                          Kelompok {item.kelompok}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmRollbackOpen(true)}
                disabled={isRollingBack}
                className="rounded-xl border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-bold gap-1.5 cursor-pointer"
              >
                {isRollingBack ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengembalikan Data...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Kembalikan Data</span>
                  </>
                )}
              </Button>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForNextBatch}
                  disabled={isRollingBack}
                  className="rounded-xl border-border/25 text-xs font-bold cursor-pointer"
                >
                  Impor Batch Lain
                </Button>
                <Button
                  asChild
                  className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold"
                >
                  <Link href="/groups">Lihat Daftar Kelompok</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </PageLayout>

      {/* Dialog Konfirmasi Sebelum Eksekusi Penempatan (Global ConfirmDialog) */}
      <ConfirmDialog
        open={confirmExecuteOpen}
        onOpenChange={setConfirmExecuteOpen}
        variant="primary"
        title="Konfirmasi Penempatan Otomatis"
        description={
          previewData
            ? `Sebanyak ${previewData.summary.validCount} peserta valid akan diaktifkan menjadi siswa di kelas ${previewData.kelas.nama} (${previewData.periode.nama}) dengan mulai kewajiban SPP ${previewData.sppStartMonthLabel}. Lanjutkan proses ini?`
            : ""
        }
        confirmText={
          previewData
            ? `Ya, Proses (${previewData.summary.validCount} Siswa)`
            : "Ya, Proses"
        }
        cancelText="Periksa Kembali"
        loading={isExecuting}
        onConfirm={handleExecute}
      />

      {/* Dialog Konfirmasi Kembalikan Data Batch (Global ConfirmDialog) */}
      <ConfirmDialog
        open={confirmRollbackOpen}
        onOpenChange={setConfirmRollbackOpen}
        variant="destructive"
        title="Kembalikan Data Penempatan?"
        description={
          executeResult
            ? `Seluruh ${executeResult.placedCount} siswa yang baru ditempatkan pada batch ini, ${executeResult.createdGroupsCount} kelompok baru yang dibuat, beserta catatan SPP awalnya akan dihapus dari database dan status pendaftar dikembalikan ke Disetujui. Anda akan diarahkan kembali ke tahap awal.`
            : ""
        }
        confirmText="Ya, Kembalikan Data"
        cancelText="Batal"
        loading={isRollingBack}
        onConfirm={handleRollback}
      />
    </div>
  )
}

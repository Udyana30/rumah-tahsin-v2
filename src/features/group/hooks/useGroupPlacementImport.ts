"use client"

import * as React from "react"
import axios from "axios"
import { toast } from "sonner"
import {
  downloadPlacementTemplate,
  parsePlacementSpreadsheet,
} from "../utils/placement-spreadsheet"
import type {
  Kelas,
  PeriodePendaftaran,
  PlacementExecuteResponse,
  PlacementPreviewResponse,
  PlacementRollbackResponse,
  PlacementSpreadsheetRowInput,
} from "../types"

export type PlacementImportStep = "input" | "preview" | "done"

interface UseGroupPlacementImportParams {
  classes: Kelas[]
  periodes: PeriodePendaftaran[]
  onSuccess: () => void
}

function getAxiosErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const detail = (err.response?.data as { detail?: string } | undefined)?.detail
    if (detail) return detail
  }
  if (err instanceof Error && err.message) return err.message
  return fallback
}

export function useGroupPlacementImport({
  classes,
  periodes,
  onSuccess,
}: UseGroupPlacementImportParams) {
  const [step, setStep] = React.useState<PlacementImportStep>("input")
  const [selectedKelasOverride, setSelectedKelasOverride] = React.useState<string>("")
  const [selectedPeriodeOverride, setSelectedPeriodeOverride] = React.useState<string>("")
  const [defaultKapasitas, setDefaultKapasitas] = React.useState<number>(10)

  const [fileName, setFileName] = React.useState<string>("")
  const [sheetName, setSheetName] = React.useState<string>("")
  const [parsedRows, setParsedRows] = React.useState<PlacementSpreadsheetRowInput[]>([])

  const [isParsing, setIsParsing] = React.useState<boolean>(false)
  const [isChecking, setIsChecking] = React.useState<boolean>(false)
  const [isExecuting, setIsExecuting] = React.useState<boolean>(false)
  const [isRollingBack, setIsRollingBack] = React.useState<boolean>(false)

  const [previewData, setPreviewData] = React.useState<PlacementPreviewResponse | null>(null)
  const [executeResult, setExecuteResult] = React.useState<PlacementExecuteResponse | null>(null)
  const [filterStatus, setFilterStatus] = React.useState<"all" | "issues" | "valid">("all")
  const [selectedGroupFilter, setSelectedGroupFilter] = React.useState<string | null>(null)

  const kelasId = React.useMemo(() => {
    if (selectedKelasOverride && classes.some((c) => c.id === selectedKelasOverride)) {
      return selectedKelasOverride
    }
    return classes[0]?.id || ""
  }, [selectedKelasOverride, classes])

  const selectedClass = React.useMemo(
    () => classes.find((c) => c.id === kelasId) || null,
    [classes, kelasId]
  )

  const periodeId = React.useMemo(() => {
    if (selectedPeriodeOverride && periodes.some((p) => p.id === selectedPeriodeOverride)) {
      return selectedPeriodeOverride
    }
    const activePeriod = periodes.find((p) => p.aktif)
    return selectedClass?.periodeId || activePeriod?.id || periodes[0]?.id || ""
  }, [selectedPeriodeOverride, periodes, selectedClass])

  const selectedPeriode = React.useMemo(
    () => periodes.find((p) => p.id === periodeId) || null,
    [periodes, periodeId]
  )

  // Sinkronkan periode default saat admin mengganti kelas target di tahap input
  const handleKelasChange = React.useCallback(
    (nextKelasId: string) => {
      setSelectedKelasOverride(nextKelasId)
      setPreviewData(null)
      const cls = classes.find((c) => c.id === nextKelasId)
      const activePeriod = periodes.find((p) => p.aktif)
      const autoPeriod = cls?.periodeId || activePeriod?.id || periodes[0]?.id || ""
      setSelectedPeriodeOverride(autoPeriod)
    },
    [classes, periodes]
  )

  const handlePeriodeChange = React.useCallback((nextPeriodeId: string) => {
    setSelectedPeriodeOverride(nextPeriodeId)
    setPreviewData(null)
  }, [])

  const runPreview = React.useCallback(
    async (
      rowsOverride?: PlacementSpreadsheetRowInput[],
      targetKelasId?: string,
      targetPeriodeId?: string,
      targetCapacity?: number
    ) => {
      const kId = targetKelasId ?? kelasId
      const pId = targetPeriodeId ?? periodeId
      const rows = rowsOverride ?? parsedRows
      const cap = targetCapacity ?? defaultKapasitas

      if (!kId || !pId) {
        toast.error("Pilih Kelas dan Periode / Angkatan target terlebih dahulu")
        return false
      }
      if (rows.length === 0) {
        toast.error("Unggah file spreadsheet peserta terlebih dahulu")
        return false
      }

      setIsChecking(true)
      try {
        const res = await axios.post<PlacementPreviewResponse>(
          "/api/groups/import-placement-preview",
          {
            kelasId: kId,
            periodeId: pId,
            defaultKapasitas: cap,
            rows,
          }
        )
        setPreviewData(res.data)
        setSelectedGroupFilter((prev) =>
          prev && res.data.groups.some((g) => g.nama === prev) ? prev : null
        )
        setStep("preview")
        if (res.data.summary.canExecute) {
          setFilterStatus("all")
          toast.success(
            `Pengecekan lolos 100%: ${res.data.summary.validCount} peserta siap ditempatkan`
          )
        } else {
          setFilterStatus("issues")
          toast.warning(
            `Ditemukan ${res.data.summary.errorCount} error dan ${res.data.summary.ambiguousCount} nama ambigu yang perlu diselesaikan`
          )
        }
        return true
      } catch (err) {
        toast.error(getAxiosErrorMessage(err, "Gagal memeriksa data penempatan"))
        return false
      } finally {
        setIsChecking(false)
      }
    },
    [kelasId, periodeId, parsedRows, defaultKapasitas]
  )

  const handleFileSelect = React.useCallback(
    async (file: File | null) => {
      if (!file) return
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Ukuran file maksimal 10MB")
        return
      }

      setIsParsing(true)
      try {
        const buffer = await file.arrayBuffer()
        const parsed = parsePlacementSpreadsheet(buffer)
        setFileName(file.name)
        setSheetName(parsed.sheetName)
        setParsedRows(parsed.rows)
        setPreviewData(null)
        setSelectedGroupFilter(null)

        toast.success(
          `${parsed.rows.length} baris berhasil dibaca. Klik Validasi Data untuk melanjutkan.`
        )
      } catch (err) {
        toast.error(getAxiosErrorMessage(err, "Gagal membaca file spreadsheet"))
      } finally {
        setIsParsing(false)
      }
    },
    []
  )

  const handleResolveAmbiguous = React.useCallback(
    async (rowNumber: number, pendaftarId: string) => {
      const updatedRows = parsedRows.map((r) =>
        r.rowNumber === rowNumber ? { ...r, selectedPendaftarId: pendaftarId } : r
      )
      setParsedRows(updatedRows)
      await runPreview(updatedRows)
    },
    [parsedRows, runPreview]
  )

  const handleRemoveErrorRows = React.useCallback(async () => {
    if (!previewData) return
    const errorRowNumbers = new Set(
      previewData.rows.filter((r) => r.status === "error").map((r) => r.rowNumber)
    )
    if (errorRowNumbers.size === 0) return

    const remainingRows = parsedRows.filter((r) => !errorRowNumbers.has(r.rowNumber))
    setParsedRows(remainingRows)
    if (remainingRows.length === 0) {
      setPreviewData(null)
      setStep("input")
      toast.info("Seluruh baris bermasalah dikeluarkan. Silakan unggah file baru.")
      return
    }
    await runPreview(remainingRows)
  }, [previewData, parsedRows, runPreview])

  const handleExecute = React.useCallback(async () => {
    if (!previewData || !previewData.summary.canExecute || isExecuting) return

    const items = previewData.rows
      .filter((r) => r.status === "valid" && r.matchedPendaftarId)
      .map((r) => ({
        rowNumber: r.rowNumber,
        nis: r.nis,
        pendaftarId: r.matchedPendaftarId!,
        kelompok: r.kelompok,
        angkatan: r.angkatan,
      }))

    if (items.length === 0) {
      toast.error("Tidak ada peserta valid untuk diproses")
      return
    }

    setIsExecuting(true)
    try {
      const res = await axios.post<PlacementExecuteResponse>(
        "/api/groups/import-placement-execute",
        {
          kelasId,
          periodeId,
          defaultKapasitas,
          items,
        }
      )
      setExecuteResult(res.data)
      setStep("done")
      toast.success(`${res.data.placedCount} siswa berhasil ditempatkan otomatis`)
      onSuccess()
    } catch (err) {
      toast.error(getAxiosErrorMessage(err, "Gagal mengeksekusi penempatan otomatis"))
    } finally {
      setIsExecuting(false)
    }
  }, [previewData, isExecuting, kelasId, periodeId, defaultKapasitas, onSuccess])

  const handleRollback = React.useCallback(async () => {
    if (!executeResult?.rollbackPayload || isRollingBack) return

    setIsRollingBack(true)
    try {
      const res = await axios.post<PlacementRollbackResponse>(
        "/api/groups/import-placement-rollback",
        executeResult.rollbackPayload
      )
      toast.success(
        `Data berhasil dikembalikan (${res.data.revertedStudentsCount} siswa, ${res.data.deletedGroupsCount} kelompok baru, dan ${res.data.deletedPaymentsCount} SPP dihapus)`
      )
      onSuccess()
      setStep("input")
      setExecuteResult(null)
      setPreviewData(null)
      setFilterStatus("all")
      setSelectedGroupFilter(null)
      setFileName("")
      setSheetName("")
      setParsedRows([])
    } catch (err) {
      toast.error(getAxiosErrorMessage(err, "Gagal mengembalikan data penempatan"))
    } finally {
      setIsRollingBack(false)
    }
  }, [executeResult, isRollingBack, onSuccess])

  const handleDownloadTemplate = React.useCallback(() => {
    downloadPlacementTemplate({
      kelasNama: selectedClass?.nama,
      angkatanLabel: selectedPeriode?.nama,
    })
    toast.success("Template Excel penempatan berhasil diunduh")
  }, [selectedClass?.nama, selectedPeriode?.nama])

  const resetForNextBatch = React.useCallback(() => {
    setStep("input")
    setSelectedKelasOverride("")
    setSelectedPeriodeOverride("")
    setDefaultKapasitas(10)
    setFileName("")
    setSheetName("")
    setParsedRows([])
    setPreviewData(null)
    setExecuteResult(null)
    setFilterStatus("all")
    setSelectedGroupFilter(null)
  }, [])

  const toggleGroupFilter = React.useCallback((groupName: string) => {
    setSelectedGroupFilter((prev) => (prev === groupName ? null : groupName))
  }, [])

  const filteredPreviewRows = React.useMemo(() => {
    if (!previewData) return []
    let rows = previewData.rows
    if (selectedGroupFilter) {
      rows = rows.filter((r) => r.kelompok === selectedGroupFilter)
    }
    if (filterStatus === "issues") {
      return rows.filter((r) => r.status !== "valid")
    }
    if (filterStatus === "valid") {
      return rows.filter((r) => r.status === "valid")
    }
    return rows
  }, [previewData, filterStatus, selectedGroupFilter])

  return {
    step,
    setStep,
    kelasId,
    periodeId,
    defaultKapasitas,
    setDefaultKapasitas,
    selectedClass,
    selectedPeriode,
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
  }
}

"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { toast } from "sonner"
import { uploadFileDirect } from "@/lib/direct-upload"
import { normalizePhoneToWA } from "@/utils/whatsapp-utils"
import { compressImageFile, ensureImageFileExtension } from "@/lib/image-compressor"
import {
  applySequentialMonthToggle,
  buildDynamicYearOptions,
  computeMonthStatusDetails,
  findEarliestPriorUnpaidYear,
  getEffectiveSppStartParts,
  normalizeSequentialSelectedMonths,
} from "../utils/spp-month-utils"
import {
  PublicClassOption,
  PublicGroupOption,
  PublicStudentSearchResult,
  StudentPaymentStatusResponse,
  PublicBankAccount,
  SubmitSppPaymentResponse
} from "../types/spp.types"

import {
  INDO_MONTHS_LONG,
  INDO_MONTHS_SHORT,
  getDynamicCurrentYear,
} from "@/utils/date-utils"

async function parseResponseJson<T>(res: Response): Promise<(T & { detail?: string }) | null> {
  try {
    const rawText = await res.text()
    return rawText ? (JSON.parse(rawText) as T & { detail?: string }) : null
  } catch {
    return null
  }
}

export function usePublicSpp() {
  const [referenceYear, setReferenceYear] = useState<number>(() => getDynamicCurrentYear())
  const isSubmittingRef = useRef<boolean>(false)

  // Class & Group Dropdown state
  const [kelasList, setKelasList] = useState<PublicClassOption[]>([])
  const [selectedKelasId, setSelectedKelasId] = useState<string>("")
  const [kelompokList, setKelompokList] = useState<PublicGroupOption[]>([])
  const [selectedKelompokId, setSelectedKelompokId] = useState<string>("")

  // Student Search State
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [searchResults, setSearchResults] = useState<PublicStudentSearchResult[]>([])
  const [isSearching, setIsSearching] = useState<boolean>(false)

  // Selected Student & Payment Status State
  const [selectedStudent, setSelectedStudent] = useState<PublicStudentSearchResult | null>(null)
  const [paymentStatus, setPaymentStatus] = useState<StudentPaymentStatusResponse | null>(null)
  const [rekeningList, setRekeningList] = useState<PublicBankAccount[]>([])
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false)
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [adminPhone, setAdminPhone] = useState<string>("6285857831087")

  // Payment Form State
  const [selectedYear, setSelectedYear] = useState<string>(String(referenceYear))
  const [paymentYear, setPaymentYear] = useState<string>(String(referenceYear))
  const [selectedMonths, setSelectedMonths] = useState<string[]>([])
  const [buktiFile, setBuktiFile] = useState<File | null>(null)
  const [buktiPath, setBuktiPath] = useState<string>("")
  const [pengirim, setPengirim] = useState<string>("")
  const [catatan, setCatatan] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isUploading, setIsUploading] = useState<boolean>(false)
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [formResetNonce, setFormResetNonce] = useState<number>(0)

  // Success & WhatsApp State
  const [successData, setSuccessData] = useState<SubmitSppPaymentResponse | null>(null)
  const [waConfirmed, setWaConfirmed] = useState<boolean>(false)

  // Initial Load: Fetch active classes, bank accounts, WA config
  useEffect(() => {
    async function initData() {
      try {
        const [resClasses, resRek, resWa] = await Promise.all([
          fetch("/api/public/kelas?for=spp").then((r) => r.json()),
          fetch("/api/public/rekening").then((r) => r.json()),
          fetch("/api/public/whatsapp-config").then((r) => r.json())
        ])

        if (Array.isArray(resClasses)) {
          setKelasList(resClasses)
        }
        if (resRek && Array.isArray(resRek.rekening)) {
          setRekeningList(resRek.rekening)
        }
        if (resWa && resWa.adminPhone) {
          setAdminPhone(resWa.adminPhone)
        }
      } catch (err) {
        toast.error("Gagal memuat data awal pembayaran publik")
      }
    }
    initData()
  }, [])

  // Update study groups when class changes
  const handleSelectKelas = (kelasId: string) => {
    setSelectedKelasId(kelasId)
    setSelectedKelompokId("")
    setSelectedStudent(null)
    setPaymentStatus(null)
    setSearchResults([])

    if (kelasId) {
      const foundClass = kelasList.find((c) => c.id === kelasId)
      setKelompokList(foundClass?.kelompok || [])
    } else {
      setKelompokList([])
    }
  }

  // Update group selection
  const handleSelectKelompok = (kelompokId: string) => {
    setSelectedKelompokId(kelompokId)
    setSelectedStudent(null)
    setPaymentStatus(null)
  }

  // Execute student search when class, group, or query changes
  useEffect(() => {
    if (!selectedKelasId || !selectedKelompokId) {
      setSearchResults([])
      return
    }

    let isMounted = true
    setIsSearching(true)

    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/public/cari-siswa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kelas_id: selectedKelasId,
            kelompok_id: selectedKelompokId,
            nama: searchQuery
          })
        })
        const data = await res.json()
        if (isMounted && Array.isArray(data)) {
          setSearchResults(data)
        }
      } catch (err) {
        if (isMounted) toast.error("Gagal memuat data pencarian siswa")
      } finally {
        if (isMounted) setIsSearching(false)
      }
    }, 250)

    return () => {
      isMounted = false
      clearTimeout(timer)
    }
  }, [selectedKelasId, selectedKelompokId, searchQuery])

  const getDefaultSelectedMonth = (
    student: PublicStudentSearchResult | null,
    status: StudentPaymentStatusResponse | null,
    yearStr: string,
    fallbackYear: number = referenceYear
  ): string[] => {
    if (!student || !status) return []
    const targetYear = parseInt(yearStr, 10)
    const prior = findEarliestPriorUnpaidYear({
      student,
      paymentStatus: status,
      targetYear,
      fallbackYear,
    })
    if (prior) return []

    const details = computeMonthStatusDetails({
      student,
      paymentStatus: status,
      targetYear,
      fallbackYear,
    })
    const firstUnpaid = details.find((m) => m.type === "unpaid")
    return firstUnpaid ? [firstUnpaid.shortName] : []
  }

  // Select student & load payment details
  const handleSelectStudent = async (
    student: PublicStudentSearchResult,
    options?: { resetYear?: boolean }
  ) => {
    const isDifferentStudent = selectedStudent?.nis !== student.nis
    const shouldResetYear = isDifferentStudent || Boolean(options?.resetYear)

    setSelectedStudent(student)
    setIsLoadingDetails(true)
    setSelectedMonths([])
    setBuktiFile(null)
    setBuktiPath("")
    setCatatan("")
    setSuccessData(null)
    setWaConfirmed(false)
    setPengirim(student.nama)

    try {
      const res = await fetch(`/api/public/status-pembayaran/${student.nis}`)
      const data = await parseResponseJson<StudentPaymentStatusResponse>(res)
      if (!res.ok || !data) {
        throw new Error(data?.detail || "Gagal mengambil rincian status SPP")
      }

      const dynamicYear = getDynamicCurrentYear(data.serverNow, data.serverYear)
      setReferenceYear(dynamicYear)
      setPaymentStatus(data)

      let targetYearStr = paymentYear
      if (shouldResetYear) {
        const priorAtRef = findEarliestPriorUnpaidYear({
          student,
          paymentStatus: data,
          targetYear: dynamicYear,
          fallbackYear: dynamicYear,
        })
        const startParts = getEffectiveSppStartParts(
          data.tanggalDaftar ?? student.tanggalDaftar,
          data.bulanMulaiSpp ?? student.bulanMulaiSpp
        )
        const initialYear = priorAtRef
          ? priorAtRef.year
          : startParts && startParts.year > dynamicYear
            ? startParts.year
            : dynamicYear

        targetYearStr = String(initialYear)
        setPaymentYear(targetYearStr)
        setSelectedYear(targetYearStr)
      }

      setSelectedMonths(getDefaultSelectedMonth(student, data, targetYearStr, dynamicYear))
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat rincian pembayaran siswa")
      setSelectedStudent(null)
    } finally {
      setIsLoadingDetails(false)
    }
  }

  // Refresh payment status data for current selected student quietly (no UI unmount, no success toast)
  const handleRefreshStudent = async () => {
    if (!selectedStudent || isRefreshing) return
    setIsRefreshing(true)
    try {
      const res = await fetch(`/api/public/status-pembayaran/${selectedStudent.nis}`)
      const data = await parseResponseJson<StudentPaymentStatusResponse>(res)
      if (!res.ok || !data) {
        throw new Error(data?.detail || "Gagal menyegarkan rincian status SPP")
      }

      const dynamicYear = getDynamicCurrentYear(data.serverNow, data.serverYear)
      setReferenceYear(dynamicYear)
      setPaymentStatus(data)

      const targetYear = parseInt(paymentYear, 10)
      const prior = findEarliestPriorUnpaidYear({
        student: selectedStudent,
        paymentStatus: data,
        targetYear,
        fallbackYear: dynamicYear,
      })
      if (prior) {
        setSelectedMonths([])
      } else {
        const refreshedUnpaid = computeMonthStatusDetails({
          student: selectedStudent,
          paymentStatus: data,
          targetYear,
          fallbackYear: dynamicYear,
        }).filter((m) => m.type === "unpaid")
        const stillValid = normalizeSequentialSelectedMonths(refreshedUnpaid, selectedMonths)
        setSelectedMonths(
          stillValid.length > 0
            ? stillValid
            : refreshedUnpaid[0]
              ? [refreshedUnpaid[0].shortName]
              : []
        )
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menyegarkan data siswa")
    } finally {
      setTimeout(() => {
        setIsRefreshing(false)
      }, 300)
    }
  }

  // Store proof file locally (no remote Cloudinary upload yet until form submission)
  const handleUploadBukti = (file: File | null) => {
    if (!file) {
      setBuktiFile(null)
      setBuktiPath("")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran berkas terlalu besar (Maksimal 5MB)")
      return
    }

    const normalizedFile = ensureImageFileExtension(file)
    setBuktiFile(normalizedFile)
    setBuktiPath("") // Reset previous upload path if any
    toast.success("Bukti transfer berhasil dipilih")
  }

  // Always update selected months to first unpaid month cleanly when payment year changes
  const handlePaymentYearChange = (year: string) => {
    setPaymentYear(year)
    setSelectedMonths(getDefaultSelectedMonth(selectedStudent, paymentStatus, year, referenceYear))
  }

  // Detailed month status calculation for the payment year (timezone-safe & alias-aware)
  const monthStatusDetails = useMemo(() => {
    return computeMonthStatusDetails({
      student: selectedStudent,
      paymentStatus,
      targetYear: parseInt(paymentYear, 10),
      fallbackYear: referenceYear,
    })
  }, [selectedStudent, paymentStatus, paymentYear, referenceYear])

  // Check if any earlier year still has unpaid SPP months before allowing paymentYear
  const priorUnpaidInfo = useMemo(() => {
    return findEarliestPriorUnpaidYear({
      student: selectedStudent,
      paymentStatus,
      targetYear: parseInt(paymentYear, 10),
      fallbackYear: referenceYear,
    })
  }, [selectedStudent, paymentStatus, paymentYear, referenceYear])

  const yearOptions = useMemo(() => {
    return buildDynamicYearOptions({
      student: selectedStudent,
      paymentStatus,
      referenceYear,
      priorUnpaidYear: priorUnpaidInfo?.year,
      selectedYearStr: paymentYear,
    })
  }, [selectedStudent, paymentStatus, referenceYear, priorUnpaidInfo?.year, paymentYear])

  // Calculate unpaid month list for selected payment year (excluding cuti, lulus, keluar)
  const unpaidMonthsList = useMemo(() => {
    return monthStatusDetails.filter((m) => m.type === "unpaid")
  }, [monthStatusDetails])

  // Keep selectedMonths strictly contiguous & empty if earlier years still have unpaid bills
  const effectiveSelectedMonths = useMemo(() => {
    if (priorUnpaidInfo) return []
    return normalizeSequentialSelectedMonths(unpaidMonthsList, selectedMonths)
  }, [priorUnpaidInfo, unpaidMonthsList, selectedMonths])

  // Toggle month selection (Sequential constraint across years & months)
  const toggleMonthSelection = (shortName: string) => {
    if (priorUnpaidInfo) {
      toast.error(
        `Pembayaran harus berurutan. Selesaikan tagihan tahun ${priorUnpaidInfo.year} (mulai ${priorUnpaidInfo.firstUnpaidFullName}) terlebih dahulu.`
      )
      return
    }
    const { nextSelected, error } = applySequentialMonthToggle(
      unpaidMonthsList,
      effectiveSelectedMonths,
      shortName
    )
    setSelectedMonths(nextSelected)
    if (error) {
      toast.error(error)
    }
  }

  // Submit Payment (Uploads local file to Cloudinary/server ONLY when submitting)
  const handleSubmitPayment = async () => {
    if (isSubmittingRef.current || isSubmitting) return
    if (!selectedStudent) return
    if (priorUnpaidInfo) {
      toast.error(
        `Selesaikan tunggakan tahun ${priorUnpaidInfo.year} (${priorUnpaidInfo.firstUnpaidFullName}) terlebih dahulu.`
      )
      return
    }
    if (effectiveSelectedMonths.length === 0) {
      toast.error("Silakan pilih minimal 1 bulan SPP")
      return
    }
    if (!buktiFile && !buktiPath) {
      toast.error("Bukti transfer wajib diunggah")
      return
    }
    if (!pengirim.trim()) {
      toast.error("Nama pengirim / pemilik rekening wajib diisi")
      return
    }

    isSubmittingRef.current = true
    setIsSubmitting(true)

    try {
      let finalBuktiPath = buktiPath

      // Compress (safety net) & upload local file directly to Cloudinary only if not yet uploaded
      if (buktiFile && !finalBuktiPath) {
        setIsUploading(true)
        setUploadProgress(0)
        const TARGET_MAX_BYTES = 300 * 1024
        const compressed =
          buktiFile.size > TARGET_MAX_BYTES
            ? await compressImageFile(buktiFile, TARGET_MAX_BYTES)
            : buktiFile
        const fileToUpload = ensureImageFileExtension(compressed)

        const uploadData = await uploadFileDirect({
          file: fileToUpload,
          type: "spp",
          kelas: selectedStudent.kelas || "",
          kelompok: selectedStudent.kelompok || "",
          nama: selectedStudent.nama || "",
          nis: selectedStudent.nis || "",
          onProgress: (pct) => setUploadProgress(pct),
        })

        finalBuktiPath = uploadData.path
        setBuktiPath(finalBuktiPath)
        setIsUploading(false)
      }

      const formattedMonthStrings = effectiveSelectedMonths.map((m) => {
        const idx = INDO_MONTHS_SHORT.indexOf(m)
        const fullMonth = idx !== -1 ? INDO_MONTHS_LONG[idx] : m
        return `${fullMonth} ${paymentYear}`
      })
      const total = effectiveSelectedMonths.length * selectedStudent.biaya

      const res = await fetch("/api/portal/pembayaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nis: selectedStudent.nis,
          bulan: formattedMonthStrings,
          total,
          buktiPath: finalBuktiPath,
          pengirim: pengirim.trim(),
          catatan: catatan.trim()
        })
      })

      const data = await parseResponseJson<SubmitSppPaymentResponse>(res)

      if (!res.ok) {
        throw new Error(
          data?.detail || "Terjadi gangguan pada server saat mengirim pembayaran. Silakan coba lagi."
        )
      }
      if (!data) {
        throw new Error("Respons server tidak valid. Silakan muat ulang halaman dan coba lagi.")
      }

      setSuccessData(data)
      setWaConfirmed(false)
      toast.success("Pembayaran SPP berhasil dikirim untuk verifikasi")

      // Reset form fields
      setSelectedMonths([])
      setBuktiFile(null)
      setBuktiPath("")
      setCatatan("")
      setFormResetNonce((n) => n + 1)
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses pengajuan pembayaran")
    } finally {
      isSubmittingRef.current = false
      setIsUploading(false)
      setUploadProgress(0)
      setIsSubmitting(false)
    }
  }

  // Build WhatsApp Confirmation link
  const handleWaConfirm = () => {
    if (!selectedStudent || !successData) return

    const formatRupiahStr = (n: number) =>
      new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n)

    const message = `Assalamualaikum Admin, saya ingin konfirmasi pembayaran SPP:\n\n*Nama Siswa:* ${selectedStudent.nama}\n*NIS:* ${selectedStudent.nis}\n*Kelas:* ${selectedStudent.kelas}\n*Kelompok:* ${selectedStudent.kelompok}\n*Bulan Pembayaran:* ${successData.bulan.join(", ")}\n*Total Nominal:* ${formatRupiahStr(successData.total)}\n*ID Transaksi:* ${successData.id}\n\nMohon untuk segera diverifikasi. Terima kasih.`
    
    const cleanPhone = normalizePhoneToWA(adminPhone)
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`

    window.open(waUrl, "_blank")
    setWaConfirmed(true)
  }

  // Reset page state to pay again
  const handlePayAgain = () => {
    setSuccessData(null)
    setWaConfirmed(false)
    if (selectedStudent) {
      handleSelectStudent(selectedStudent, { resetYear: true })
    }
  }

  return {
    // State
    kelasList,
    selectedKelasId,
    kelompokList,
    selectedKelompokId,
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    selectedStudent,
    paymentStatus,
    rekeningList,
    isLoadingDetails,
    isRefreshing,
    referenceYear,
    yearOptions,
    selectedYear,
    setSelectedYear,
    paymentYear,
    setPaymentYear: handlePaymentYearChange,
    selectedMonths: effectiveSelectedMonths,
    buktiFile,
    setBuktiFile,
    buktiPath,
    setBuktiPath,
    formResetNonce,
    pengirim,
    setPengirim,
    catatan,
    setCatatan,
    isSubmitting,
    isUploading,
    uploadProgress,
    successData,
    waConfirmed,
    unpaidMonthsList,
    monthStatusDetails,
    priorUnpaidInfo,

    // Handlers
    handleSelectKelas,
    handleSelectKelompok,
    handleSelectStudent,
    handleRefreshStudent,
    handleUploadBukti,
    toggleMonthSelection,
    handleSubmitPayment,
    handleWaConfirm,
    handlePayAgain,
    setSelectedStudent
  }
}

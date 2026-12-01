"use client"

import { useState, useEffect, useTransition, useMemo } from "react"
import { toast } from "sonner"
import { getStudentClassStatusInMonth } from "@/utils/student-class-utils"
import { uploadFileDirect } from "@/lib/direct-upload"
import { compressImageFile } from "@/lib/image-compressor"
import {
  PublicClassOption,
  PublicGroupOption,
  PublicStudentSearchResult,
  StudentPaymentStatusResponse,
  PublicBankAccount,
  SubmitSppPaymentResponse
} from "../types/spp.types"

import { INDO_MONTHS_LONG, INDO_MONTHS_SHORT } from "@/utils/date-utils"

export function usePublicSpp() {
  const currentYear = new Date().getFullYear()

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
  const [selectedYear, setSelectedYear] = useState<string>(String(currentYear))
  const [paymentYear, setPaymentYear] = useState<string>(String(currentYear))
  const [selectedMonths, setSelectedMonths] = useState<string[]>([])
  const [buktiFile, setBuktiFile] = useState<File | null>(null)
  const [buktiPath, setBuktiPath] = useState<string>("")
  const [pengirim, setPengirim] = useState<string>("")
  const [catatan, setCatatan] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isUploading, setIsUploading] = useState<boolean>(false)
  const [uploadProgress, setUploadProgress] = useState<number>(0)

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

  // Select student & load payment details
  const handleSelectStudent = async (student: PublicStudentSearchResult) => {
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
      if (!res.ok) throw new Error("Gagal mengambil rincian status SPP")
      const data: StudentPaymentStatusResponse = await res.json()
      setPaymentStatus(data)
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
      if (!res.ok) throw new Error("Gagal menyegarkan rincian status SPP")
      const data: StudentPaymentStatusResponse = await res.json()
      setPaymentStatus(data)
    } catch (err: any) {
      toast.error(err.message || "Gagal menyegarkan data siswa")
    } finally {
      setTimeout(() => {
        setIsRefreshing(false)
      }, 300)
    }
  }

  // Store proof file locally (no remote Cloudinary upload yet until form submission)
  const handleUploadBukti = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran berkas terlalu besar (Maksimal 5MB)")
      return
    }

    setBuktiFile(file)
    setBuktiPath("") // Reset previous upload path if any
    toast.success("Bukti transfer berhasil dipilih")
  }

  // Detailed month status calculation for the payment year (including cuti, lulus, keluar)
  const monthStatusDetails = useMemo(() => {
    if (!selectedStudent) return []
    const targetYr = parseInt(paymentYear, 10)
    const studentObj = {
      ...selectedStudent,
      ...(paymentStatus || {})
    }
    const regDateStr = selectedStudent.tanggalDaftar
    const regDate = regDateStr ? new Date(regDateStr) : null
    const regYear = regDate && !isNaN(regDate.getTime()) ? regDate.getFullYear() : null
    const regMonth = regDate && !isNaN(regDate.getTime()) ? regDate.getMonth() : null

    const paidMap = Array(12).fill(0)
    if (paymentStatus?.payments) {
      const sorted = [...paymentStatus.payments].sort(
        (a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime()
      )
      for (const p of sorted) {
        if (!p.bulan || !Array.isArray(p.bulan)) continue
        for (const bStr of p.bulan) {
          const parts = bStr.trim().split(" ")
          const mName = parts[0]
          const yr = parts[1] ? parseInt(parts[1], 10) : currentYear
          if (yr === targetYr) {
            const idx = INDO_MONTHS_SHORT.findIndex(
              (m) => m.toLowerCase() === mName.slice(0, 3).toLowerCase()
            )
            if (idx !== -1) {
              if (p.status === "Tervalidasi") {
                paidMap[idx] = 1
              } else if (p.status === "Menunggu" && paidMap[idx] !== 1) {
                paidMap[idx] = 2
              } else if (p.status === "Ditolak" && paidMap[idx] !== 1) {
                paidMap[idx] = 0 // Revert to unpaid so rejected month can be paid again
              }
            }
          }
        }
      }
    }

    return INDO_MONTHS_SHORT.map((shortName, idx) => {
      const isBeforeReg = regYear !== null && regMonth !== null && (targetYr < regYear || (targetYr === regYear && idx < regMonth))
      const classStatus = getStudentClassStatusInMonth(studentObj, targetYr, idx, selectedStudent.kelas)

      let type: "pre_reg" | "lunas" | "verif" | "cuti" | "lulus" | "keluar" | "unpaid" = "unpaid"
      if (isBeforeReg) type = "pre_reg"
      else if (classStatus.isCuti) type = "cuti"
      else if (classStatus.isLulusSystem || classStatus.isGraduatedFromClass) type = "lulus"
      else if (classStatus.isKeluarSystem) type = "keluar"
      else if (paidMap[idx] === 1) type = "lunas"
      else if (paidMap[idx] === 2) type = "verif"

      return {
        index: idx,
        shortName,
        fullName: INDO_MONTHS_LONG[idx],
        type
      }
    })
  }, [selectedStudent, paymentStatus, paymentYear])

  // Calculate unpaid month list for selected payment year (excluding cuti, lulus, keluar)
  const unpaidMonthsList = useMemo(() => {
    return monthStatusDetails.filter((m) => m.type === "unpaid")
  }, [monthStatusDetails])

  // Toggle month selection (Sequential constraint)
  const toggleMonthSelection = (shortName: string) => {
    const monthIdx = INDO_MONTHS_SHORT.indexOf(shortName)
    const isAlreadySelected = selectedMonths.includes(shortName)

    if (isAlreadySelected) {
      const idxInSelected = selectedMonths.indexOf(shortName)
      setSelectedMonths(selectedMonths.slice(0, idxInSelected))
    } else {
      const selectedIndices = selectedMonths.map((m) => INDO_MONTHS_SHORT.indexOf(m))
      let nextExpectedIndex = -1

      if (selectedIndices.length === 0) {
        if (unpaidMonthsList.length > 0) {
          nextExpectedIndex = unpaidMonthsList[0].index
        }
      } else {
        const maxSelected = Math.max(...selectedIndices)
        const nextUnpaid = unpaidMonthsList.find((m) => m.index > maxSelected)
        if (nextUnpaid) {
          nextExpectedIndex = nextUnpaid.index
        }
      }

      if (monthIdx === nextExpectedIndex) {
        setSelectedMonths([...selectedMonths, shortName])
      } else {
        toast.error("Pembayaran harus berurutan. Silakan pilih bulan paling awal yang belum lunas terlebih dahulu.")
      }
    }
  }

  // Submit Payment (Uploads local file to Cloudinary/server ONLY when submitting)
  const handleSubmitPayment = async () => {
    if (!selectedStudent) return
    if (selectedMonths.length === 0) {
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

    setIsSubmitting(true)

    try {
      let finalBuktiPath = buktiPath

      // Compress (safety net) & upload local file directly to Cloudinary only if not yet uploaded
      if (buktiFile && !finalBuktiPath) {
        setIsUploading(true)
        setUploadProgress(0)
        const TARGET_MAX_BYTES = 300 * 1024
        const fileToUpload =
          buktiFile.size > TARGET_MAX_BYTES
            ? await compressImageFile(buktiFile, TARGET_MAX_BYTES)
            : buktiFile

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

      const formattedMonthStrings = selectedMonths.map((m) => {
        const idx = INDO_MONTHS_SHORT.indexOf(m)
        const fullMonth = idx !== -1 ? INDO_MONTHS_LONG[idx] : m
        return `${fullMonth} ${paymentYear}`
      })
      const total = selectedMonths.length * selectedStudent.biaya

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

      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Gagal mengirimkan pembayaran")

      setSuccessData(data)
      setWaConfirmed(false)
      toast.success("Pembayaran SPP berhasil dikirim untuk verifikasi")

      // Reset form fields
      setSelectedMonths([])
      setBuktiFile(null)
      setBuktiPath("")
      setCatatan("")
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses pengajuan pembayaran")
    } finally {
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
    
    const cleanPhone = adminPhone.replace(/[^0-9]/g, "")
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`

    window.open(waUrl, "_blank")
    setWaConfirmed(true)
  }

  // Reset page state to pay again
  const handlePayAgain = () => {
    setSuccessData(null)
    setWaConfirmed(false)
    if (selectedStudent) {
      handleSelectStudent(selectedStudent)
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
    selectedYear,
    setSelectedYear,
    paymentYear,
    setPaymentYear,
    selectedMonths,
    buktiFile,
    setBuktiFile,
    buktiPath,
    setBuktiPath,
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

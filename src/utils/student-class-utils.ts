import { extractCalendarDateParts } from "./date-utils"
import { getEffectiveSppStartParts } from "./spp-start-utils"

function toUtcDayMs(dateInput: Date | string | null | undefined): number | null {
  const parts = extractCalendarDateParts(dateInput)
  if (!parts) return null
  return Date.UTC(parts.year, parts.month - 1, parts.day)
}

export interface StudentClassStatus {
  isActive: boolean
  isGraduatedFromClass: boolean
  isNotEnrolledYet: boolean
  isCuti?: boolean
  isLulusSystem?: boolean
  isKeluarSystem?: boolean
  statusStudiText?: "Aktif" | "Cuti" | "Lulus" | "Keluar" | "Belum Aktif"
  activeKelasId?: string
  activeKelasNama?: string
  graduatedFromNama?: string
}

/**
 * Determines a student's active class & lifecycle status in a specific month of a given year.
 */
export function getStudentClassStatusInMonth(
  student: {
    tanggalDaftar?: Date | string | null
    bulanMulaiSpp?: Date | string | null
    status?: string | null
    siswaKelas?: Array<{ kelasId: string; kelas?: { id: string; nama: string } }>
    riwayatKelas?: Array<{
      id: string
      kelasId: string
      tanggalMulai: Date | string
      tanggalSelesai?: Date | string | null
      statusLulus?: boolean
      kelas?: { id: string; nama: string }
    }>
    riwayatStudi?: Array<{
      id: string
      status: string
      tanggalMulai: Date | string
      tanggalSelesai?: Date | string | null
    }>
  },
  targetYear: number,
  monthIndex: number, // 0 = Jan, 1 = Feb, ..., 11 = Des
  filterKelasIdOrName?: string
): StudentClassStatus {
  const monthMidUtc = Date.UTC(targetYear, monthIndex, 15) // Mid-month reference date (UTC calendar)

  // 1. Check effective SPP start month (prioritizes bulanMulaiSpp over registration/payment date)
  const sppStartParts = getEffectiveSppStartParts(
    student.tanggalDaftar,
    student.bulanMulaiSpp
  )
  if (sppStartParts) {
    const startYear = sppStartParts.year
    const startMonth = sppStartParts.month - 1
    if (startYear > targetYear || (startYear === targetYear && monthIndex < startMonth)) {
      return {
        isActive: false,
        isGraduatedFromClass: false,
        isNotEnrolledYet: true,
        statusStudiText: "Belum Aktif"
      }
    }
  }

  // 2. Check RiwayatStudiSiswa for Cuti, Lulus, or Keluar in target month (immune to WIB/WITA/WIT shift)
  const hasRiwayatStudi = Array.isArray(student.riwayatStudi) && student.riwayatStudi.length > 0

  if (hasRiwayatStudi) {
    const firstOfMonthUtc = Date.UTC(targetYear, monthIndex, 1, 0, 0, 0, 0)
    const lastOfMonthUtc = Date.UTC(targetYear, monthIndex + 1, 0, 23, 59, 59, 999)

    // Collect all records that overlap with the target month
    const overlapping = student.riwayatStudi!.filter((r) => {
      const startMs = toUtcDayMs(r.tanggalMulai)
      const endMs = r.tanggalSelesai ? toUtcDayMs(r.tanggalSelesai) : null
      if (startMs === null) return false
      return startMs <= lastOfMonthUtc && (endMs === null || endMs >= firstOfMonthUtc)
    })

    // Among overlapping records, the one with the latest tanggalMulai wins (most recently started).
    // If two have the same tanggalMulai, prefer the one with the latest createdAt (most recently recorded).
    const activeStudi = overlapping.sort((a, b) => {
      const startDiff = (toUtcDayMs(b.tanggalMulai) ?? 0) - (toUtcDayMs(a.tanggalMulai) ?? 0)
      if (startDiff !== 0) return startDiff
      const aCreated = (a as any).createdAt ? new Date((a as any).createdAt).getTime() : 0
      const bCreated = (b as any).createdAt ? new Date((b as any).createdAt).getTime() : 0
      return bCreated - aCreated
    })[0] ?? null

    if (activeStudi) {
      if (activeStudi.status === "Cuti") {
        return {
          isActive: false,
          isCuti: true,
          isGraduatedFromClass: false,
          isNotEnrolledYet: false,
          statusStudiText: "Cuti"
        }
      }
      if (activeStudi.status === "Lulus") {
        return {
          isActive: false,
          isLulusSystem: true,
          isGraduatedFromClass: false,
          isNotEnrolledYet: false,
          statusStudiText: "Lulus"
        }
      }
      if (activeStudi.status === "Keluar") {
        return {
          isActive: false,
          isKeluarSystem: true,
          isGraduatedFromClass: false,
          isNotEnrolledYet: false,
          statusStudiText: "Keluar"
        }
      }
    }
  } else {
    // Fallback to legacy global status ONLY if riwayatStudi is NOT provided/loaded
    if (student.status && student.status !== "Aktif") {
      if (student.status === "Cuti") return { isActive: false, isCuti: true, isGraduatedFromClass: false, isNotEnrolledYet: false, statusStudiText: "Cuti" }
      if (student.status === "Lulus") return { isActive: false, isLulusSystem: true, isGraduatedFromClass: false, isNotEnrolledYet: false, statusStudiText: "Lulus" }
      if (student.status === "Keluar") return { isActive: false, isKeluarSystem: true, isGraduatedFromClass: false, isNotEnrolledYet: false, statusStudiText: "Keluar" }
    }
  }

  // 3. Check riwayatKelas
  if (student.riwayatKelas && student.riwayatKelas.length > 0) {
    const currentActiveRiwayat = student.riwayatKelas.find((r) => {
      const startMs = toUtcDayMs(r.tanggalMulai)
      const endMs = r.tanggalSelesai ? toUtcDayMs(r.tanggalSelesai) : null
      if (startMs === null) return false
      return startMs <= monthMidUtc && (endMs === null || endMs > monthMidUtc)
    })

    if (currentActiveRiwayat) {
      const currentKelasNama = currentActiveRiwayat.kelas?.nama || ""
      const matchesFilter =
        !filterKelasIdOrName ||
        filterKelasIdOrName === "semua" ||
        currentActiveRiwayat.kelasId === filterKelasIdOrName ||
        currentKelasNama.toLowerCase().includes(filterKelasIdOrName.toLowerCase())

      if (matchesFilter) {
        return {
          isActive: true,
          isGraduatedFromClass: false,
          isNotEnrolledYet: false,
          statusStudiText: "Aktif",
          activeKelasId: currentActiveRiwayat.kelasId,
          activeKelasNama: currentKelasNama
        }
      }
    }

    if (filterKelasIdOrName && filterKelasIdOrName !== "semua") {
      const pastRiwayatInFilter = student.riwayatKelas.find((r) => {
        const rName = r.kelas?.nama || ""
        const isTarget =
          r.kelasId === filterKelasIdOrName ||
          rName.toLowerCase().includes(filterKelasIdOrName.toLowerCase())
        if (!isTarget) return false
        const endMs = r.tanggalSelesai ? toUtcDayMs(r.tanggalSelesai) : null
        return endMs !== null && endMs <= monthMidUtc
      })

      if (pastRiwayatInFilter) {
        return {
          isActive: false,
          isGraduatedFromClass: true,
          isNotEnrolledYet: false,
          graduatedFromNama: pastRiwayatInFilter.kelas?.nama
        }
      }
    }
  }

  // 4. Fallback for legacy students
  const currentKelasObj = student.siswaKelas && student.siswaKelas[0]?.kelas
  return {
    isActive: true,
    isGraduatedFromClass: false,
    isNotEnrolledYet: false,
    statusStudiText: "Aktif",
    activeKelasId: student.siswaKelas && student.siswaKelas[0]?.kelasId,
    activeKelasNama: currentKelasObj?.nama
  }
}

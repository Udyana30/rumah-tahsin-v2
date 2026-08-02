export interface StudentClassStatus {
  isActive: boolean
  isGraduatedFromClass: boolean
  isNotEnrolledYet: boolean
  activeKelasId?: string
  activeKelasNama?: string
  graduatedFromNama?: string
}

/**
 * Determines a student's active class status in a specific month of a given year.
 */
export function getStudentClassStatusInMonth(
  student: {
    tanggalDaftar?: Date | string | null
    siswaKelas?: Array<{ kelasId: string; kelas?: { id: string; nama: string } }>
    riwayatKelas?: Array<{
      id: string
      kelasId: string
      tanggalMulai: Date | string
      tanggalSelesai?: Date | string | null
      statusLulus?: boolean
      kelas?: { id: string; nama: string }
    }>
  },
  targetYear: number,
  monthIndex: number, // 0 = Jan, 1 = Feb, ..., 11 = Des
  filterKelasIdOrName?: string
): StudentClassStatus {
  const monthDate = new Date(targetYear, monthIndex, 15) // Mid-month reference date

  // 1. Check basic registration date
  if (student.tanggalDaftar) {
    const regDate = new Date(student.tanggalDaftar)
    if (!isNaN(regDate.getTime())) {
      const regYear = regDate.getFullYear()
      const regMonth = regDate.getMonth()
      if (regYear > targetYear || (regYear === targetYear && monthIndex < regMonth)) {
        return {
          isActive: false,
          isGraduatedFromClass: false,
          isNotEnrolledYet: true
        }
      }
    }
  }

  // 2. If student has riwayatKelas records
  if (student.riwayatKelas && student.riwayatKelas.length > 0) {
    // Find the record active for monthDate
    const currentActiveRiwayat = student.riwayatKelas.find((r) => {
      const start = new Date(r.tanggalMulai)
      const end = r.tanggalSelesai ? new Date(r.tanggalSelesai) : null
      return start <= monthDate && (!end || end > monthDate)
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
          activeKelasId: currentActiveRiwayat.kelasId,
          activeKelasNama: currentKelasNama
        }
      }
    }

    // Check if student was previously in filterKelasIdOrName but graduated before monthDate
    if (filterKelasIdOrName && filterKelasIdOrName !== "semua") {
      const pastRiwayatInFilter = student.riwayatKelas.find((r) => {
        const rName = r.kelas?.nama || ""
        const isTarget =
          r.kelasId === filterKelasIdOrName ||
          rName.toLowerCase().includes(filterKelasIdOrName.toLowerCase())
        if (!isTarget) return false
        const end = r.tanggalSelesai ? new Date(r.tanggalSelesai) : null
        return end && end <= monthDate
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

  // 3. Fallback for legacy students without riwayatKelas
  const currentKelasObj = student.siswaKelas && student.siswaKelas[0]?.kelas
  return {
    isActive: true,
    isGraduatedFromClass: false,
    isNotEnrolledYet: false,
    activeKelasId: student.siswaKelas && student.siswaKelas[0]?.kelasId,
    activeKelasNama: currentKelasObj?.nama
  }
}

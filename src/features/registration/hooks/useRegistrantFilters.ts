"use client"

import * as React from "react"
import { Registrant } from "../types"
import { extractRegistrantName } from "../utils/status-utils"

interface UseRegistrantFiltersParams {
  registrants: Registrant[]
  classes: any[]
  periodes: any[]
}

export function useRegistrantFilters({ registrants, classes, periodes }: UseRegistrantFiltersParams) {
  const safePeriodes = React.useMemo(() => (Array.isArray(periodes) ? periodes : []), [periodes])
  const safeClasses = React.useMemo(() => (Array.isArray(classes) ? classes : []), [classes])
  const safeRegistrants = React.useMemo(() => (Array.isArray(registrants) ? registrants : []), [registrants])

  // Filter & Sorting States
  const [search, setSearch] = React.useState("")
  const [selectedStatus, setSelectedStatus] = React.useState("semua")
  const [selectedClassId, setSelectedClassId] = React.useState("semua")
  const [selectedPeriodId, setSelectedPeriodId] = React.useState("semua")
  const [sortBy, setSortBy] = React.useState("newest") // newest, oldest, name-asc, name-desc

  // Pagination States
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(30)

  // Reset page to 1 when any filter changes
  React.useEffect(() => {
    setPage(1)
  }, [search, selectedStatus, selectedClassId, selectedPeriodId, sortBy])

  // Process filtering and sorting
  const filteredAndSortedRegistrants = React.useMemo(() => {
    let result = [...safeRegistrants]

    // 1. Search filter
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter((r) => {
        const name = extractRegistrantName(r).toLowerCase()
        const noReg = (r.nomor_pendaftaran || "").toLowerCase()
        return name.includes(q) || r.id.toLowerCase().includes(q) || noReg.includes(q)
      })
    }

    // 2. Status filter
    if (selectedStatus !== "semua") {
      result = result.filter((r) => r.status === selectedStatus)
    }

    // 3. Class filter
    if (selectedClassId !== "semua") {
      result = result.filter((r) => r.kelas_id === selectedClassId)
    }

    // 4. Period filter
    if (selectedPeriodId !== "semua") {
      result = result.filter((r) => r.periode_id === selectedPeriodId)
    }

    // 5. Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case "newest": {
          const tA = a.created_at ? new Date(a.created_at).getTime() : 0
          const tB = b.created_at ? new Date(b.created_at).getTime() : 0
          return tB - tA
        }
        case "oldest": {
          const tA = a.created_at ? new Date(a.created_at).getTime() : 0
          const tB = b.created_at ? new Date(b.created_at).getTime() : 0
          return tA - tB
        }
        case "name-asc":
          return extractRegistrantName(a).localeCompare(extractRegistrantName(b), undefined, { numeric: true })
        case "name-desc":
          return extractRegistrantName(b).localeCompare(extractRegistrantName(a), undefined, { numeric: true })
        default:
          return 0
      }
    })

    return result
  }, [safeRegistrants, search, selectedStatus, selectedClassId, selectedPeriodId, sortBy])

  // Calculate stats dynamically from filtered subset
  const statsList = React.useMemo(() => {
    const total = filteredAndSortedRegistrants.length
    const pendingVerif = filteredAndSortedRegistrants.filter((r) => r.status === "Menunggu_Verifikasi").length
    const approved = filteredAndSortedRegistrants.filter((r) => r.status === "Disetujui" || r.status === "Siswa_Aktif").length
    const rejected = filteredAndSortedRegistrants.filter((r) => r.status === "Ditolak").length

    return [
      { label: "Total Pendaftar", value: total, color: "indigo" as const },
      { label: "Menunggu Verifikasi", value: pendingVerif, color: "amber" as const },
      { label: "Disetujui", value: approved, color: "green" as const },
      { label: "Ditolak", value: rejected, color: "red" as const }
    ]
  }, [filteredAndSortedRegistrants])

  // Slice paginated list
  const paginatedRegistrants = React.useMemo(() => {
    const startIndex = (page - 1) * limit
    return filteredAndSortedRegistrants.slice(startIndex, startIndex + limit)
  }, [filteredAndSortedRegistrants, page, limit])

  return {
    safePeriodes,
    safeClasses,
    safeRegistrants,
    search, setSearch,
    selectedStatus, setSelectedStatus,
    selectedClassId, setSelectedClassId,
    selectedPeriodId, setSelectedPeriodId,
    sortBy, setSortBy,
    page, setPage,
    limit, setLimit,
    filteredAndSortedRegistrants,
    statsList,
    paginatedRegistrants
  }
}

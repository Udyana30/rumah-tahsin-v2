"use client"

import * as React from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { Periode, PeriodeFormData } from "../types/periode"

const fetcher = (url: string) =>
  fetch(url)
    .then((r) => {
      if (!r.ok) return { periode: [] }
      return r.json()
    })
    .then((d) => {
      if (Array.isArray(d?.periode)) return d.periode
      if (Array.isArray(d)) return d
      return []
    })
    .catch(() => [])

export function usePeriodeSettings() {
  const { data: periodesData, isLoading: loading, mutate } = useSWR<Periode[]>(
    "/api/settings/periode",
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    }
  )

  const rawPeriodes = Array.isArray(periodesData) ? periodesData : []
  const [saving, setSaving] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")

  const [modalOpen, setModalOpen] = React.useState(false)
  const [editPeriode, setEditPeriode] = React.useState<Periode | null>(null)
  
  const [formData, setFormData] = React.useState<PeriodeFormData>({
    nama: "",
    tanggalMulai: "",
    tanggalSelesai: "",
    tanggalTemuPerdana: "",
    tanggalKelasPerdana: "",
    bulanMulaiSpp: "",
    aktif: false,
  })

  // Global confirm dialog state
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [confirmConfig, setConfirmConfig] = React.useState<{
    title: string
    description: string
    confirmText?: string
    variant?: "destructive" | "warning" | "primary" | "default"
    onConfirm: () => void | Promise<void>
  }>({
    title: "",
    description: "",
    onConfirm: () => {},
  })

  const triggerConfirm = (config: {
    title: string
    description: string
    confirmText?: string
    variant?: "destructive" | "warning" | "primary" | "default"
    onConfirm: () => void | Promise<void>
  }) => {
    setConfirmConfig(config)
    setConfirmOpen(true)
  }

  const handleOpenAdd = () => {
    setEditPeriode(null)
    setFormData({
      nama: "",
      tanggalMulai: "",
      tanggalSelesai: "",
      tanggalTemuPerdana: "",
      tanggalKelasPerdana: "",
      bulanMulaiSpp: "",
      aktif: false,
    })
    setModalOpen(true)
  }

  const formatDateForInput = (dateStr?: string | Date | null) => {
    if (!dateStr) return ""
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return ""
      return d.toISOString().substring(0, 10)
    } catch {
      return ""
    }
  }

  const handleOpenEdit = (periode: Periode) => {
    setEditPeriode(periode)
    setFormData({
      nama: periode.nama,
      tanggalMulai: formatDateForInput(periode.tanggalMulai),
      tanggalSelesai: formatDateForInput(periode.tanggalSelesai),
      tanggalTemuPerdana: formatDateForInput(periode.tanggalTemuPerdana),
      tanggalKelasPerdana: formatDateForInput(periode.tanggalKelasPerdana),
      bulanMulaiSpp: formatDateForInput(periode.bulanMulaiSpp),
      aktif: periode.aktif,
    })
    setModalOpen(true)
  }

  const executeSave = async () => {
    setSaving(true)
    try {
      const payload = {
        id: editPeriode?.id,
        nama: formData.nama.trim(),
        tanggalMulai: formData.tanggalMulai || null,
        tanggalSelesai: formData.tanggalSelesai || null,
        tanggalTemuPerdana: formData.tanggalTemuPerdana || null,
        tanggalKelasPerdana: formData.tanggalKelasPerdana || null,
        bulanMulaiSpp: formData.bulanMulaiSpp || null,
        aktif: formData.aktif,
      }

      const method = editPeriode?.id ? "PUT" : "POST"
      const res = await fetch("/api/settings/periode", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Gagal menyimpan periode")

      toast.success(editPeriode?.id ? "Periode berhasil diperbarui" : "Periode berhasil ditambahkan")
      setModalOpen(false)
      mutate()
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan periode")
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async () => {
    if (!formData.nama.trim()) {
      toast.error("Nama periode wajib diisi")
      return
    }

    // Hanya tampilkan alert konfirmasi saat mengedit periode lama
    if (editPeriode) {
      triggerConfirm({
        title: "Simpan Perubahan Periode?",
        description: `Apakah Anda yakin ingin menyimpan perubahan pada periode "${formData.nama.trim()}"?`,
        confirmText: "Ya, Simpan",
        variant: "primary",
        onConfirm: executeSave,
      })
    } else {
      executeSave()
    }
  }

  const handleActivate = async (id: string) => {
    try {
      const res = await fetch("/api/settings/periode", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, aktif: true }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      toast.success("Periode berhasil diaktifkan secara global")
      mutate()
    } catch (err: any) {
      toast.error(err.message || "Gagal mengaktifkan periode")
    }
  }

  const handleDelete = (periode: Periode) => {
    triggerConfirm({
      title: "Hapus Periode Pendaftaran?",
      description: `Apakah Anda yakin ingin menghapus periode "${periode.nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`,
      confirmText: "Ya, Hapus Periode",
      variant: "destructive",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/settings/periode?id=${periode.id}`, { method: "DELETE" })
          const data = await res.json()
          if (!res.ok) throw new Error(data.detail)
          toast.success("Periode berhasil dihapus")
          setModalOpen(false)
          mutate()
        } catch (err: any) {
          toast.error(err.message || "Gagal menghapus periode")
        }
      },
    })
  }

  const AUTO_TRACK_KEY = "auto_track_periode_enabled"

  const [isAutoTrackEnabled, setIsAutoTrackEnabled] = React.useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(AUTO_TRACK_KEY)
      return stored === "true"
    }
    return false
  })

  // Fetch setting from database on mount
  React.useEffect(() => {
    let isMounted = true
    async function loadDBSetting() {
      try {
        const res = await fetch(`/api/settings/system?key=${AUTO_TRACK_KEY}`)
        if (res.ok) {
          const data = await res.json()
          if (data && data.value !== null && isMounted) {
            const enabled = data.value === "true"
            setIsAutoTrackEnabled(enabled)
            if (typeof window !== "undefined") {
              localStorage.setItem(AUTO_TRACK_KEY, String(enabled))
            }
          }
        }
      } catch (err) {
        console.error("Failed to load auto track setting from DB:", err)
      }
    }
    loadDBSetting()
    return () => {
      isMounted = false
    }
  }, [])

  // Synchronize period automatically on mount/load when auto-tracking is enabled
  React.useEffect(() => {
    if (!isAutoTrackEnabled || rawPeriodes.length === 0) return

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const matching = rawPeriodes.filter((p) => {
      if (!p.tanggalMulai) return false
      const start = new Date(p.tanggalMulai)
      start.setHours(0, 0, 0, 0)

      if (p.tanggalSelesai) {
        const end = new Date(p.tanggalSelesai)
        end.setHours(23, 59, 59, 999)
        return today >= start && today <= end
      }

      return today >= start
    })

    if (matching.length > 0) {
      matching.sort((a, b) => new Date(a.tanggalMulai!).getTime() - new Date(b.tanggalMulai!).getTime())
      const selected = matching[0]
      if (!selected.aktif) {
        handleActivate(selected.id)
      }
    }
  }, [isAutoTrackEnabled, rawPeriodes])

  const toggleAutoTrack = async () => {
    const nextState = !isAutoTrackEnabled
    setIsAutoTrackEnabled(nextState)
    if (typeof window !== "undefined") {
      localStorage.setItem(AUTO_TRACK_KEY, String(nextState))
    }

    // Persist to database asynchronously
    try {
      await fetch("/api/settings/system", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: AUTO_TRACK_KEY, value: String(nextState) }),
      })
    } catch (err) {
      console.error("Failed to save auto track setting to DB:", err)
    }

    if (nextState) {
      if (rawPeriodes.length === 0) {
        toast.success("Pelacak otomatis DIAKTIFKAN & tersimpan di database.")
        return
      }

      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const matching = rawPeriodes.filter((p) => {
        if (!p.tanggalMulai) return false
        const start = new Date(p.tanggalMulai)
        start.setHours(0, 0, 0, 0)

        if (p.tanggalSelesai) {
          const end = new Date(p.tanggalSelesai)
          end.setHours(23, 59, 59, 999)
          return today >= start && today <= end
        }

        return today >= start
      })

      if (matching.length === 0) {
        toast.warning("Pelacak otomatis DIAKTIFKAN. Belum ada periode yang mencakup tanggal hari ini.")
        return
      }

      matching.sort((a, b) => new Date(a.tanggalMulai!).getTime() - new Date(b.tanggalMulai!).getTime())
      const selected = matching[0]

      if (selected.aktif) {
        toast.success(`Pelacak otomatis DIAKTIFKAN. Periode "${selected.nama}" sudah aktif.`)
      } else {
        handleActivate(selected.id)
        toast.success(`Pelacak otomatis DIAKTIFKAN. Mengaktifkan periode "${selected.nama}".`)
      }
    } else {
      toast.info("Pelacak otomatis DINONAKTIFKAN. Mode pemilihan periode aktif beralih ke manual.")
    }
  }

  const filteredPeriodes = React.useMemo(() => {
    const list = Array.isArray(rawPeriodes) ? rawPeriodes : []
    if (!searchQuery.trim()) return list
    const q = searchQuery.toLowerCase()
    return list.filter((p) => p && p.nama && p.nama.toLowerCase().includes(q))
  }, [rawPeriodes, searchQuery])

  return {
    periodes: filteredPeriodes,
    rawPeriodes: rawPeriodes,
    loading,
    saving,
    searchQuery,
    setSearchQuery,
    modalOpen,
    setModalOpen,
    editPeriode,
    formData,
    setFormData,
    confirmOpen,
    setConfirmOpen,
    confirmConfig,
    handleOpenAdd,
    handleOpenEdit,
    handleSave,
    handleActivate,
    handleDelete,
    isAutoTrackEnabled,
    toggleAutoTrack,
    reload: mutate,
  }
}

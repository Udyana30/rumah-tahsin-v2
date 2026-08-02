"use client"

import * as React from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { BankAccount } from "../types/bank-account"

const fetcher = (url: string) =>
  fetch(url)
    .then((r) => {
      if (!r.ok) return { rekening: [] }
      return r.json()
    })
    .then((d) => {
      if (Array.isArray(d?.rekening)) return d.rekening
      if (Array.isArray(d)) return d
      return []
    })
    .catch(() => [])

export function useBankAccounts() {
  const { data: accountsData, isLoading: fetching, mutate } = useSWR<BankAccount[]>(
    "/api/settings/rekening",
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    }
  )

  const accounts = Array.isArray(accountsData) ? accountsData : []
  const [loadingCardId, setLoadingCardId] = React.useState<string | null>(null)
  const [modalOpen, setModalOpen] = React.useState(false)
  const [selectedAccount, setSelectedAccount] = React.useState<BankAccount | null>(null)
  const [copiedId, setCopiedId] = React.useState<string | null>(null)

  // Confirm dialog state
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

  const handleOpenAdd = React.useCallback(() => {
    setSelectedAccount(null)
    setModalOpen(true)
  }, [])

  const handleOpenEdit = React.useCallback((acc: BankAccount) => {
    setSelectedAccount(acc)
    setModalOpen(true)
  }, [])

  const handleDelete = React.useCallback((acc: BankAccount) => {
    const accId = acc.id
    if (!accId) return
    setConfirmConfig({
      title: "Hapus Metode Pembayaran?",
      description: `Apakah Anda yakin ingin menghapus metode pembayaran "${acc.bank}" (${acc.atasNama})? Data yang sudah dihapus tidak dapat dikembalikan.`,
      confirmText: "Ya, Hapus Metode",
      variant: "destructive",
      onConfirm: async () => {
        setLoadingCardId(accId)
        try {
          const res = await fetch(`/api/settings/rekening?id=${accId}`, { method: "DELETE" })
          const data = await res.json()
          if (!res.ok) throw new Error(data.detail)
          toast.success("Metode pembayaran berhasil dihapus")
          mutate()
        } catch (err: any) {
          toast.error(err.message || "Gagal menghapus")
        } finally {
          setLoadingCardId(null)
        }
      },
    })
    setConfirmOpen(true)
  }, [mutate])

  const handleToggleStatus = React.useCallback(async (acc: BankAccount) => {
    if (!acc.id) return
    setLoadingCardId(acc.id)
    try {
      const res = await fetch("/api/settings/rekening", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...acc, isActive: !acc.isActive }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      toast.success(acc.isActive ? "Dinonaktifkan" : "Diaktifkan")
      mutate()
    } catch (err: any) {
      toast.error(err.message || "Gagal mengubah status")
    } finally {
      setLoadingCardId(null)
    }
  }, [mutate])

  const handleCopy = React.useCallback((num: string, id: string) => {
    navigator.clipboard.writeText(num)
    setCopiedId(id)
    toast.success("Nomor rekening disalin")
    setTimeout(() => setCopiedId(null), 2000)
  }, [])

  const handleModalSuccess = React.useCallback(() => {
    mutate()
  }, [mutate])

  return {
    accounts,
    fetching,
    loadingCardId,
    modalOpen,
    setModalOpen,
    selectedAccount,
    copiedId,
    confirmOpen,
    setConfirmOpen,
    confirmConfig,
    handleOpenAdd,
    handleOpenEdit,
    handleDelete,
    handleToggleStatus,
    handleCopy,
    handleModalSuccess,
    fetchAccounts: mutate,
  }
}

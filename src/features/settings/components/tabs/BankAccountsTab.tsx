"use client"

import * as React from "react"
import { CreditCard, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LoadingState } from "@/components/ui/loading"
import { SectionHeader } from "../SectionHeader"
import { RekeningModal } from "../modals/RekeningModal"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { cn } from "@/lib/utils"
import { useBankAccounts } from "../../hooks/useBankAccounts"
import { BankCardVisual } from "../bank-account/BankCardVisual"
import { QrisCardVisual } from "../bank-account/QrisCardVisual"
import { CardMenu } from "../bank-account/CardMenu"

export function BankAccountsTab() {
  const {
    accounts,
    error,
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
  } = useBankAccounts()

  const safeAccounts = Array.isArray(accounts) ? accounts : []

  return (
    <div className="space-y-5">
      {/* Header + add button */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <SectionHeader
          icon={<CreditCard className="w-4 h-4 text-primary" />}
          title="Kelola Metode Pembayaran"
          desc="Rekening bank dan QRIS resmi untuk menerima pembayaran SPP dan pendaftaran."
        />
        {safeAccounts.length > 0 && (
          <Button onClick={handleOpenAdd} size="sm" className="gap-2 rounded-xl shrink-0 self-start sm:mt-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            Tambah Metode
          </Button>
        )}
      </div>

      {/* Content */}
      {error ? (
        <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium space-y-2">
          <p className="font-bold text-sm">Gagal memuat metode pembayaran dari server:</p>
          <p className="font-mono bg-background/50 p-2 rounded-xl border border-rose-500/20">
            {error?.response?.data?.detail || error?.message || "Terjadi kesalahan koneksi / otentikasi."}
          </p>
          <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
            Jika error berupa <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-bold">column settings_rekening.type does not exist</code>, jalankan <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-bold">npx prisma migrate deploy</code> di terminal VPS.
          </p>
        </div>
      ) : fetching ? (
        <LoadingState text="Memuat metode pembayaran..." />
      ) : safeAccounts.length === 0 ? (
        /* Empty state — unified interactive button */
        <button
          type="button"
          onClick={handleOpenAdd}
          className="w-full py-12 px-6 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 bg-card hover:bg-primary/5 transition-all text-center flex flex-col items-center justify-center gap-3 group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
            <CreditCard className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground group-hover:text-primary transition-colors">
              Belum Ada Metode Pembayaran
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto leading-relaxed">
              Tambahkan rekening bank atau QRIS agar siswa dapat melakukan pembayaran.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-sm">
            <Plus className="w-3.5 h-3.5" />
            Tambah Metode Pembayaran
          </div>
        </button>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {safeAccounts.map((acc, idx) => {
            const isQris = acc.type === "qris"
            const key = acc.id || String(idx)
            const isLoadingThisCard = loadingCardId === acc.id

            const menu = (
              <CardMenu
                acc={acc}
                onEdit={() => handleOpenEdit(acc)}
                onToggleStatus={() => handleToggleStatus(acc)}
                onDelete={() => handleDelete(acc)}
              />
            )

            return (
              <div key={key} className={cn("rounded-2xl transition-opacity relative", !acc.isActive && "opacity-60")}>
                {isQris ? (
                  <QrisCardVisual acc={acc} menu={menu} isLoading={isLoadingThisCard} />
                ) : (
                  <BankCardVisual acc={acc} copiedId={copiedId} onCopy={handleCopy} menu={menu} isLoading={isLoadingThisCard} />
                )}
              </div>
            )
          })}
        </div>
      )}

      <RekeningModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        accountToEdit={selectedAccount}
        onSuccess={handleModalSuccess}
      />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        {...confirmConfig}
      />
    </div>
  )
}

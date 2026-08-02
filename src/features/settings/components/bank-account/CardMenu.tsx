"use client"

import * as React from "react"
import { MoreVertical, Edit2, ToggleLeft, ToggleRight, Trash2 } from "lucide-react"
import { BankAccount } from "../../types/bank-account"

interface CardMenuProps {
  acc: BankAccount
  onEdit: () => void
  onToggleStatus: () => void
  onDelete: () => void
}

export function CardMenu({ acc, onEdit, onToggleStatus, onDelete }: CardMenuProps) {
  const [open, setOpen] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement>(null)

  // Close on outside click
  React.useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
        title="Aksi"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute right-0 top-8 z-50 min-w-[150px] rounded-xl border border-border bg-popover shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
          <button
            type="button"
            onClick={() => { setOpen(false); onEdit() }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors text-left cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
            Edit Data
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); onToggleStatus() }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors text-left cursor-pointer"
          >
            {acc.isActive
              ? <ToggleRight className="w-3.5 h-3.5 text-emerald-500" />
              : <ToggleLeft className="w-3.5 h-3.5 text-muted-foreground" />}
            {acc.isActive ? "Nonaktifkan" : "Aktifkan"}
          </button>
          <div className="border-t border-border" />
          <button
            type="button"
            onClick={() => { setOpen(false); onDelete() }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors text-left cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus
          </button>
        </div>
      )}
    </div>
  )
}

"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { BookOpen, Eye, FileText, Loader2, Pencil } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Registrant } from "../../types"
import { RegistrantAvatar } from "../RegistrantAvatar"
import { RegistrantStatusBadge } from "../RegistrantStatusBadge"
import { extractRegistrantName } from "../../utils/status-utils"

interface RegistrantTableProps {
  registrants: Registrant[]
  onEdit?: (registrant: Registrant) => void
  editingRegistrantId?: string | null
}

export function RegistrantTable({
  registrants,
  onEdit,
  editingRegistrantId,
}: RegistrantTableProps) {
  const router = useRouter()

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val)
  }

  return (
    <div className="overflow-x-auto relative">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#eef1f6]/60 dark:bg-[#121620]/30 select-none">
            {["No. Pendaftaran", "Nama Pendaftar", "Kelas", "Biaya", "Status", "Tanggal", "Aksi"].map((h) => (
              <th
                key={h}
                className={`px-6 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider ${
                  h === "Aksi" ? "text-right" : "text-left"
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {registrants.length === 0 ? (
            <tr>
              <td colSpan={7} className="text-center py-24 text-xs font-black text-muted-foreground">
                <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                Tidak ada data pendaftaran yang cocok.
              </td>
            </tr>
          ) : (
            registrants.map((p) => {
              const name = extractRegistrantName(p)
              return (
                <tr
                  key={p.id}
                  onClick={() => router.push(`/registrants/${p.id}`)}
                  className="border-t border-border/10 hover:bg-rose-500/5 transition-colors cursor-pointer select-none"
                >
                  <td className="px-6 py-4 text-[10px] font-mono font-bold text-muted-foreground">
                    {p.nomor_pendaftaran || p.id}
                  </td>
                  <td className="px-6 py-4 text-xs font-black text-foreground">
                    <div className="flex items-center gap-2.5">
                      <RegistrantAvatar nama={name} status={p.status} size="sm" />
                      <span className="truncate">{name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0.5 px-2.5 bg-pink-500/10 border-pink-500/20 text-pink-700 dark:text-pink-400 font-bold flex items-center gap-1 w-fit"
                    >
                      <BookOpen className="w-3 h-3 text-pink-500" />
                      {p.kelas_nama}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-xs font-bold text-foreground">{formatRupiah(p.biaya)}</td>
                  <td className="px-6 py-4">
                    <RegistrantStatusBadge status={p.status} size="sm" />
                  </td>
                  <td className="px-6 py-4 text-[10px] text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString("id-ID")}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {onEdit && (
                        <Button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onEdit(p)
                          }}
                          disabled={editingRegistrantId === p.id}
                          size="icon"
                          variant="outline"
                          title="Edit Data Formulir"
                          className="rounded-xl border-border/15 hover:border-primary/40 hover:text-primary bg-card h-8 w-8"
                        >
                          {editingRegistrantId === p.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Pencil className="w-3.5 h-3.5" />
                          )}
                        </Button>
                      )}
                      <Button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/registrants/${p.id}`)
                        }}
                        size="icon"
                        variant="outline"
                        title="Lihat Detail"
                        className="rounded-xl border-border/15 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 bg-card h-8 w-8"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}

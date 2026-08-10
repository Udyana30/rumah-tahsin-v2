import * as React from "react"
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { TunggakanSiswa, WhatsAppTemplateConfig } from "../types"
import { TunggakanTable } from "@/features/payment/components/status-spp/TunggakanTable"

interface PemantauanSppTableProps {
  tunggakan: TunggakanSiswa[]
  waConfig: WhatsAppTemplateConfig | null
  selectedYear?: number
}

export function PemantauanSppTable({ tunggakan, waConfig, selectedYear }: PemantauanSppTableProps) {
  return (
    <Card data-testid="table-pemantauan-spp" className="overflow-hidden">
      <CardHeader className="pb-4 border-b border-border/10">
        <CardTitle className="text-base font-black">Pemantauan SPP</CardTitle>
        <CardDescription className="text-[11px]">
          Daftar siswa dengan total tunggakan SPP tertinggi (10 Teratas)
        </CardDescription>
      </CardHeader>
      <TunggakanTable
        rawTunggakanSiswa={tunggakan}
        selectedYear={selectedYear || new Date().getFullYear()}
        waConfig={waConfig}
        limit={10}
        emptyText="Tidak ada tunggakan pembayaran."
      />
    </Card>
  )
}

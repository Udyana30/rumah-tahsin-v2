"use client"

import * as React from "react"
import { GraduationCap, UserMinus, CalendarRange } from "lucide-react"
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { RekapKelulusanPeriode } from "../types"

interface GraduationDropoutChartProps {
  data?: RekapKelulusanPeriode[]
  selectedYear?: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: ReadonlyArray<{
    dataKey?: string
    value?: number
    payload?: RekapKelulusanPeriode
  }>
}

function RetentionTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0]?.payload
  if (!row) return null

  const lulusCount = row.lulus ?? 0
  const keluarCount = row.keluar ?? 0

  return (
    <div className="rounded-2xl border border-border/60 bg-popover/95 backdrop-blur-md px-3.5 py-2.5 shadow-lg text-xs space-y-1.5 min-w-[170px]">
      <div className="font-black text-foreground border-b border-border/20 pb-1">
        {row.bulanNama} {row.tahun}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#8b5cf6]" />
          Santri Lulus
        </span>
        <span className="font-black text-purple-600 dark:text-purple-400">
          {lulusCount} santri
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#f43f5e]" />
          Santri Keluar
        </span>
        <span className="font-black text-rose-600 dark:text-rose-400">
          {keluarCount} santri
        </span>
      </div>
    </div>
  )
}

export function GraduationDropoutChart({ data = [], selectedYear }: GraduationDropoutChartProps) {
  const displayYear = selectedYear || (data[0]?.tahun ? String(data[0].tahun) : String(new Date().getFullYear()))

  const totals = React.useMemo(() => {
    return data.reduce(
      (acc, item) => ({
        lulus: acc.lulus + (item.lulus || 0),
        keluar: acc.keluar + (item.keluar || 0),
      }),
      { lulus: 0, keluar: 0 }
    )
  }, [data])

  const hasAnyActivity = totals.lulus > 0 || totals.keluar > 0

  return (
    <Card
      data-testid="chart-lulus-keluar-periode"
      className="h-full flex flex-col justify-between overflow-hidden border border-border/10 shadow-xs"
    >
      <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3">
        <div className="space-y-1 min-w-0">
          <CardTitle className="text-base font-black tracking-tight">
            Statistik Retensi Santri
          </CardTitle>
          <CardDescription className="text-[11px] leading-snug">
            Jumlah santri lulus / keluar per bulan ({displayYear})
          </CardDescription>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 whitespace-nowrap">
            <GraduationCap className="w-3 h-3 shrink-0" />
            <span>Lulus: {totals.lulus}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 whitespace-nowrap">
            <UserMinus className="w-3 h-3 shrink-0" />
            <span>Keluar: {totals.keluar}</span>
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between pt-2 pb-4 relative">
        <div className="w-full h-72 flex-1 min-h-[260px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 12, right: 12, left: -20, bottom: 0 }}
              barGap={4}
              barCategoryGap="24%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
                strokeOpacity={0.35}
              />
              <XAxis
                dataKey="bulan"
                axisLine={false}
                tickLine={false}
                interval={0}
                tick={{ fontSize: 10.5, fontWeight: 600, fill: "var(--muted-foreground)" }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                allowDecimals={false}
                domain={[0, (dataMax: number) => Math.max(dataMax, 4)]}
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.08)", radius: 8 }}
                content={<RetentionTooltip />}
              />
              <Bar
                dataKey="lulus"
                name="Santri Lulus"
                fill="#8b5cf6"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
              <Bar
                dataKey="keluar"
                name="Santri Keluar"
                fill="#f43f5e"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>

          {!hasAnyActivity && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-background/80 backdrop-blur-xs border border-border/30 text-[11px] font-semibold text-muted-foreground shadow-xs">
                <CalendarRange className="w-3.5 h-3.5 text-muted-foreground/70" />
                <span>Belum ada data kelulusan maupun santri keluar di tahun {displayYear}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-6 pt-3 border-t border-border/10 text-[11px] font-bold text-muted-foreground select-none">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#8b5cf6] shadow-xs" />
            <span>Santri Lulus</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#f43f5e] shadow-xs" />
            <span>Santri Keluar / Berhenti</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

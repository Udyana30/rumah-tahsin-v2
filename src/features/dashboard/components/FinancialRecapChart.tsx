import * as React from "react"
import { TrendingUp } from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { formatRupiah } from "@/utils/currency-utils"
import { RekapKeuangan } from "../types"

interface FinancialRecapChartProps {
  data: RekapKeuangan[]
  selectedYear: string
}

export function FinancialRecapChart({ data, selectedYear }: FinancialRecapChartProps) {
  return (
    <Card data-testid="chart-rekap-keuangan" className="lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-base font-black">Rekapitulasi Keuangan</CardTitle>
          <CardDescription className="text-[11px]">Pemasukan SPP tahun {selectedYear}</CardDescription>
        </div>
        <div className="flex items-center gap-1 text-[10px] font-extrabold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-950/30">
          <TrendingUp className="w-3.5 h-3.5" />
          Tahun {selectedYear}
        </div>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="pinkGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary, #6366f1)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="var(--color-primary, #6366f1)" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="bulan"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
              tickFormatter={(v) => (v ? `${v / 1_000_000}Jt` : "0")}
            />
            <Tooltip
              cursor={{ stroke: "rgba(99, 102, 241, 0.15)", strokeWidth: 1.5 }}
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 16,
                fontSize: 12,
                boxShadow: "var(--shadow-outset)"
              }}
              formatter={(v: any) => [formatRupiah(v), "Pemasukan"]}
            />
            <Area
              type="monotone"
              dataKey="nominal"
              stroke="var(--color-primary, #6366f1)"
              strokeWidth={2.5}
              fill="url(#pinkGradient)"
              dot={{ r: 3, fill: "var(--color-primary, #6366f1)", strokeWidth: 1, stroke: "#fff" }}
              activeDot={{ r: 5, fill: "var(--color-primary, #6366f1)", strokeWidth: 2, stroke: "#fff" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

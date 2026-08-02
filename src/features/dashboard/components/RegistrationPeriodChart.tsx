import * as React from "react"
import { TrendingUp, TrendingDown, Layers } from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { RekapPendaftaranPeriode } from "../types"

interface RegistrationPeriodChartProps {
  data?: RekapPendaftaranPeriode[]
}

export function RegistrationPeriodChart({ data = [] }: RegistrationPeriodChartProps) {
  // Calculate latest period trend (compared to previous period)
  const latestItem = data[data.length - 1]
  const latestTrend = latestItem?.trendPercent ?? 0
  const isPositiveTrend = latestTrend >= 0

  return (
    <Card data-testid="chart-rekap-pendaftaran" className="h-full flex flex-col justify-between overflow-hidden border border-border/10 shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-base font-black">Grafik Pendaftaran Per Periode</CardTitle>
          <CardDescription className="text-[11px]">Tren kenaikan / penurunan pendaftar baru per tanggal mulai periode</CardDescription>
        </div>
        {data.length > 1 && (
          <div
            className={`flex items-center gap-1 text-[10px] font-extrabold px-3 py-1 rounded-full border ${
              isPositiveTrend
                ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-950/30"
                : "bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-950/30"
            }`}
          >
            {isPositiveTrend ? (
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
            )}
            <span>{isPositiveTrend ? `+${latestTrend}%` : `${latestTrend}%`} vs Periode Lalu</span>
          </div>
        )}
      </CardHeader>
      <CardContent className="h-72 pt-2">
        {data.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-xs font-medium space-y-2">
            <Layers className="w-8 h-8 opacity-30" />
            <span>Belum ada data periode pendaftaran</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="amberGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="tanggalMulaiFormatted"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ stroke: "rgba(245, 158, 11, 0.2)", strokeWidth: 1.5 }}
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 16,
                  fontSize: 12,
                  boxShadow: "var(--shadow-outset)"
                }}
                formatter={(val: any) => [`${val} orang`, "Total Pendaftar"]}
                labelFormatter={(_label: any, payload: any) => {
                  const item = payload?.[0]?.payload
                  return item ? `Periode: ${item.periodeNama} (Tgl: ${item.tanggalMulaiFormatted})` : _label
                }}
              />
              <Area
                type="monotone"
                dataKey="totalPendaftar"
                stroke="#f59e0b"
                strokeWidth={3}
                fill="url(#amberGradient)"
                dot={{ r: 4, fill: "#f59e0b", strokeWidth: 1.5, stroke: "#fff" }}
                activeDot={{ r: 6, fill: "#d97706", strokeWidth: 2, stroke: "#fff" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}

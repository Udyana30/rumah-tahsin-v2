import * as React from "react"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { StatusSPP } from "../types"

interface SppStatusChartProps {
  data: StatusSPP[]
}

export function SppStatusChart({ data }: SppStatusChartProps) {
  const total = (data[0]?.value || 0) + (data[1]?.value || 0)
  const totalSudah = data[0]?.value || 0

  return (
    <Card data-testid="chart-status-spp">
      <CardHeader>
        <CardTitle className="text-base font-black">Status SPP</CardTitle>
        <CardDescription className="text-[11px]">Distribusi pembayaran periode terpilih</CardDescription>
      </CardHeader>
      <CardContent className="relative flex flex-col items-center">
        <div className="relative h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={75}
                paddingAngle={3}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  fontSize: 11
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground font-black">Total</span>
            <span className="text-2xl font-black text-foreground">{total.toLocaleString("id-ID")}</span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold mt-0.5">
              {total ? ((totalSudah / total) * 100).toFixed(0) : 0}% lunas
            </span>
          </div>
        </div>

        <div className="w-full space-y-2 border-t border-border/10 pt-4 mt-2">
          {data.map((s) => (
            <div key={s.name} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                <span className="text-muted-foreground font-bold">{s.name}</span>
              </div>
              <span className="font-extrabold text-foreground">{s.value.toLocaleString("id-ID")} siswa</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Megaphone, Target, Share2, Compass, Globe } from "lucide-react"

interface MarketingAttributionItem {
  name: string
  count: number
  percentage: number
  color: string
}

interface MarketingSummaryCardProps {
  data?: MarketingAttributionItem[]
}

const ICON_MAP: Record<string, any> = {
  "Meta Ads": Target,
  "Instagram Bio": Share2,
  "WhatsApp": Megaphone,
  "Google Search": Compass,
  "Organik / Langsung": Globe,
}

export function MarketingSummaryCard({ data = [] }: MarketingSummaryCardProps) {
  const totalCount = React.useMemo(
    () => data.reduce((acc, item) => acc + item.count, 0),
    [data]
  )

  return (
    <Card className="border border-border bg-card shadow-sm h-full flex flex-col justify-between">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 dark:bg-blue-400/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-foreground">Data Pemasaran</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Ringkasan asal sumber kedatangan pendaftar
              </CardDescription>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            {totalCount} Pendaftar
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-1 flex-1 flex flex-col justify-center">
        {data.length === 0 ? (
          <div className="text-center py-6 text-xs text-muted-foreground">
            Belum ada data pemasaran tersimpan
          </div>
        ) : (
          data.map((item) => {
            const IconComponent = ICON_MAP[item.name] || Globe
            return (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <IconComponent className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>{item.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <span className="text-foreground">{item.count}</span>
                    <span className="text-muted-foreground text-[10px]">({item.percentage}%)</span>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="w-full h-2 bg-muted/60 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-500 rounded-full"
                    style={{
                      width: `${Math.max(item.percentage, item.count > 0 ? 4 : 0)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}

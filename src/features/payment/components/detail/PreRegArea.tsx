"use client"

import * as React from "react"
import { UserRoundX } from "lucide-react"

export interface PreRegAreaProps {
  monthCount: number
  registrationLabel: string
}

interface RowDef {
  rowIndex: number
  span: number
  isFirst: boolean
  isLast: boolean
  roundTL: boolean
  roundTR: boolean
  roundBL: boolean
  roundBR: boolean
}

function computeRows(monthCount: number): RowDef[] {
  if (monthCount <= 0) return []

  const rows: { rowIndex: number; span: number }[] = []
  let remaining = monthCount
  let rIdx = 0
  while (remaining > 0) {
    const span = Math.min(3, remaining)
    rows.push({ rowIndex: rIdx, span })
    remaining -= span
    rIdx++
  }

  return rows.map((row, idx, arr): RowDef => {
    const isFirst = idx === 0
    const isLast = idx === arr.length - 1
    const isOnly = arr.length === 1
    const nextSpan = !isLast ? arr[idx + 1].span : 0
    const roundTL = isFirst
    const roundTR = isFirst || (row.span < 3)
    const roundBL = isLast
    const roundBR = isLast || (nextSpan < 3)

    return {
      ...row,
      isFirst,
      isLast,
      roundTL,
      roundTR,
      roundBL,
      roundBR,
    }
  })
}

export function PreRegArea({ monthCount, registrationLabel }: PreRegAreaProps) {
  const rows = React.useMemo(() => computeRows(monthCount), [monthCount])

  if (rows.length === 0) return null

  // Bounding box dimensions for the absolute text overlay
  const colSpan = Math.min(3, monthCount)
  const rowSpan = rows.length

  return (
    <>
      {/* Background blocks rendered to fill the grid cells */}
      {rows.map((row) => {
        const borderTop = row.isFirst ? "border-t" : ""
        const borderBottom = row.isLast ? "border-b" : ""
        const borderSides = "border-l border-r"
        const borderClass = `${borderTop} ${borderBottom} ${borderSides} border-dashed border-slate-300/60 dark:border-slate-700/50`

        // Corner rounding classes
        const roundTL = row.roundTL ? "rounded-tl-xl" : "rounded-tl-none"
        const roundTR = row.roundTR ? "rounded-tr-xl" : "rounded-tr-none"
        const roundBL = row.roundBL ? "rounded-bl-xl" : "rounded-bl-none"
        const roundBR = row.roundBR ? "rounded-br-xl" : "rounded-br-none"
        const roundClass = `${roundTL} ${roundTR} ${roundBL} ${roundBR}`

        // Row/col span classes
        const spanClass = row.span === 3 ? "col-span-3" : row.span === 2 ? "col-span-2" : "col-span-1"

        // Margin to collapse grid gaps vertically
        const marginClass = !row.isFirst ? "-mt-2" : ""

        return (
          <div
            key={row.rowIndex}
            title={`Belum Terdaftar (Terdaftar mulai ${registrationLabel})`}
            className={`
              bg-slate-200/40 dark:bg-slate-800/20
              min-h-[46px] select-none transition-all duration-150
              ${spanClass} ${roundClass} ${borderClass} ${marginClass}
            `.replace(/\s+/g, " ").trim()}
          />
        )
      })}

      {/* Floating absolute text overlay centered inside the bounding box */}
      <div
        style={{
          gridColumn: `1 / span ${colSpan}`,
          gridRow: `1 / span ${rowSpan}`,
        }}
        className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center gap-0.5 z-10"
      >
        <UserRoundX className="w-3.5 h-3.5 text-slate-400/80 dark:text-slate-500/80" />
        <span className="text-[8px] font-black tracking-wider text-center text-slate-400/70 dark:text-slate-500/70 leading-tight">
          Belum Terdaftar
        </span>
      </div>
    </>
  )
}

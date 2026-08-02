"use client"

import * as React from "react"
import { SppTableRow } from "./SppTableRow"
import { ArrearEntry } from "../../utils/spp-arrears"

interface TunggakanTableRowProps {
  entry: ArrearEntry
  selectedYear: number
  onClick: () => void
  onRemind: () => void
}

export const TunggakanTableRow = React.memo(function TunggakanTableRow({
  entry,
  selectedYear,
  onClick,
  onRemind,
}: TunggakanTableRowProps) {
  return (
    <SppTableRow
      mode="tunggakan"
      entry={entry}
      selectedYear={selectedYear}
      onClick={onClick}
      onRemind={onRemind}
    />
  )
})


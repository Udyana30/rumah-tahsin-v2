"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { SearchInput, type SearchInputProps } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

/**
 * FilterSearchInput — Alias for global SearchInput from input.tsx
 */
export type FilterSearchInputProps = SearchInputProps
export const FilterSearchInput = SearchInput

/**
 * FilterButton — Tactile 3D Filter Trigger Button (for Dialogs / Actions)
 */
export interface FilterButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode
  label: string
  active?: boolean
  badgeCount?: number | string
  variant?: "default" | "active" | "outline"
}

export const FilterButton = React.forwardRef<HTMLButtonElement, FilterButtonProps>(
  ({ icon, label, active = false, badgeCount, className, onClick, variant = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-2 h-9 px-3.5 text-[11px] font-bold rounded-xl select-none cursor-pointer transition-all duration-150 active:translate-y-[1px] active:scale-[0.98]",
          // 3D Skeuomorphic border & highlights
          "border border-t-white/80 dark:border-t-white/20",
          active
            ? "bg-primary/10 text-primary border-primary/30 shadow-[0_1px_2px_rgba(0,0,0,0.05),_inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),_inset_0_1px_0_rgba(255,255,255,0.15)]"
            : "bg-card/90 dark:bg-[#161c28]/90 text-foreground border-black/10 dark:border-white/10 hover:bg-foreground/[0.03] shadow-[0_1px_2px_rgba(0,0,0,0.05),_inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),_inset_0_1px_0_rgba(255,255,255,0.1)]",
          className
        )}
        {...props}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="truncate">{label}</span>
        {active && (
          <span className="w-2 h-2 rounded-full bg-primary ring-2 ring-background animate-pulse shrink-0" />
        )}
        {badgeCount !== undefined && badgeCount !== null && (
          <span className="ml-0.5 px-1.5 py-0.2 rounded-md bg-primary/15 text-primary text-[9px] font-black">
            {badgeCount}
          </span>
        )}
      </button>
    )
  }
)
FilterButton.displayName = "FilterButton"

/**
 * FilterSelect — Modern 3D Dropdown Trigger for Filters
 */
export interface FilterOption {
  value: string
  label: string
  icon?: React.ReactNode
}

export interface FilterSelectProps {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  icon?: React.ReactNode
  options?: FilterOption[]
  children?: React.ReactNode
  active?: boolean
  disabled?: boolean
  className?: string
  width?: string
}

export function FilterSelect({
  value,
  onValueChange,
  placeholder = "Pilih",
  icon,
  options,
  children,
  active = false,
  disabled = false,
  className,
  width = "w-[140px]",
}: FilterSelectProps) {
  const isActive = active || (value !== "all" && value !== "semua" && value !== "" && value !== "0")

  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger
        className={cn(
          "h-9 px-3.5 text-[11px] font-bold rounded-xl cursor-pointer select-none transition-all duration-150 active:translate-y-[1px] active:scale-[0.98]",
          "border border-t-white/80 dark:border-t-white/20 shrink-0",
          isActive
            ? "bg-primary/10 text-primary border-primary/30 shadow-[0_1px_2px_rgba(0,0,0,0.05),_inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),_inset_0_1px_0_rgba(255,255,255,0.15)]"
            : "bg-card/90 dark:bg-[#161c28]/90 text-foreground border-black/10 dark:border-white/10 hover:bg-foreground/[0.03] shadow-[0_1px_2px_rgba(0,0,0,0.05),_inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),_inset_0_1px_0_rgba(255,255,255,0.1)]",
          width,
          className
        )}
        rightIcon={
          isActive ? (
            <span className="w-2 h-2 rounded-full bg-primary ring-2 ring-primary/20 shrink-0 ml-1.5 animate-pulse" />
          ) : undefined
        }
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {icon && <span className="shrink-0">{icon}</span>}
          <span className="truncate">
            <SelectValue placeholder={placeholder} />
          </span>
        </div>
      </SelectTrigger>
      <SelectContent className="bg-card/95 dark:bg-[#161c28]/95 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-xl shadow-lg p-1 min-w-[150px]">
        {options
          ? options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-xs font-semibold py-1.5 rounded-lg">
                <div className="flex items-center gap-2">
                  {opt.icon}
                  <span>{opt.label}</span>
                </div>
              </SelectItem>
            ))
          : children}
      </SelectContent>
    </Select>
  )
}

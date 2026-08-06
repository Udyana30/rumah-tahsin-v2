"use client"

import * as React from "react"
import { Check, ChevronsUpDown, X, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export interface MultiSelectOption {
  value: string
  label: string
  description?: string
}

interface MultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  maxDisplayedBadges?: number
  searchThreshold?: number
}

export function MultiSelect({
  options,
  value = [],
  onChange,
  placeholder = "Pilih opsi...",
  disabled = false,
  className,
  maxDisplayedBadges = 3,
  searchThreshold = 15,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [dropdownPosition, setDropdownPosition] = React.useState<"bottom" | "top">("bottom")
  const containerRef = React.useRef<HTMLDivElement>(null)

  const showSearch = options.length > searchThreshold

  // Dynamically calculate dropdown direction based on container position relative to viewport midpoint
  const calculatePosition = React.useCallback(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight
      const isBelowMiddle = rect.top + rect.height / 2 > viewportHeight / 2
      setDropdownPosition(isBelowMiddle ? "top" : "bottom")
    }
  }, [])

  React.useLayoutEffect(() => {
    if (open) {
      calculatePosition()
      window.addEventListener("scroll", calculatePosition, true)
      window.addEventListener("resize", calculatePosition)
      return () => {
        window.removeEventListener("scroll", calculatePosition, true)
        window.removeEventListener("resize", calculatePosition)
      }
    }
  }, [open, calculatePosition])

  // Close dropdown on click outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const filteredOptions = React.useMemo(() => {
    if (!search.trim()) return options
    const q = search.toLowerCase()
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    )
  }, [options, search])

  const toggleOption = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue))
    } else {
      onChange([...value, optionValue])
    }
  }

  const removeOption = (e: React.MouseEvent, optionValue: string) => {
    e.stopPropagation()
    onChange(value.filter((v) => v !== optionValue))
  }

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange([])
  }

  const selectedLabels = React.useMemo(() => {
    return options.filter((opt) => value.includes(opt.value))
  }, [options, value])

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(!open)}
        className={cn(
          "flex min-h-10 w-full items-center justify-between rounded-xl border border-border/15 bg-background px-3 py-1.5 text-xs text-foreground shadow-xs transition-all focus:outline-hidden focus:ring-2 focus:ring-primary/20",
          open && "ring-2 ring-primary/20 border-primary/30",
          disabled && "opacity-50 cursor-not-allowed bg-muted/20"
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5 overflow-hidden">
          {selectedLabels.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <>
              {selectedLabels.slice(0, maxDisplayedBadges).map((opt) => (
                <Badge
                  key={opt.value}
                  variant="default"
                  className="rounded-lg bg-primary text-white border-transparent hover:bg-primary/90 px-2.5 py-0.5 text-[11px] font-bold flex items-center gap-1.5 shrink-0 shadow-2xs"
                >
                  <span className="truncate max-w-[130px]">{opt.label}</span>
                  {!disabled && (
                    <X
                      className="w-3.5 h-3.5 text-white/80 hover:text-white hover:bg-white/20 rounded-full p-0.5 transition-colors cursor-pointer"
                      onClick={(e) => removeOption(e, opt.value)}
                    />
                  )}
                </Badge>
              ))}
              {selectedLabels.length > maxDisplayedBadges && (
                <Badge
                  variant="outline"
                  className="rounded-lg bg-muted text-muted-foreground text-[10px] font-bold border border-border/20 px-1.5 py-0.5"
                >
                  +{selectedLabels.length - maxDisplayedBadges} lagi
                </Badge>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 ml-2">
          {value.length > 0 && !disabled && (
            <div
              role="button"
              tabIndex={0}
              onClick={clearAll}
              className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              title="Hapus Semua"
            >
              <X className="w-3.5 h-3.5" />
            </div>
          )}
          <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
      </button>

      {/* Popover Dropdown Panel */}
      {open && (
        <div
          className={cn(
            "absolute left-0 right-0 z-50 rounded-xl border border-border/20 bg-card/95 p-2 shadow-lg backdrop-blur-md space-y-2",
            dropdownPosition === "top"
              ? "bottom-full mb-1 animate-in fade-in-50 slide-in-from-bottom-2 zoom-in-95"
              : "top-full mt-1 animate-in fade-in-50 slide-in-from-top-2 zoom-in-95"
          )}
        >
          {/* Search Input - Only shown when options count exceeds searchThreshold (15) */}
          {showSearch && (
            <div className="relative flex items-center mb-1">
              <Search className="absolute left-2.5 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari..."
                className="w-full rounded-lg bg-muted/40 pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary/30"
                autoFocus
              />
            </div>
          )}

          {/* Options List */}
          <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-xs text-muted-foreground">
                Tidak ada opsi ditemukan.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = value.includes(opt.value)
                return (
                  <div
                    key={opt.value}
                    onClick={() => toggleOption(opt.value)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs cursor-pointer select-none transition-colors",
                      isSelected
                        ? "bg-primary/10 text-primary font-bold"
                        : "hover:bg-muted/60 text-foreground"
                    )}
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="truncate">{opt.label}</span>
                      {opt.description && (
                        <span className="text-[10px] text-muted-foreground truncate">
                          {opt.description}
                        </span>
                      )}
                    </div>
                    <div
                      className={cn(
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                        isSelected
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-border/40"
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

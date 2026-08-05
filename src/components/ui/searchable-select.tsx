"use client"

import * as React from "react"
import { Check, ChevronDown, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export interface SearchableSelectOption {
  value: string
  label: string
  sublabel?: string
}

export interface SearchableSelectProps {
  options: SearchableSelectOption[]
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  disabled?: boolean
  className?: string
  threshold?: number
}

export function SearchableSelect({
  options = [],
  value,
  onValueChange,
  placeholder = "Pilih opsi...",
  searchPlaceholder = "Cari...",
  disabled = false,
  className,
  threshold = 15,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const inputRef = React.useRef<HTMLInputElement>(null)

  // Show search input ONLY if options length exceeds threshold (>15 items)
  const showSearch = options.length > threshold

  // Auto focus search input when popover opens
  React.useEffect(() => {
    if (open && showSearch) {
      const timer = setTimeout(() => {
        inputRef.current?.focus()
      }, 50)
      return () => clearTimeout(timer)
    } else {
      setSearch("")
    }
  }, [open, showSearch])

  const filteredOptions = React.useMemo(() => {
    if (!search.trim() || !showSearch) return options
    const q = search.toLowerCase()
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    )
  }, [options, search, showSearch])

  const selectedOption = React.useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-9.5 w-full items-center justify-between rounded-xl border border-black/10 dark:border-white/10 border-t-white/80 dark:border-t-white/20 bg-card/90 dark:bg-[#161c28]/90 px-3.5 py-2 text-xs font-bold text-foreground shadow-sm hover:bg-foreground/[0.03] transition-all duration-150 focus:outline-none focus:ring-1 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer group",
            className
          )}
        >
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60 shrink-0 text-muted-foreground group-data-[state=open]:rotate-180 transition-transform duration-200 ml-1.5" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[220px] p-1.5 bg-card/95 backdrop-blur-md border border-border/20 rounded-xl shadow-xl z-50 text-xs"
      >
        {showSearch && (
          <div className="relative mb-1.5 p-1 border-b border-border/10">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-muted/40 rounded-lg border border-border/15 focus:outline-none focus:ring-1 focus:ring-primary/50 text-foreground placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
          {filteredOptions.length === 0 ? (
            <div className="py-4 text-center text-[11px] text-muted-foreground italic">
              Tidak ada hasil ditemukan
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onValueChange(opt.value)
                    setOpen(false)
                  }}
                  className={cn(
                    "relative flex w-full cursor-pointer select-none items-center justify-between rounded-lg py-2 pl-7 pr-3 text-xs outline-none transition-all duration-150 font-semibold text-left",
                    isSelected
                      ? "bg-primary text-white font-extrabold shadow-sm"
                      : "text-foreground hover:bg-primary/10 hover:text-primary"
                  )}
                >
                  {isSelected && (
                    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                      <Check className="h-3.5 w-3.5 text-white shrink-0 stroke-[2.5]" />
                    </span>
                  )}
                  <span className="truncate">{opt.label}</span>
                  {opt.sublabel && (
                    <span
                      className={cn(
                        "text-[10px] shrink-0 ml-2",
                        isSelected ? "text-white/80" : "text-muted-foreground"
                      )}
                    >
                      {opt.sublabel}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

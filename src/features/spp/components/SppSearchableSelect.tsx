"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Search, Layers, GraduationCap } from "lucide-react"
import { cn } from "@/lib/utils"

export interface OptionItem {
  value: string
  label: string
  sublabel?: string | null
}

interface SppSearchableSelectProps {
  options: OptionItem[]
  value: string
  onChange: (value: string) => void
  placeholder: string
  searchPlaceholder?: string
  disabled?: boolean
  icon?: React.ReactNode
}

export function SppSearchableSelect({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder = "Ketik untuk mencari...",
  disabled = false,
  icon
}: SppSearchableSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [filterQuery, setFilterQuery] = React.useState("")
  const containerRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const selectedOption = options.find((opt) => opt.value === value)

  const filteredOptions = React.useMemo(() => {
    if (!filterQuery.trim()) return options
    const q = filterQuery.toLowerCase()
    return options.filter(
      (opt) => opt.label.toLowerCase().includes(q) || (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    )
  }, [options, filterQuery])

  // Close dropdown on click outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Auto focus search input when opened
  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus()
      }, 50)
    } else {
      setFilterQuery("")
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={cn(
          "w-full h-11 px-3.5 rounded-xl border text-left flex items-center justify-between transition-all duration-200 select-none shadow-xs text-xs font-semibold",
          disabled
            ? "bg-muted/40 border-border/30 text-muted-foreground/50 cursor-not-allowed"
            : isOpen
            ? "bg-card border-primary ring-2 ring-primary/20 text-foreground"
            : "bg-card border-border/60 hover:border-primary/50 text-foreground"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 truncate">
          {icon && <span className="text-primary shrink-0">{icon}</span>}
          {selectedOption ? (
            <div className="truncate">
              <span className="font-bold text-foreground">{selectedOption.label}</span>
              {selectedOption.sublabel && (
                <span className="text-[10px] text-muted-foreground ml-2 font-normal">
                  ({selectedOption.sublabel})
                </span>
              )}
            </div>
          ) : (
            <span className="text-muted-foreground font-medium truncate">{placeholder}</span>
          )}
        </div>
        <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 ml-2" />
      </button>

      {/* Searchable Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1.5 bg-popover border border-border/80 rounded-xl shadow-outset overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Live Search Input */}
          <div className="p-2 border-b border-border/40 bg-card/60 backdrop-blur">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-primary absolute left-2.5 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/60 rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary font-medium"
              />
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5 custom-scrollbar">
            {filteredOptions.length === 0 ? (
              <div className="py-6 px-3 text-center text-xs text-muted-foreground font-medium">
                Tidak ada pilihan ditemukan.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value)
                      setIsOpen(false)
                    }}
                    className={cn(
                      "w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between transition-colors",
                      isSelected
                        ? "bg-primary/10 text-primary font-bold border border-primary/20"
                        : "hover:bg-accent/60 text-foreground"
                    )}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate font-semibold">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="text-[10px] text-muted-foreground truncate">{opt.sublabel}</div>
                      )}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0 ml-1" />}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

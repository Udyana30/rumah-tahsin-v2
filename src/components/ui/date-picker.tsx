"use client"

import * as React from "react"
import * as Popover from "@radix-ui/react-popover"
import { CalendarDays, X, Clock } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { INDO_MONTHS_LONG } from "@/utils/date-utils"

// ─── Helpers & Constants ───────────────────────────────────────────────────

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"))

/** Safely parse "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm" */
function parseDateTime(str: string): { date: Date | undefined; time: string } {
  if (!str) return { date: undefined, time: "00:00" }
  const [datePart, timePart] = str.split(/[T ]/)
  const [y, m, d] = (datePart || "").split("-").map(Number)
  if (!y || !m || !d) return { date: undefined, time: "00:00" }
  const date = new Date(y, m - 1, d)
  const time = timePart ? timePart.slice(0, 5) : "00:00"
  return { date: isNaN(date.getTime()) ? undefined : date, time }
}

function formatValue(date: Date | undefined, time: string, showTime: boolean): string {
  if (!date) return ""
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  const ymd = `${y}-${m}-${d}`
  if (showTime) {
    const t = time || "00:00"
    return `${ymd}T${t}`
  }
  return ymd
}

function formatDisplay(date: Date | undefined, time: string, showTime: boolean): string {
  if (!date) return ""
  const d = date.getDate()
  const m = INDO_MONTHS_LONG[date.getMonth()]
  const y = date.getFullYear()
  if (showTime) {
    const t = time || "00:00"
    return `${d} ${m} ${y}, ${t}`
  }
  return `${d} ${m} ${y}`
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface DatePickerProps {
  /** Controlled value in "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm" format */
  value?: string
  /** Called with string format or "" when cleared */
  onChange?: (value: string) => void
  /** Placeholder text for the trigger button */
  placeholder?: string
  /** Disable the picker */
  disabled?: boolean
  /** Extra class for the trigger wrapper */
  className?: string
  /** Minimum selectable date (dates before this are disabled) */
  fromDate?: Date
  /** Maximum selectable date (dates after this are disabled) */
  toDate?: Date
  /** id for the trigger (accessibility) */
  id?: string
  /** Enable time selection (HH:mm) alongside date selection */
  showTime?: boolean
}

// ─── Component ───────────────────────────────────────────────────────────────

export function DatePicker({
  value = "",
  onChange,
  placeholder = "Pilih tanggal",
  disabled = false,
  className,
  fromDate,
  toDate,
  id,
  showTime = false,
}: DatePickerProps) {
  // Build a disabled matcher for react-day-picker
  const disabledMatcher = React.useMemo(() => {
    const matchers: ((date: Date) => boolean)[] = []
    if (fromDate) matchers.push((d) => d < fromDate)
    if (toDate) {
      const end = new Date(toDate)
      end.setHours(23, 59, 59, 999)
      matchers.push((d) => d > end)
    }
    if (matchers.length === 0) return undefined
    return (d: Date) => matchers.some((m) => m(d))
  }, [fromDate, toDate])

  const [open, setOpen] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState<"date" | "time">("date")

  const selectedHourRef = React.useRef<HTMLButtonElement | null>(null)
  const selectedMinuteRef = React.useRef<HTMLButtonElement | null>(null)

  // Reset to date view whenever popover is opened
  React.useEffect(() => {
    if (open) {
      setActiveTab("date")
    }
  }, [open])

  const { date: selectedDate, time: parsedTime } = React.useMemo(
    () => parseDateTime(value),
    [value]
  )

  const [timeState, setTimeState] = React.useState(parsedTime)

  React.useEffect(() => {
    setTimeState(parsedTime)
  }, [parsedTime])

  // Smooth scroll selected hour and minute into view when time tab is active
  React.useEffect(() => {
    if (activeTab === "time") {
      const timer = setTimeout(() => {
        selectedHourRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })
        selectedMinuteRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })
      }, 60)
      return () => clearTimeout(timer)
    }
  }, [activeTab])

  const handleSelectDay = (day: Date | undefined) => {
    if (!day) {
      onChange?.("")
      return
    }
    const val = formatValue(day, timeState || "00:00", showTime)
    onChange?.(val)
    if (!showTime) {
      setOpen(false)
    }
  }

  const handleTimeChange = (newTime: string) => {
    setTimeState(newTime)
    const baseDate = selectedDate || new Date()
    const val = formatValue(baseDate, newTime, true)
    onChange?.(val)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.("")
  }

  const displayValue = formatDisplay(selectedDate, timeState, showTime)
  const hasValue = !!selectedDate

  const currentHour = (timeState || "00:00").split(":")[0] || "00"
  const currentMinute = (timeState || "00:00").split(":")[1] || "00"

  return (
    <Popover.Root open={open} onOpenChange={disabled ? undefined : setOpen}>
      <Popover.Trigger asChild>
        {/* Trigger — styled to match existing Input component */}
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-label={displayValue || placeholder}
          aria-expanded={open}
          className={cn(
            // Base layout & sizing
            "group relative flex h-10 w-full items-center gap-2 rounded-xl",
            // Border + background
            "border border-border bg-input shadow-inset",
            // Text
            "pl-9 pr-9 text-xs font-semibold text-left",
            // Transition & focus ring
            "transition-all duration-200 outline-none",
            "focus-visible:ring-2 focus-visible:ring-ring/50",
            open && "ring-2 ring-ring/50",
            // Placeholder vs filled
            !hasValue && "text-muted-foreground",
            hasValue && "text-foreground",
            // Disabled
            "disabled:cursor-not-allowed disabled:opacity-50",
            "cursor-pointer select-none",
            className
          )}
        >
          {/* Calendar Icon */}
          <span
            className={cn(
              "absolute left-3 flex items-center pointer-events-none transition-colors duration-200",
              (open || hasValue) ? "text-primary" : "text-muted-foreground"
            )}
          >
            <CalendarDays className="w-4 h-4" />
          </span>

          {/* Display text */}
          <span className="flex-1 truncate">
            {displayValue || placeholder}
          </span>

          {/* Clear button */}
          {hasValue && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={handleClear}
              aria-label="Hapus tanggal"
              className={cn(
                "absolute right-2.5 flex items-center justify-center",
                "w-5 h-5 rounded-md transition-all duration-150",
                "text-muted-foreground hover:text-foreground hover:bg-muted",
                "opacity-0 group-hover:opacity-100 focus:opacity-100"
              )}
            >
              <X className="w-3 h-3" />
            </span>
          )}
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          avoidCollisions
          className={cn(
            // Z-index — above modals (z-50) & below ConfirmDialog (z-[100])
            "z-[60]",
            // Slightly enlarged responsive width
            "w-[315px] max-w-[calc(100vw-24px)]",
            // Glassmorphism card with rounded overflow clipping
            "overflow-hidden rounded-2xl border border-border/20 bg-card/95 shadow-2xl backdrop-blur-md",
            // Animation
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
            "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
            "data-[side=bottom]:slide-in-from-top-2",
            "data-[side=top]:slide-in-from-bottom-2",
            "duration-150"
          )}
        >
          {/* Header Tab Bar (Calendar vs Time view switcher) */}
          <div className="flex items-center justify-between px-3.5 pt-3 pb-2 border-b border-border/10">
            {showTime ? (
              <div className="flex items-center gap-1 bg-muted/50 p-0.5 rounded-xl border border-border/20">
                <button
                  type="button"
                  onClick={() => setActiveTab("date")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer",
                    activeTab === "date"
                      ? "bg-card text-primary shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <CalendarDays className="w-3 h-3" />
                  Tanggal
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("time")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer",
                    activeTab === "time"
                      ? "bg-card text-primary shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Clock className="w-3 h-3" />
                  Waktu {timeState ? `(${timeState})` : ""}
                </button>
              </div>
            ) : (
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground select-none">
                Pilih Tanggal
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                if (activeTab === "date") {
                  handleSelectDay(new Date())
                } else {
                  const now = new Date()
                  const hh = String(now.getHours()).padStart(2, "0")
                  const mm = String(now.getMinutes()).padStart(2, "0")
                  handleTimeChange(`${hh}:${mm}`)
                }
              }}
              className="text-[10px] font-bold text-primary hover:underline transition-colors cursor-pointer bg-transparent border-none outline-none"
            >
              {activeTab === "date" ? "Hari ini" : "Sekarang"}
            </button>
          </div>

          {/* Body Section */}
          {activeTab === "date" ? (
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleSelectDay}
              disabled={disabledMatcher}
              defaultMonth={selectedDate ?? new Date()}
              className="border-0 shadow-none rounded-none bg-transparent p-3 pt-2"
            />
          ) : (
            /* Custom Clean Dual-Column Time Picker (Jam & Menit) with Hidden Scrollbars */
            <div className="p-3.5 pb-4 w-full">
              <div className="grid grid-cols-2 gap-3 h-[280px]">
                {/* Jam Column */}
                <div className="flex flex-col border border-border/30 rounded-xl overflow-hidden bg-muted/20">
                  <div className="px-2 py-1.5 bg-muted/50 border-b border-border/20 text-[10px] font-black uppercase text-center text-muted-foreground tracking-wider shrink-0">
                    Jam
                  </div>
                  {/* Hidden Scrollbar Container */}
                  <div className="flex-1 overflow-y-auto p-1 space-y-1 select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {HOURS.map((h) => {
                      const isSelected = currentHour === h
                      return (
                        <button
                          key={h}
                          ref={isSelected ? selectedHourRef : null}
                          type="button"
                          onClick={() => handleTimeChange(`${h}:${currentMinute}`)}
                          className={cn(
                            "w-full py-1.5 text-xs font-bold font-mono rounded-lg transition-all cursor-pointer flex items-center justify-center",
                            isSelected
                              ? "bg-primary text-primary-foreground font-black shadow-xs"
                              : "text-foreground hover:bg-muted/80"
                          )}
                        >
                          {h}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Menit Column */}
                <div className="flex flex-col border border-border/30 rounded-xl overflow-hidden bg-muted/20">
                  <div className="px-2 py-1.5 bg-muted/50 border-b border-border/20 text-[10px] font-black uppercase text-center text-muted-foreground tracking-wider shrink-0">
                    Menit
                  </div>
                  {/* Hidden Scrollbar Container */}
                  <div className="flex-1 overflow-y-auto p-1 space-y-1 select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {MINUTES.map((m) => {
                      const isSelected = currentMinute === m
                      return (
                        <button
                          key={m}
                          ref={isSelected ? selectedMinuteRef : null}
                          type="button"
                          onClick={() => handleTimeChange(`${currentHour}:${m}`)}
                          className={cn(
                            "w-full py-1.5 text-xs font-bold font-mono rounded-lg transition-all cursor-pointer flex items-center justify-center",
                            isSelected
                              ? "bg-primary text-primary-foreground font-black shadow-xs"
                              : "text-foreground hover:bg-muted/80"
                          )}
                        >
                          {m}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

"use client"

import * as React from "react"
import { Clock } from "lucide-react"
import * as Popover from "@radix-ui/react-popover"
import { cn } from "@/lib/utils"

interface TimePickerProps {
  value: string // Format: "HH:MM"
  onChange: (val: string) => void
  disabled?: boolean
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"))

export function TimePicker({ value = "08:00", onChange, disabled }: TimePickerProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  const [hour, minute] = React.useMemo(() => {
    const parts = (value || "08:00").split(":")
    return [parts[0] || "08", parts[1] || "00"]
  }, [value])

  const handleHourClick = (h: string) => {
    onChange(`${h}:${minute}`)
  }

  const handleMinuteClick = (m: string) => {
    onChange(`${hour}:${m}`)
  }

  // Scroll active elements into view when opening
  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        const activeHour = containerRef.current?.querySelector("[data-active-hour='true']")
        const activeMinute = containerRef.current?.querySelector("[data-active-minute='true']")
        activeHour?.scrollIntoView({ block: "center", behavior: "auto" })
        activeMinute?.scrollIntoView({ block: "center", behavior: "auto" })
      }, 50)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="w-full">
      <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
        <Popover.Trigger asChild>
          <div className="relative w-full">
            <input
              type="text"
              readOnly
              value={value}
              disabled={disabled}
              className={cn(
                "peer flex h-9 w-full rounded-lg border border-border bg-input py-2 pl-9 pr-4 text-xs text-input-foreground shadow-inset placeholder:text-muted-foreground transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 font-semibold text-center select-none",
                isOpen && "ring-2 ring-ring/50"
              )}
            />
            <div className="absolute left-3 top-0 bottom-0 flex items-center justify-center text-muted-foreground pointer-events-none z-10">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            className="z-[9999] w-48 bg-card/95 backdrop-blur-md border border-border/15 rounded-2xl shadow-xl p-3 flex gap-3 h-52 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            side="bottom"
            align="center"
            sideOffset={6}
          >
            {/* Hour list */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="text-[9px] font-black tracking-wider text-muted-foreground text-center mb-1.5 uppercase select-none">
                Jam
              </div>
              <div className="flex-1 overflow-hidden">
                <style dangerouslySetInnerHTML={{__html: `
                  .no-scrollbar::-webkit-scrollbar { display: none; }
                  .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                `}} />
                <div className="no-scrollbar h-full overflow-y-auto space-y-1 pr-0.5 scroll-smooth">
                  {HOURS.map((h) => {
                    const isActive = h === hour
                    return (
                      <button
                        key={h}
                        type="button"
                        data-active-hour={isActive}
                        onClick={() => handleHourClick(h)}
                        className={cn(
                          "w-full py-1 text-xs font-semibold rounded-lg transition-all text-center cursor-pointer",
                          isActive 
                            ? "bg-primary text-primary-foreground font-black shadow-sm scale-105" 
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        {h}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Separator line */}
            <div className="w-[1px] bg-border/10 my-1 self-stretch" />

            {/* Minute list */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="text-[9px] font-black tracking-wider text-muted-foreground text-center mb-1.5 uppercase select-none">
                Menit
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="no-scrollbar h-full overflow-y-auto space-y-1 pr-0.5 scroll-smooth">
                  {MINUTES.map((m) => {
                    const isActive = m === minute
                    return (
                      <button
                        key={m}
                        type="button"
                        data-active-minute={isActive}
                        onClick={() => handleMinuteClick(m)}
                        className={cn(
                          "w-full py-1 text-xs font-semibold rounded-lg transition-all text-center cursor-pointer",
                          isActive 
                            ? "bg-primary text-primary-foreground font-black shadow-sm scale-105" 
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        {m}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}

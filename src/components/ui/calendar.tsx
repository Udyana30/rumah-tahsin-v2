import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"
import { cn } from "@/lib/utils"
import { INDO_MONTHS_SHORT } from "@/utils/date-utils"
import { buttonVariants } from "@/components/ui/button"

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  onSelect?: (...args: any[]) => void
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  onSelect,
  ...props
}: CalendarProps) {
  const [isDropdownMode, setIsDropdownMode] = React.useState(false)
  const [localMonth, setLocalMonth] = React.useState<Date>(new Date())

  const displayMonth = props.month || localMonth

  const handleMonthChange = (newMonth: Date) => {
    setLocalMonth(newMonth)
    if (props.onMonthChange) {
      props.onMonthChange(newMonth)
    }
  }

  const handleSelect = (...args: any[]) => {
    setIsDropdownMode(false)
    if (onSelect) {
      onSelect(...args)
    }
  }

  const [selectedYear, setSelectedYear] = React.useState(displayMonth.getFullYear())

  React.useEffect(() => {
    if (isDropdownMode) {
      setSelectedYear(displayMonth.getFullYear())
    }
  }, [isDropdownMode, displayMonth])

  if (isDropdownMode) {
    const months = INDO_MONTHS_SHORT

    return (
      <div className={cn("p-4 bg-background rounded-2xl shadow-outset border border-border/10 w-full max-w-full overflow-x-auto relative flex flex-col items-center", className)}>
        <div className="flex justify-between items-center w-full max-w-[280px] h-9 relative mb-4">
          <button
            type="button"
            onClick={() => setSelectedYear((y) => y - 1)}
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "h-7 w-7 rounded-full p-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 bg-background shadow-outset border border-border/10"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="text-sm font-bold text-foreground select-none">
            {selectedYear}
          </span>

          <button
            type="button"
            onClick={() => setSelectedYear((y) => y + 1)}
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "h-7 w-7 rounded-full p-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 bg-background shadow-outset border border-border/10"
            )}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 w-full max-w-[280px]">
          {months.map((monthName, index) => {
            const isCurrent = displayMonth.getMonth() === index && displayMonth.getFullYear() === selectedYear
            return (
              <button
                key={monthName}
                type="button"
                onClick={() => {
                  const newDate = new Date(displayMonth)
                  newDate.setFullYear(selectedYear)
                  newDate.setMonth(index)
                  handleMonthChange(newDate)
                  setIsDropdownMode(false)
                }}
                className={cn(
                  "h-10 text-xs font-bold rounded-lg transition-all active:scale-[0.95] flex items-center justify-center border cursor-pointer",
                  isCurrent
                    ? "bg-primary text-white border-primary/20 shadow-inset"
                    : "bg-input border border-border/10 text-foreground hover:shadow-inset hover:bg-accent/10"
                )}
              >
                {monthName}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsDropdownMode(false)}
          className="mt-4 text-xs font-semibold text-primary hover:underline bg-transparent border-none cursor-pointer py-1"
        >
          Kembali ke Kalender
        </button>
      </div>
    )
  }

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      month={displayMonth}
      onMonthChange={handleMonthChange}
      className={cn("p-4 bg-background rounded-2xl shadow-outset border border-border/10 w-full max-w-full overflow-x-auto relative", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 w-full justify-center",
        month: "space-y-4 w-full flex flex-col items-center relative",
        month_caption: "flex justify-center pt-1 relative items-center px-8 w-full max-w-[280px] h-9",
        caption_label: "text-sm font-bold text-foreground cursor-pointer hover:underline hover:text-primary transition-all select-none",
        nav: "absolute inset-x-0 !top-[15px] flex justify-between w-full max-w-[280px] mx-auto pointer-events-none z-10 px-2",
        button_previous: cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "h-7 w-7 rounded-full p-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 pointer-events-auto bg-background shadow-outset border border-border/10"
        ),
        button_next: cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "h-7 w-7 rounded-full p-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 pointer-events-auto bg-background shadow-outset border border-border/10"
        ),
        month_grid: "w-full max-w-[280px] border-collapse space-y-1",
        weekdays: "flex mt-2 justify-between w-full",
        weekday: "text-muted-foreground rounded-md w-9 font-bold text-[0.75rem] text-center uppercase tracking-wider",
        week: "flex w-full mt-2 justify-between",
        day: cn(
          "relative p-0 text-center text-sm focus-within:relative focus-within:z-20 [&:has([aria-selected])]:bg-accent/40 rounded-lg overflow-hidden flex-1 flex justify-center"
        ),
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 w-9 p-0 font-bold rounded-xl transition-colors hover:bg-muted hover:text-foreground active:scale-95 flex items-center justify-center aria-selected:!bg-primary aria-selected:!text-primary-foreground aria-selected:hover:!bg-primary/90 aria-selected:hover:!text-primary-foreground"
        ),
        selected: "!bg-primary !text-primary-foreground hover:!bg-primary/90 hover:!text-primary-foreground focus:!bg-primary focus:!text-primary-foreground shadow-md font-black",
        today: "border-2 border-primary text-primary font-black shadow-sm bg-primary/10 hover:bg-primary/20",
        outside: "text-muted-foreground/35 opacity-50 hover:opacity-100",
        disabled: "text-muted-foreground/20 opacity-20 pointer-events-none",
        range_start: "day-range-start",
        range_end: "day-range-end",
        range_middle: "aria-selected:bg-accent/40 aria-selected:text-accent-foreground",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClassName, ...chevronProps }) => {
          if (orientation === "left") {
            return <ChevronLeft className={cn("h-4 w-4", chevronClassName)} {...chevronProps} />
          }
          if (orientation === "right") {
            return <ChevronRight className={cn("h-4 w-4", chevronClassName)} {...chevronProps} />
          }
          return <span />
        },
        CaptionLabel: ({ children, ...captionLabelProps }) => {
          return (
            <button
              type="button"
              onClick={() => setIsDropdownMode(true)}
              className="text-sm font-bold text-foreground cursor-pointer hover:underline hover:text-primary transition-all select-none bg-transparent border-none outline-none py-1"
              {...captionLabelProps}
            >
              {children}
            </button>
          )
        }
      }}
      {...(props as any)}
      onSelect={handleSelect}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface PaginationProps {
  page: number
  total: number
  limit: number
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  limitOptions?: number[]
}

export function Pagination({
  page,
  total,
  limit,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 20, 30, 50, 100],
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit))

  const getPageNumbers = () => {
    const pages: (number | string)[] = []
    const range = 1
    const start = Math.max(1, page - range)
    const end = Math.min(totalPages, page + range)

    if (start > 1) {
      pages.push(1)
      if (start > 2) pages.push("...")
    }

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    if (end < totalPages) {
      if (end < totalPages - 1) pages.push("...")
      pages.push(totalPages)
    }

    return pages
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-2.5 px-4 border-t border-border/10 w-full select-none">
      {/* Left side: Limit Selector and total info */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold text-muted-foreground select-none">
          Tampilkan
        </span>
        <Select
          value={String(limit)}
          onValueChange={(val) => onLimitChange(Number(val))}
        >
          <SelectTrigger className="w-14 rounded-lg border-border/15 bg-card text-[11px] h-7.5 px-2 shadow-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-card border-border/15 text-[11px] min-w-[3.5rem] p-1">
            {limitOptions.map((opt) => (
              <SelectItem key={opt} value={String(opt)} className="text-[11px] py-1.5 pl-7 pr-2 rounded-md">
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-[11px] font-bold text-muted-foreground select-none ml-1">
          dari{" "}
          <span className="text-foreground font-black mx-1">{total}</span>{" "}
          data
        </span>
      </div>

      {/* Right side: Clickable Page Numbers with Chevron Left & Right */}
      <div className="flex items-center gap-1 select-none">
        <Button
          onClick={() => onPageChange(Math.max(1, page - 5))}
          disabled={page === 1}
          variant="outline"
          size="icon"
          className="rounded-lg border-border/15 bg-card hover:bg-foreground/5 h-7.5 w-7.5 shadow-sm disabled:opacity-30 active:scale-95 transition-all"
          title="Lompat mundur 5 halaman"
        >
          <ChevronsLeft className="w-3.5 h-3.5 text-rose-500" />
        </Button>

        <Button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          variant="outline"
          size="icon"
          className="rounded-lg border-border/15 bg-card hover:bg-foreground/5 h-7.5 w-7.5 shadow-sm disabled:opacity-30 active:scale-95 transition-all"
        >
          <ChevronLeft className="w-3.5 h-3.5 text-rose-500" />
        </Button>

        {getPageNumbers().map((p, idx) => {
          if (p === "...") {
            return (
              <span key={`ellipsis-${idx}`} className="text-[11px] text-muted-foreground px-1.5">
                ...
              </span>
            )
          }

          const pageNum = p as number
          const isActive = pageNum === page

          return (
            <Button
              key={`page-${pageNum}`}
              onClick={() => onPageChange(pageNum)}
              variant={isActive ? "default" : "outline"}
              size="sm"
              className={`h-7.5 w-7.5 rounded-lg text-[11px] font-bold transition-all active:scale-95 ${
                isActive
                  ? "bg-primary text-primary-foreground hover:bg-primary/95 shadow-sm"
                  : "border-border/15 bg-card hover:bg-foreground/5 text-foreground"
              }`}
            >
              {pageNum}
            </Button>
          )
        })}

        <Button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          variant="outline"
          size="icon"
          className="rounded-lg border-border/15 bg-card hover:bg-foreground/5 h-7.5 w-7.5 shadow-sm disabled:opacity-30 active:scale-95 transition-all"
        >
          <ChevronRight className="w-3.5 h-3.5 text-rose-500" />
        </Button>

        <Button
          onClick={() => onPageChange(Math.min(totalPages, page + 5))}
          disabled={page === totalPages}
          variant="outline"
          size="icon"
          className="rounded-lg border-border/15 bg-card hover:bg-foreground/5 h-7.5 w-7.5 shadow-sm disabled:opacity-30 active:scale-95 transition-all"
          title="Lompat maju 5 halaman"
        >
          <ChevronsRight className="w-3.5 h-3.5 text-rose-500" />
        </Button>
      </div>
    </div>
  )
}

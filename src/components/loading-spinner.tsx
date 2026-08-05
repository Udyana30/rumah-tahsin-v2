import { cn } from "@/lib/utils"

interface LoadingSpinnerProps {
  label?: string
  /** white = for dark/coloured backgrounds; default = uses theme colors */
  variant?: "default" | "white"
  size?: "sm" | "md" | "lg"
}

const sizes = {
  sm: { outer: "w-10 h-10", badge: "w-5 h-5", label: "text-[9px]" },
  md: { outer: "w-16 h-16", badge: "w-8 h-8", label: "text-xs" },
  lg: { outer: "w-24 h-24", badge: "w-12 h-12", label: "text-sm" },
}

export function LoadingSpinner({
  label = "Memuat...",
  variant = "default",
  size = "md",
}: LoadingSpinnerProps) {
  const isWhite = variant === "white"
  const s = sizes[size]

  const ring = isWhite
    ? { outer: "border-white/20", mid: "border-t-white border-r-white/40 border-b-transparent border-l-transparent", inner: "border-b-white/70 border-t-transparent border-l-transparent border-r-transparent" }
    : { outer: "border-primary/20", mid: "border-t-primary border-r-primary/40 border-b-transparent border-l-transparent", inner: "border-b-primary/60 border-t-transparent border-l-transparent border-r-transparent" }

  const orbitColor = isWhite ? "bg-white" : "bg-primary"
  const badgeBg = isWhite ? "bg-white/15 border-white/30" : "bg-primary/15 border-primary/25"
  const labelColor = isWhite ? "text-white/60" : "text-muted-foreground"
  const dotColor = isWhite ? "bg-white/60" : "bg-primary/60"

  return (
    <div className="flex flex-col items-center gap-4">
      <div className={cn("relative", s.outer)}>

        {/* Ring 1 — outer dashed, slow clockwise */}
        <div
          className={cn("absolute inset-0 rounded-full border-[1.5px] border-dashed", ring.outer)}
          style={{ animation: "spin 3s linear infinite" }}
        />

        {/* Orbiting dot on outer ring */}
        <div
          className="absolute inset-0"
          style={{ animation: "spin 3s linear infinite" }}
        >
          <div className={cn("absolute -top-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full", orbitColor)} />
        </div>

        {/* Ring 2 — mid, medium counter-clockwise */}
        <div
          className={cn("absolute rounded-full border-[2px]", ring.mid)}
          style={{
            inset: size === "sm" ? "5px" : size === "md" ? "7px" : "10px",
            animation: "spin 1.1s ease-in-out infinite",
          }}
        />

        {/* Ring 3 — inner arc, faster clockwise reverse */}
        <div
          className={cn("absolute rounded-full border-[2px]", ring.inner)}
          style={{
            inset: size === "sm" ? "11px" : size === "md" ? "16px" : "22px",
            animation: "spin 0.75s ease-in-out infinite reverse",
          }}
        />

        {/* Centre badge — logo RTA */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className={cn(
              "rounded-lg border overflow-hidden flex items-center justify-center p-1",
              s.badge, badgeBg,
            )}
            style={{ animation: "pulse 2s ease-in-out infinite" }}
          >
            <img
              src="/RTA.webp"
              alt="Logo RTA"
              draggable={false}
              className="w-full h-full object-contain select-none"
            />
          </div>
        </div>
      </div>

      {/* Label + sequential dot indicator */}
      {label && (
        <div className="flex flex-col items-center gap-1.5">
          <p className={cn("font-bold tracking-widest uppercase", s.label, labelColor)}>
            {label}
          </p>
          {/* Three sequentially pulsing dots */}
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={cn("w-1 h-1 rounded-full", dotColor)}
                style={{ animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

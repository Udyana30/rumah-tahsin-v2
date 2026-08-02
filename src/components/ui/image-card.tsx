"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Trash2, ImageOff, AlertCircle, ZoomIn, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { resolveImageUrl } from "@/lib/image-utils"

type ImageStatus = "loading" | "loaded" | "error"

export interface ImageCardProps {
  src: string
  alt: string
  width?: number | string
  height?: number | string
  className?: string
  onRemove?: () => void
  removing?: boolean
  onClick?: () => void
  timestamp?: string | number
  enablePreview?: boolean
  imageFit?: "cover" | "contain"
}

export function ImageCard({
  src,
  alt,
  width = 140,
  height = 190,
  className,
  onRemove,
  removing = false,
  onClick,
  timestamp,
  enablePreview = false,
  imageFit = "cover",
}: ImageCardProps) {
  const [status, setStatus] = React.useState<ImageStatus>("loading")
  const [isPreviewOpen, setIsPreviewOpen] = React.useState(false)
  const imgRef = React.useRef<HTMLImageElement>(null)

  const resolvedSrc = React.useMemo(() => resolveImageUrl(src, timestamp), [src, timestamp])

  React.useEffect(() => {
    setStatus("loading")
    if (imgRef.current) {
      if (imgRef.current.complete) {
        if (imgRef.current.naturalWidth > 0) {
          setStatus("loaded")
        } else {
          setStatus("error")
        }
      }
    }
  }, [resolvedSrc])

  const widthStyle = typeof width === "number" ? `${width}px` : width
  const heightStyle = typeof height === "number" ? `${height}px` : height

  const isClickable = Boolean(onClick || enablePreview)

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (status !== "loaded") return
    if (onClick) onClick()
    if (enablePreview) setIsPreviewOpen(true)
  }

  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <>
      <div
        className={cn(
          "relative rounded-xl border border-black/5 dark:border-white/5",
          "bg-[#e4e8f1] dark:bg-[#131722]",
          "shadow-[inset_1px_1px_2px_rgba(0,0,0,0.05)] dark:shadow-[inset_1px_1px_2px_rgba(0,0,0,0.3)]",
          "overflow-hidden group flex-shrink-0 flex items-center justify-center",
          isClickable && status === "loaded" && "cursor-pointer",
          className
        )}
        style={{ width: widthStyle, height: heightStyle }}
        onClick={handleClick}
      >
        {/* Loading Skeleton — visible only while image is loading */}
        {status === "loading" && (
          <div className="absolute inset-0 z-10">
            {/* Shimmer base */}
            <div className="w-full h-full bg-gradient-to-br from-[#e0e4ef] to-[#d4d8e8] dark:from-[#1a1f2e] dark:to-[#111520] animate-pulse" />
            {/* Shimmer sweep */}
            <div
              className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite]"
              style={{
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)",
              }}
            />
            {/* Centered icon placeholder */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 opacity-30">
              <div className="w-8 h-8 rounded-lg bg-current opacity-20" />
              <div className="w-12 h-1.5 rounded-full bg-current opacity-15" />
            </div>
          </div>
        )}

        {/* Error Placeholder — shown when image fails to load */}
        {status === "error" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 p-3 text-center">
            <div className="p-2.5 rounded-xl bg-muted/60 border border-border/30">
              <ImageOff className="w-5 h-5 text-muted-foreground/50" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider leading-none">
                Gambar tidak tersedia
              </p>
              <p className="text-[8px] text-muted-foreground/60 leading-tight">
                File mungkin telah dihapus
              </p>
            </div>
            <div className="absolute bottom-1.5 right-1.5">
              <AlertCircle className="w-3 h-3 text-amber-500/70" />
            </div>
          </div>
        )}

        {/* Actual Image — always rendered in DOM but invisible while loading/error */}
        {resolvedSrc && (
          <img
            ref={imgRef}
            key={resolvedSrc}
            src={resolvedSrc}
            alt={alt}
            className={cn(
              "w-full h-full transition-all duration-300",
              imageFit === "contain" ? "object-contain p-2" : "object-cover",
              "group-hover:scale-[1.02]",
              status === "loaded" ? "opacity-100" : "opacity-0 absolute inset-0"
            )}
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("error")}
          />
        )}

        {/* Hover Zoom Overlay Hint — shown when image is loaded and clickable */}
        {isClickable && status === "loaded" && (
          <div className="absolute inset-0 rounded-xl bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white pointer-events-none z-10">
            <ZoomIn className="w-5 h-5 drop-shadow-md" />
          </div>
        )}

        {/* Remove Button — only shown on hover when onRemove is provided */}
        {onRemove && status !== "loading" && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (!removing) onRemove()
            }}
            disabled={removing}
            className={cn(
              "absolute top-1.5 right-1.5 p-1.5 rounded-lg z-20",
              "bg-destructive text-white shadow-sm",
              "opacity-0 group-hover:opacity-100 transition-opacity",
              "hover:scale-105 active:scale-95 cursor-pointer",
              removing && "opacity-100 cursor-not-allowed"
            )}
            aria-label="Hapus gambar"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Built-in Fullscreen Modal Preview Overlay rendered via Portal directly into document.body */}
      {enablePreview && isPreviewOpen && resolvedSrc && mounted && createPortal(
        <div
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out transition-all duration-200 animate-in fade-in"
          onClick={(e) => {
            e.stopPropagation()
            setIsPreviewOpen(false)
          }}
        >
          <div
            className="relative max-w-3xl max-h-[90vh] bg-card p-2 rounded-2xl shadow-2xl border border-border overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setIsPreviewOpen(false)
              }}
              className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors shadow-lg cursor-pointer"
              aria-label="Tutup Pratinjau"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={resolvedSrc}
              alt={alt}
              className="max-w-full max-h-[82vh] object-contain rounded-xl"
            />
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
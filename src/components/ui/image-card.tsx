"use client"

import * as React from "react"
import { Trash2, ImageOff, AlertCircle, ZoomIn, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { resolveImageUrl, stripApiFilesPrefix } from "@/lib/image-utils"
import { ImagePreviewModal } from "./image-preview-modal"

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
  const sourceKey = `${src}|${timestamp ?? ""}`
  const [retryState, setRetryState] = React.useState<{ key: string; step: number; nonce: number }>({
    key: sourceKey,
    step: 0,
    nonce: 0,
  })
  const [loadState, setLoadState] = React.useState<{ url: string; status: ImageStatus } | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = React.useState(false)
  const imgRef = React.useRef<HTMLImageElement>(null)

  const retryStep = retryState.key === sourceKey ? retryState.step : 0
  const manualReloadNonce = retryState.key === sourceKey ? retryState.nonce : 0
  const effectiveTimestamp = manualReloadNonce > 0 ? `${timestamp || "r"}-${manualReloadNonce}` : timestamp

  const candidateUrls = React.useMemo(() => {
    const urls: string[] = []
    const primary = resolveImageUrl(src, { timestamp: effectiveTimestamp, width: 700 })
    if (primary) urls.push(primary)

    const rawCdn = resolveImageUrl(src, { timestamp: effectiveTimestamp, rawOriginal: true })
    if (rawCdn && !urls.includes(rawCdn)) urls.push(rawCdn)

    // Local proxy fallback if direct Cloudinary CDN is blocked/flaky on client ISP
    if (src && !src.startsWith("blob:") && !src.startsWith("data:") && !src.startsWith("http://") && !src.startsWith("https://")) {
      const cleanRel = stripApiFilesPrefix(src)
      if (cleanRel && !src.startsWith("/")) {
        const proxyUrl = `/api/files/${cleanRel}`
        if (!urls.includes(proxyUrl)) urls.push(proxyUrl)
      }
    }
    return urls
  }, [src, effectiveTimestamp])

  const resolvedSrc = candidateUrls[retryStep] || ""
  const resolvedPreviewSrc = React.useMemo(
    () => (enablePreview ? resolveImageUrl(src, { timestamp: effectiveTimestamp, width: 1400 }) : resolvedSrc),
    [enablePreview, src, effectiveTimestamp, resolvedSrc]
  )

  const status: ImageStatus = !resolvedSrc
    ? "error"
    : loadState?.url === resolvedSrc
      ? loadState.status
      : "loading"

  const handleImgRef = React.useCallback(
    (node: HTMLImageElement | null) => {
      imgRef.current = node
      if (node && resolvedSrc && node.complete && node.naturalWidth > 0) {
        setLoadState((prev) =>
          prev?.url === resolvedSrc && prev.status === "loaded"
            ? prev
            : { url: resolvedSrc, status: "loaded" }
        )
      }
    },
    [resolvedSrc]
  )

  const handleImageError = () => {
    if (retryStep + 1 < candidateUrls.length) {
      setRetryState({ key: sourceKey, step: retryStep + 1, nonce: manualReloadNonce })
    } else {
      setLoadState({ url: resolvedSrc, status: "error" })
    }
  }

  const handleManualRetry = (e: React.MouseEvent) => {
    e.stopPropagation()
    setLoadState(null)
    setRetryState({ key: sourceKey, step: 0, nonce: manualReloadNonce + 1 })
  }

  const widthStyle = typeof width === "number" ? `${width}px` : width
  const heightStyle = typeof height === "number" ? `${height}px` : height

  const isClickable = Boolean(onClick || enablePreview)

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (status !== "loaded") return
    if (onClick) onClick()
    if (enablePreview) setIsPreviewOpen(true)
  }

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
                Gambar gagal dimuat
              </p>
              <button
                type="button"
                onClick={handleManualRetry}
                className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[9px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>Muat Ulang</span>
              </button>
            </div>
            <div className="absolute bottom-1.5 right-1.5">
              <AlertCircle className="w-3 h-3 text-amber-500/70" />
            </div>
          </div>
        )}

        {/* Actual Image — always rendered in DOM but invisible while loading/error */}
        {resolvedSrc && (
          <img
            ref={handleImgRef}
            key={resolvedSrc}
            src={resolvedSrc}
            alt={alt}
            className={cn(
              "w-full h-full transition-all duration-300",
              imageFit === "contain" ? "object-contain p-2" : "object-cover",
              "group-hover:scale-[1.02]",
              status === "loaded" ? "opacity-100" : "opacity-0 absolute inset-0"
            )}
            onLoad={() => setLoadState({ url: resolvedSrc, status: "loaded" })}
            onError={handleImageError}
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

      {/* Built-in Fullscreen Modal Preview Overlay */}
      {enablePreview && (
        <ImagePreviewModal
          src={resolvedPreviewSrc}
          alt={alt}
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
        />
      )}
    </>
  )
}
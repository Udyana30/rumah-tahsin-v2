"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { ZoomIn, ZoomOut, RotateCcw, X, Move } from "lucide-react"
import { cn } from "@/lib/utils"

export interface ImagePreviewModalProps {
  src: string | null
  alt?: string
  isOpen: boolean
  onClose: () => void
}

export function ImagePreviewModal({
  src,
  alt = "Pratinjau Gambar",
  isOpen,
  onClose,
}: ImagePreviewModalProps) {
  const [scale, setScale] = React.useState(1)
  const [position, setPosition] = React.useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = React.useState(false)
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 })
  const [mounted, setMounted] = React.useState(false)

  const containerRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Lock body scroll when modal is open
  React.useEffect(() => {
    if (!isOpen) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [isOpen])

  // Reset zoom & position whenever modal opens/closes or src changes
  React.useEffect(() => {
    if (isOpen) {
      setScale(1)
      setPosition({ x: 0, y: 0 })
      setIsDragging(false)
    }
  }, [isOpen, src])

  const handleZoomIn = React.useCallback(() => {
    setScale((prev) => Math.min(prev + 0.35, 4))
  }, [])

  const handleZoomOut = React.useCallback(() => {
    setScale((prev) => {
      const next = Math.max(prev - 0.35, 1)
      if (next === 1) setPosition({ x: 0, y: 0 })
      return next
    })
  }, [])

  const handleResetZoom = React.useCallback(() => {
    setScale(1)
    setPosition({ x: 0, y: 0 })
  }, [])

  // Prevent background page scroll & browser zoom on wheel / pinch gestures (non-passive listener)
  React.useEffect(() => {
    if (!isOpen || !containerRef.current) return
    const el = containerRef.current

    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()

      // Supports normal wheel, Ctrl + wheel, and trackpad pinch-to-zoom (e.ctrlKey === true)
      const zoomFactor = e.ctrlKey ? 0.2 : 0.35
      const delta = e.deltaY

      if (delta < 0) {
        setScale((prev) => Math.min(prev + zoomFactor, 4))
      } else {
        setScale((prev) => {
          const next = Math.max(prev - zoomFactor, 1)
          if (next === 1) setPosition({ x: 0, y: 0 })
          return next
        })
      }
    }

    el.addEventListener("wheel", handleNativeWheel, { passive: false })
    return () => {
      el.removeEventListener("wheel", handleNativeWheel)
    }
  }, [isOpen])

  // Handle ESC key and Zoom hotkeys (+, -, 0)
  React.useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault()
        handleZoomIn()
      } else if (e.key === "-") {
        e.preventDefault()
        handleZoomOut()
      } else if (e.key === "0") {
        e.preventDefault()
        handleResetZoom()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, handleZoomIn, handleZoomOut, handleResetZoom, onClose])

  if (!isOpen || !src || !mounted) return null

  const handleDoubleClick = () => {
    if (scale > 1) {
      handleResetZoom()
    } else {
      setScale(2.2)
    }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return
    e.preventDefault()
    setIsDragging(true)
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || scale <= 1) return
    e.preventDefault()
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const percentage = Math.round(scale * 100)

  return createPortal(
    <div
      ref={containerRef}
      className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200"
      onClick={() => {
        if (scale === 1 && !isDragging) {
          onClose()
        }
      }}
      onMouseUp={handleMouseUp}
    >
      {/* Top Right Quick Close Button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 z-30 p-2.5 rounded-full bg-black/50 hover:bg-rose-600 text-white backdrop-blur-md border border-white/10 active:scale-95 transition-all shadow-xl cursor-pointer"
        title="Tutup (Esc)"
        aria-label="Tutup Pratinjau"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Image Stage Container */}
      <div
        className="relative max-w-5xl max-h-[78vh] flex items-center justify-center overflow-hidden rounded-2xl p-2 select-none"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <img
          src={src}
          alt={alt}
          onDoubleClick={handleDoubleClick}
          style={{
            transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
            transition: isDragging ? "none" : "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          className={cn(
            "max-w-full max-h-[74vh] object-contain rounded-xl shadow-2xl transition-shadow",
            scale > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
          )}
          draggable={false}
        />
      </div>

      {/* Glassmorphism Floating Bottom Controls Bar (Below Preview) */}
      <div
        className="absolute bottom-5 z-30 flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/70 dark:bg-slate-900/90 backdrop-blur-lg border border-white/15 text-white shadow-2xl animate-in slide-in-from-bottom-4 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Indicator Tooltip (When Zoomed In) */}
        {scale > 1 && (
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400 border-r border-white/20 pr-3 mr-1">
            <Move className="w-3.5 h-3.5" />
            <span>Geser gambar</span>
          </div>
        )}

        {/* Zoom Out Button */}
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={scale <= 1}
          className="p-2 rounded-xl hover:bg-white/15 active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer"
          title="Zoom Out (-)"
          aria-label="Zoom Out"
        >
          <ZoomOut className="w-4 h-4 text-white" />
        </button>

        {/* Zoom Level Indicator / Reset */}
        <button
          type="button"
          onClick={handleResetZoom}
          className="px-2.5 py-1 text-xs font-mono font-bold rounded-lg bg-white/10 hover:bg-white/20 text-emerald-400 transition-colors cursor-pointer"
          title="Klik untuk reset zoom (100%)"
        >
          {percentage}%
        </button>

        {/* Zoom In Button */}
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={scale >= 4}
          className="p-2 rounded-xl hover:bg-white/15 active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer"
          title="Zoom In (+)"
          aria-label="Zoom In"
        >
          <ZoomIn className="w-4 h-4 text-white" />
        </button>

        <div className="w-px h-5 bg-white/20 my-auto mx-1" />

        {/* Reset Zoom Button */}
        <button
          type="button"
          onClick={handleResetZoom}
          disabled={scale === 1 && position.x === 0 && position.y === 0}
          className="p-2 rounded-xl hover:bg-white/15 active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer"
          title="Reset Ukuran (0)"
          aria-label="Reset Zoom"
        >
          <RotateCcw className="w-4 h-4 text-slate-300" />
        </button>

        <div className="w-px h-5 bg-white/20 my-auto mx-1" />

        {/* Close Button inside Toolbar */}
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl bg-rose-500/80 hover:bg-rose-600 text-white active:scale-95 transition-all shadow-md cursor-pointer"
          title="Tutup (Esc)"
          aria-label="Tutup Pratinjau"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>,
    document.body
  )
}

"use client"

import * as React from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { motion, AnimatePresence } from "framer-motion"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { resolveFileUrl } from "../../enrollment.utils"

interface PamphletCarouselProps {
  images: string[]
  className?: string
  imageClassName?: string
  autoPlayInterval?: number
}

export function PamphletCarousel({
  images,
  className,
  imageClassName,
  autoPlayInterval = 4000
}: PamphletCarouselProps) {
  const [current, setCurrent] = React.useState(0)
  const [direction, setDirection] = React.useState(1)
  const [lightboxOpen, setLightboxOpen] = React.useState(false)
  const [isPaused, setIsPaused] = React.useState(false)

  const imageCount = images?.length ?? 0

  const slideNext = React.useCallback(() => {
    if (imageCount === 0) return
    setDirection(1)
    setCurrent((c) => (c === imageCount - 1 ? 0 : c + 1))
  }, [imageCount])

  const slidePrev = React.useCallback(() => {
    if (imageCount === 0) return
    setDirection(-1)
    setCurrent((c) => (c === 0 ? imageCount - 1 : c - 1))
  }, [imageCount])

  // Auto-play timer for seamless, modern auto-swipe
  React.useEffect(() => {
    if (imageCount <= 1 || isPaused || lightboxOpen) return
    const timer = setInterval(() => {
      slideNext()
    }, autoPlayInterval)
    return () => clearInterval(timer)
  }, [imageCount, isPaused, lightboxOpen, autoPlayInterval, slideNext])

  if (!images || images.length === 0) return null

  const src = resolveFileUrl(images[current], 900)
  const lightboxSrc = resolveFileUrl(images[current], 1600)

  // Variants for smooth, hardware-accelerated horizontal slide transitions
  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? "100%" : "-100%",
      opacity: 0.4,
      scale: 0.98
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1
    },
    exit: (dir: number) => ({
      x: dir < 0 ? "100%" : "-100%",
      opacity: 0.4,
      scale: 0.98
    })
  }

  return (
    <>
      {/* ── Pamphlet Card Container — optimized mobile width & padding ── */}
      <div
        className={cn(
          "relative rounded-2xl overflow-hidden bg-card border border-border/50 shadow-sm group select-none cursor-pointer p-2 sm:p-5 transition-all duration-300",
          className
        )}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        onClick={() => setLightboxOpen(true)}
        title="Klik untuk memperbesar pamflet"
      >
        {/* Enlarge Badge Indicator */}
        <div className="absolute top-4 right-4 z-20 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-bold flex items-center gap-1.5 opacity-85 group-hover:opacity-100 transition-opacity shadow-sm">
          <span>Perbesar</span>
        </div>

        {/* Swipeable Motion Container */}
        <div className="relative w-full flex items-center justify-center min-h-[340px] sm:min-h-[460px] overflow-hidden">
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={current}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 32 },
                opacity: { duration: 0.25 },
                scale: { duration: 0.25 }
              }}
              drag={images.length > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                const swipeThreshold = 35
                if (info.offset.x < -swipeThreshold) {
                  slideNext()
                } else if (info.offset.x > swipeThreshold) {
                  slidePrev()
                }
              }}
              className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
            >
              {src ? (
                <img
                  src={src}
                  alt={`Pamflet ${current + 1}`}
                  className={cn(
                    "w-full h-auto max-h-[78vh] sm:max-h-[620px] object-contain rounded-xl shadow-md pointer-events-none transition-transform duration-300 group-hover:scale-[1.01]",
                    imageClassName
                  )}
                  draggable={false}
                />
              ) : (
                <div className="w-full h-48 flex items-center justify-center text-muted-foreground text-sm font-semibold">
                  Gambar tidak tersedia
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dynamic Dots Indicator (Multi-image only) */}
        {images.length > 1 && (
          <div
            className="flex items-center justify-center gap-1.5 mt-3 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setDirection(i > current ? 1 : -1)
                  setCurrent(i)
                }}
                aria-label={`Gambar ${i + 1}`}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                  i === current
                    ? "w-6 bg-primary"
                    : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Lightbox Modal (Centered Full Preview) ───────────────────── */}
      <Dialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/90 z-[200] backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
          <Dialog.Content
            className="fixed inset-0 z-[201] flex flex-col items-center justify-center p-4 sm:p-6 outline-none"
            aria-describedby={undefined}
          >
            <Dialog.Title className="sr-only">Lihat Pamflet Penuh</Dialog.Title>

            {/* Close button */}
            <Dialog.Close
              className="fixed top-4 right-4 z-[202] p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-colors"
              aria-label="Tutup"
            >
              <X className="w-6 h-6" />
            </Dialog.Close>

            {/* Full-resolution centered image */}
            {lightboxSrc && (
              <div className="relative max-w-4xl max-h-[85vh] w-full flex items-center justify-center overflow-hidden">
                <img
                  src={lightboxSrc}
                  alt={`Pamflet ${current + 1} (penuh)`}
                  className="max-w-full max-h-[85vh] w-auto h-auto object-contain rounded-2xl shadow-2xl"
                  draggable={false}
                />
              </div>
            )}

            {/* Multi-image dot navigation inside lightbox */}
            {images.length > 1 && (
              <div className="flex gap-2 mt-4 z-[202]">
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setDirection(i > current ? 1 : -1)
                      setCurrent(i)
                    }}
                    className={cn(
                      "h-2 rounded-full transition-all duration-300",
                      i === current ? "w-6 bg-white" : "w-2 bg-white/40"
                    )}
                  />
                ))}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}

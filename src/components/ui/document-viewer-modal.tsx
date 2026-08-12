"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { ExternalLink, Download, FileText, Image as ImageIcon, X } from "lucide-react"

interface DocumentViewerModalProps {
  isOpen: boolean
  onClose: () => void
  fileUrl: string | null
  title?: string
  filename?: string
}

export function DocumentViewerModal({
  isOpen,
  onClose,
  fileUrl,
  title = "Pratinjau Berkas",
  filename = "Berkas Lampiran"
}: DocumentViewerModalProps) {
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => {
    setMounted(true)
  }, [])

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen || !fileUrl) return null

  // Clean URL and determine file extension
  const cleanUrl = fileUrl.split("?")[0]
  const ext = (cleanUrl.split(".").pop() || "").toLowerCase()
  const isPdf = ext === "pdf"
  const isImage = ["jpg", "jpeg", "png", "webp", "gif", "svg"].includes(ext)

  const content = (
    <div
      className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full max-h-[92vh] bg-[#f0f2f8] dark:bg-[#161b25] border border-white/20 dark:border-white/10 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 text-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3.5 mb-3 border-b border-border/15 shrink-0 select-none">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              {isPdf ? (
                <FileText className="w-5 h-5" />
              ) : isImage ? (
                <ImageIcon className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-foreground truncate leading-snug">
                {title}
              </h3>
              <p className="text-[11px] font-mono text-muted-foreground truncate" title={filename}>
                {filename} {isPdf && "• Dokumen PDF"} {isImage && "• Format Gambar"}
              </p>
            </div>
          </div>

          {/* Action Header Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-card hover:bg-muted text-foreground border border-border/30 shadow-xs transition-all cursor-pointer"
              title="Buka di Tab Baru"
            >
              <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="hidden sm:inline">Buka di Tab Baru</span>
            </a>

            <a
              href={fileUrl}
              download={filename}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-md transition-all cursor-pointer"
              title="Unduh Berkas"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-card hover:bg-destructive hover:text-destructive-foreground text-muted-foreground border border-border/30 shadow-xs transition-colors cursor-pointer ml-1"
              aria-label="Tutup Pratinjau"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Viewer Body */}
        <div className="flex-1 flex items-center justify-center min-h-[55vh] max-h-[75vh] overflow-hidden py-2 bg-card/60 rounded-2xl border border-border/15 shadow-inner">
          {isPdf ? (
            <iframe
              src={`${fileUrl}#toolbar=1`}
              title={filename}
              className="w-full h-full min-h-[60vh] max-h-[72vh] rounded-xl border-none"
            />
          ) : isImage ? (
            <img
              src={fileUrl}
              alt={filename}
              className="max-w-full max-h-[70vh] object-contain rounded-xl shadow-md border border-border/10"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="p-4 rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-outset">
                <FileText className="w-10 h-10" />
              </div>
              <p className="text-xs font-bold text-foreground max-w-sm">
                Format file ini ({ext ? ext.toUpperCase() : "BERKAS"}) tidak dapat dipratinjau secara langsung.
              </p>
              <a
                href={fileUrl}
                download={filename}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
              >
                <Download className="w-4 h-4" /> Unduh Berkas Ini
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  if (typeof window === "undefined") return null
  return createPortal(content, document.body)
}

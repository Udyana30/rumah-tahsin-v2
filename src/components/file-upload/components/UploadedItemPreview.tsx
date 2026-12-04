"use client"

import * as React from "react"
import { Check, RefreshCw, ZoomIn, FileText, Image as ImageIcon } from "lucide-react"

interface UploadedItemPreviewProps {
  file?: File
  previewUrl: string | null
  initialFilename?: string
  fieldLabel?: string
  formatBytes: (bytes: number) => string
  disabled?: boolean
  inputId?: string
  onOpenModal: () => void
  onReuploadClick: () => void
}

export function UploadedItemPreview({
  file,
  previewUrl,
  initialFilename,
  fieldLabel,
  formatBytes,
  disabled = false,
  inputId,
  onOpenModal,
  onReuploadClick
}: UploadedItemPreviewProps) {
  const [failedPreviewUrl, setFailedPreviewUrl] = React.useState<string | null>(null)
  const imgFailed = Boolean(previewUrl && failedPreviewUrl === previewUrl)
  const fileNameDisplay = file?.name || initialFilename || (previewUrl ? previewUrl.split("/").pop()?.split("?")[0] : "Berkas Terunggah")
  const isPdf =
    (file && file.type === "application/pdf") ||
    (fileNameDisplay && fileNameDisplay.toLowerCase().endsWith(".pdf")) ||
    (previewUrl && (previewUrl.toLowerCase().includes(".pdf") || previewUrl.includes("/raw/upload/")))

  const headerTitle = fieldLabel ? `${fieldLabel} Terpilih` : "Berkas Terpilih"

  return (
    <div className="w-full space-y-3 text-left animate-in fade-in duration-200 select-none">
      {/* Header Bar inside card */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3">
        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
          <Check className="w-4 h-4 shrink-0 text-emerald-500" />
          <span>{headerTitle}</span>
        </span>

        {!disabled && (
          inputId ? (
            <label
              htmlFor={inputId}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 active:scale-95 transition-all cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Ganti Berkas</span>
            </label>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onReuploadClick()
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 active:scale-95 transition-all cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Ganti Berkas</span>
            </button>
          )
        )}
      </div>

      {/* Main Content Row */}
      <div className="flex items-center gap-4">
        {/* Thumbnail Box */}
        {previewUrl ? (
          isPdf ? (
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex flex-col items-center justify-center gap-1 cursor-pointer hover:scale-105 transition-all shadow-xs group"
              onClick={(e) => {
                e.stopPropagation()
                onOpenModal()
              }}
              title="Klik untuk membuka dokumen PDF"
            >
              <FileText className="w-6 h-6 shrink-0 group-hover:scale-110 transition-transform" />
              <span className="text-[9px] font-black uppercase tracking-wider bg-rose-500 text-white px-1.5 py-0.2 rounded-full">
                PDF
              </span>
            </div>
          ) : !imgFailed ? (
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl overflow-hidden border border-border bg-muted relative group cursor-zoom-in shadow-xs"
              onClick={(e) => {
                e.stopPropagation()
                onOpenModal()
              }}
              title="Klik untuk memperbesar gambar"
            >
              <img
                src={previewUrl}
                alt={fileNameDisplay}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                onError={() => setFailedPreviewUrl(previewUrl)}
              />
              <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <ZoomIn className="w-4 h-4" />
              </div>
            </div>
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex flex-col items-center justify-center gap-1">
              <ImageIcon className="h-5 w-5" />
              <span className="text-[9px] font-bold uppercase tracking-wider">Siap</span>
            </div>
          )
        ) : (
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <ImageIcon className="h-6 w-6" />
          </div>
        )}

        {/* File Metadata Info */}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs sm:text-sm font-black text-foreground truncate max-w-[200px] sm:max-w-[340px]" title={fileNameDisplay}>
            {fileNameDisplay}
          </p>
          {file ? (
            <p className="text-[11px] font-mono text-muted-foreground">
              Ukuran: <span className="font-bold text-primary">{formatBytes(file.size)}</span>
            </p>
          ) : (
            <p className="text-[11px] font-mono text-muted-foreground">
              Status: <span className="font-bold text-emerald-600 dark:text-emerald-400">Tersimpan di Cloudinary</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

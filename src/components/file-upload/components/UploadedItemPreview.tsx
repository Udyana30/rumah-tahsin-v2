"use client"

import { CheckCircle2, RefreshCw, ZoomIn, Image as ImageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

interface UploadedItemPreviewProps {
  file?: File
  previewUrl: string | null
  initialFilename?: string
  formatBytes: (bytes: number) => string
  onOpenModal: () => void
  onReuploadClick: () => void
}

export function UploadedItemPreview({
  file,
  previewUrl,
  initialFilename,
  formatBytes,
  onOpenModal,
  onReuploadClick
}: UploadedItemPreviewProps) {
  const fileNameDisplay = file?.name || initialFilename || (previewUrl ? previewUrl.split("/").pop()?.split("?")[0] : "Gambar Barcode QRIS")

  return (
    <div className="flex flex-col items-center gap-3 py-1 animate-fade-in-up w-full">
      {/* Thumbnail Preview with Zoom Action */}
      {previewUrl ? (
        <div
          className="relative group cursor-zoom-in"
          onClick={(e) => {
            e.stopPropagation()
            onOpenModal()
          }}
          title="Klik untuk memperbesar gambar"
        >
          <img
            src={previewUrl}
            alt={fileNameDisplay}
            className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-2xl border-2 border-primary/40 shadow-md transition-all duration-200 group-hover:scale-105 group-hover:brightness-90"
          />
          <div className="absolute inset-0 rounded-2xl bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-[10px] font-bold">
            <ZoomIn className="w-4 h-4" />
          </div>
          <div className="absolute -top-2 -right-2 bg-emerald-500 text-white rounded-full p-1 shadow-md">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-outset">
          <ImageIcon className="h-8 w-8" />
        </div>
      )}

      {/* File Info */}
      <div className="flex flex-col items-center gap-1">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
          <CheckCircle2 className="w-3 h-3" /> Berhasil Dimuat
        </span>
        <p className="text-xs font-bold text-foreground truncate max-w-[240px] sm:max-w-[320px]" title={fileNameDisplay}>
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

      {/* Tombol Upload Ulang / Ganti Berkas */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-1 rounded-xl text-xs font-bold gap-1.5 border-primary/30 hover:border-primary text-primary hover:bg-primary/10 cursor-pointer shadow-xs transition-all"
        onClick={(e) => {
          e.stopPropagation()
          onReuploadClick()
        }}
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Upload Ulang Berkas
      </Button>
    </div>
  )
}

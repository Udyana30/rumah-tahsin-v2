"use client"

import * as React from "react"
import { CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Progress } from "@/components/ui/progress"
import { FileUploadProps } from "./file-upload.types"
import { useFileUpload } from "./useFileUpload"
import { FileDropzonePlaceholder } from "./components/FileDropzonePlaceholder"
import { UploadedItemPreview } from "./components/UploadedItemPreview"
import { FileUploadList } from "./components/FileUploadList"
import { FilePreviewModal } from "./components/FilePreviewModal"

export type { FileUploadProps }

export function FileUpload({
  className,
  accept = "image/png, image/jpeg, image/jpg, image/webp",
  maxSizeMB = 10,
  maxSizeKB = 250,
  autoCompress = true,
  multiple = true,
  loading = false,
  showProgress = true,
  hideFileList = false,
  placeholder,
  description,
  dropzoneClassName,
  labelClassName,
  descriptionClassName,
  initialUrl,
  initialFilename,
  disabled = false,
  fieldLabel,
  resetKey,
  onFilesSelected,
  ...props
}: FileUploadProps) {
  const inputId = React.useId()
  const {
    dragActive,
    files,
    previewUrl,
    isModalOpen,
    setIsModalOpen,
    uploadProgress,
    uploading,
    isCompressing,
    uploadComplete,
    fileInputRef,
    handleDrag,
    handleDrop,
    handleChange,
    removeFile,
    onButtonClick
  } = useFileUpload({
    accept,
    maxSizeMB,
    maxSizeKB,
    autoCompress,
    multiple,
    loading: loading || disabled,
    showProgress,
    initialUrl,
    resetKey,
    onFilesSelected
  })

  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i]
  }

  const hasUploadedFile = (files.length > 0 || !!previewUrl) && !multiple
  const isBlocked = loading || disabled || isCompressing

  return (
    <div className={cn("relative flex flex-col gap-4 w-full", className)} {...props}>
      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        className="sr-only"
        multiple={multiple}
        accept={accept}
        onChange={handleChange}
        disabled={isBlocked}
      />
      
      {/* Drop Zone / Preview Card Container (Native label for reliable mobile & WebView trigger) */}
      {hasUploadedFile ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={cn(
            "border border-emerald-500/40 bg-card rounded-2xl p-4 sm:p-5 shadow-xs transition-all w-full text-left min-h-0 cursor-default",
            dragActive ? "border-primary bg-input/80 scale-[1.01]" : "hover:border-emerald-500/60",
            isBlocked && "opacity-60 cursor-not-allowed",
            dropzoneClassName
          )}
        >
          <UploadedItemPreview
            file={files[0]}
            previewUrl={previewUrl}
            initialFilename={initialFilename}
            fieldLabel={fieldLabel}
            formatBytes={formatBytes}
            disabled={isBlocked}
            inputId={inputId}
            onOpenModal={() => setIsModalOpen(true)}
            onReuploadClick={onButtonClick}
          />
        </div>
      ) : (
        <label
          htmlFor={isBlocked ? undefined : inputId}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={cn(
            "border-2 border-dashed border-border/80 bg-input/40 shadow-inset rounded-2xl p-6 flex flex-col items-center justify-center transition-all duration-200 text-center select-none min-h-[245px]",
            dragActive ? "border-primary bg-input/80 scale-[1.01]" : "hover:bg-input/60 cursor-pointer",
            isBlocked && "opacity-60 cursor-not-allowed",
            dropzoneClassName
          )}
        >
          <FileDropzonePlaceholder
            loading={loading}
            isCompressing={isCompressing}
            placeholder={placeholder}
            description={description}
            maxSizeKB={maxSizeKB}
            labelClassName={labelClassName}
            descriptionClassName={descriptionClassName}
          />
        </label>
      )}

      {/* Progress & Uploading State */}
      {showProgress && uploading && (
        <div className="p-4 rounded-2xl bg-background border border-border/20 shadow-outset flex flex-col gap-2.5 animate-fade-in-up">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-muted-foreground flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
              Memproses berkas gambar...
            </span>
            <span className="font-bold text-primary">{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} />
        </div>
      )}

      {/* Upload Complete Success Alert */}
      {showProgress && uploadComplete && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 shadow-inset flex items-center gap-2.5 text-xs font-semibold animate-fade-in-up">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Gambar siap diunggah (terkompresi optimal)!</span>
        </div>
      )}

      {/* Multiple Files List */}
      {!hideFileList && multiple && files.length > 0 && (
        <FileUploadList
          files={files}
          formatBytes={formatBytes}
          onRemoveFile={removeFile}
        />
      )}

      {/* Full Image Preview Responsive Modal */}
      <FilePreviewModal
        isOpen={isModalOpen}
        previewUrl={previewUrl}
        file={files[0] || null}
        formatBytes={formatBytes}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  )
}

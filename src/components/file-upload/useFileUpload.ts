"use client"

import * as React from "react"
import { toast } from "sonner"
import { FileUploadProps } from "./file-upload.types"
import { compressImageFile, ensureImageFileExtension } from "@/lib/image-compressor"

export function useFileUpload({
  accept = "image/png, image/jpeg, image/jpg, image/webp",
  maxSizeMB = 10,
  maxSizeKB = 250,
  autoCompress = true,
  multiple = true,
  loading = false,
  showProgress = true,
  initialUrl,
  resetKey,
  onFilesSelected
}: FileUploadProps) {
  const [dragActive, setDragActive] = React.useState(false)
  const [files, setFiles] = React.useState<File[]>([])
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(initialUrl || null)
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [uploadProgress, setUploadProgress] = React.useState(0)
  const [uploading, setUploading] = React.useState(false)
  const [isCompressing, setIsCompressing] = React.useState(false)
  const [uploadComplete, setUploadComplete] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const uploadIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null)

  React.useEffect(() => {
    return () => {
      if (uploadIntervalRef.current) {
        clearInterval(uploadIntervalRef.current)
      }
    }
  }, [])

  // Reset internal selection state when parent switches entity (e.g., student/payment reset)
  React.useEffect(() => {
    if (resetKey === undefined) return
    setFiles([])
    setUploadComplete(false)
    setUploadProgress(0)
    setUploading(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [resetKey])

  // Generate object URL safely for thumbnail preview or use initialUrl
  React.useEffect(() => {
    if (files.length > 0) {
      const url = URL.createObjectURL(files[0])
      setPreviewUrl(url)
      return () => URL.revokeObjectURL(url)
    } else if (initialUrl) {
      setPreviewUrl(initialUrl)
    } else {
      setPreviewUrl(null)
    }
  }, [files, initialUrl])

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const validateAndAddFiles = async (newFiles: FileList | null) => {
    if (!newFiles) return
    const targetMaxBytes = maxSizeKB * 1024
    const validFiles: File[] = []
    
    setIsCompressing(true)

    try {
      for (let i = 0; i < newFiles.length; i++) {
        const file = newFiles[i]
        const lowerName = file.name.toLowerCase()
        const ext = lowerName.includes(".") ? lowerName.split(".").pop() || "" : ""
        const imageExtensions = ["jpg", "jpeg", "png", "webp", "gif", "heic", "heif", "jfif", "bmp"]

        const isPdfAllowed = accept ? (accept.includes("pdf") || accept.includes("application/pdf")) : false
        const isImageByMime = file.type.startsWith("image/")
        // Android file managers / iOS share sheets sometimes omit MIME type (file.type === "")
        const isImageByExt = !file.type && imageExtensions.includes(ext)
        const isValidPdf = isPdfAllowed && (file.type === "application/pdf" || lowerName.endsWith(".pdf"))
        const isValidType = isImageByMime || isImageByExt || isValidPdf
        if (!isValidType) {
          toast.error(`Format berkas ${file.name} tidak sesuai. Hanya ${isPdfAllowed ? "gambar (JPG, PNG, WebP) atau berkas PDF" : "gambar (JPG, PNG, WebP)"} yang diperbolehkan.`)
          continue
        }

        const sizeInMB = file.size / (1024 * 1024)
        if (sizeInMB > maxSizeMB) {
          toast.error(`Ukuran berkas ${file.name} melebihi batas maksimal ${maxSizeMB}MB.`)
          continue
        }

        // Perform auto-compression if autoCompress is true & size > targetMaxBytes
        let processedFile = file
        if (autoCompress && file.size > targetMaxBytes) {
          processedFile = await compressImageFile(file, targetMaxBytes)
        }
        processedFile = ensureImageFileExtension(processedFile)

        validFiles.push(processedFile)
      }

      if (validFiles.length > 0) {
        const updatedFiles = multiple ? [...files, ...validFiles] : [validFiles[0]]
        setFiles(updatedFiles)
        if (onFilesSelected) {
          onFilesSelected(updatedFiles)
        }
        if (showProgress) {
          simulateUpload()
        }
      }
    } finally {
      setIsCompressing(false)
    }
  }

  const simulateUpload = () => {
    if (uploadIntervalRef.current) {
      clearInterval(uploadIntervalRef.current)
    }
    setUploading(true)
    setUploadComplete(false)
    setUploadProgress(0)
    
    uploadIntervalRef.current = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          if (uploadIntervalRef.current) {
            clearInterval(uploadIntervalRef.current)
            uploadIntervalRef.current = null
          }
          setUploading(false)
          setUploadComplete(true)
          return 100
        }
        return prev + 15
      })
    }, 150)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndAddFiles(e.dataTransfer.files)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      validateAndAddFiles(e.target.files)
    }
    e.target.value = ""
  }

  const removeFile = (index: number) => {
    const updatedFiles = files.filter((_, i) => i !== index)
    setFiles(updatedFiles)
    if (updatedFiles.length === 0) {
      setUploadComplete(false)
      setUploadProgress(0)
    }
    if (onFilesSelected) {
      onFilesSelected(updatedFiles)
    }
  }

  const onButtonClick = () => {
    if (loading || isCompressing) return
    fileInputRef.current?.click()
  }

  return {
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
  }
}

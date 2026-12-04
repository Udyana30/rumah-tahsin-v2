import * as React from "react"

export interface FileUploadProps extends React.HTMLAttributes<HTMLDivElement> {
  accept?: string
  maxSizeMB?: number
  maxSizeKB?: number
  autoCompress?: boolean
  multiple?: boolean
  loading?: boolean
  showProgress?: boolean
  hideFileList?: boolean
  placeholder?: React.ReactNode
  description?: React.ReactNode
  dropzoneClassName?: string
  labelClassName?: string
  descriptionClassName?: string
  initialUrl?: string | null
  initialFilename?: string
  disabled?: boolean
  fieldLabel?: string
  resetKey?: string | number
  onFilesSelected?: (files: File[]) => void
}

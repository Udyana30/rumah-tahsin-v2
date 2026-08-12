"use client"

import * as React from "react"
import type { FormFieldSchema } from "@/features/class/types"
import { Input, NumberInput } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { Check, Upload } from "lucide-react"
import { FileUpload } from "@/components/ui/file-upload"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { resolveImageUrl } from "@/lib/image-utils"

import { uploadFormAttachment } from "../../services/enrollment.api"

interface DynamicFormFieldProps {
  field: FormFieldSchema
  value: unknown
  onChange: (value: unknown) => void
  disabled?: boolean
  kelasNama?: string
  pendaftarId?: string | null
  allFormData?: Record<string, unknown>
  onUploadingChange?: (isUploading: boolean) => void
}

function FieldLabel({ field }: { field: FormFieldSchema }) {
  return (
    <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
      {field.label}
      {field.required && <span className="text-destructive ml-0.5">*</span>}
    </Label>
  )
}

export function DynamicFormField({
  field,
  value,
  onChange,
  disabled = false,
  kelasNama,
  pendaftarId,
  allFormData,
  onUploadingChange,
}: DynamicFormFieldProps) {
  const [isUploading, setIsUploading] = React.useState(false)
  const normType = field.type === ("select" as any) ? "dropdown" : field.type

  // Multi-tier value resolution:
  // 1. Direct value passed by parent
  // 2. Lookup by slugified field label (e.g., f_upload_ktp or upload_ktp)
  // 3. Lookup by label text
  const valToUse = React.useMemo(() => {
    if (value !== undefined && value !== null && value !== "") return value
    if (!allFormData || typeof allFormData !== "object") return undefined

    const labelSlug = field.label
      ? field.label.toLowerCase().trim().replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "")
      : ""

    const candidateKeys = [
      field.id,
      labelSlug ? `f_${labelSlug}` : "",
      labelSlug,
      field.label,
      field.label?.toLowerCase()
    ].filter(Boolean)

    for (const key of candidateKeys) {
      if (allFormData[key] !== undefined && allFormData[key] !== null && allFormData[key] !== "") {
        return allFormData[key]
      }
    }
    return undefined
  }, [value, allFormData, field.id, field.label])
  const optionsList: string[] = Array.isArray(field.options)
    ? field.options
    : typeof field.options === "string"
    ? (() => {
        try {
          return JSON.parse(field.options)
        } catch {
          return []
        }
      })()
    : []

  // ── text ──────────────────────────────────────────────────────────────────
  if (normType === "text" || normType === ("short_text" as any) || normType === ("string" as any)) {
    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <Input
          data-testid={`field-${field.id}`}
          value={String(valToUse ?? "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          disabled={disabled}
          className="rounded-xl h-10"
        />
      </div>
    )
  }

  // ── number ────────────────────────────────────────────────────────────────
  if (normType === "number" || normType === ("numeric" as any)) {
    const rawVal = valToUse === undefined || valToUse === null ? "" : String(valToUse)
    const numVal = parseInt(rawVal, 10) || 0

    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <NumberInput
          data-testid={`field-${field.id}`}
          value={numVal}
          onChange={(val) => onChange(val)}
          placeholder={field.placeholder}
          disabled={disabled}
          min={0}
          className="rounded-xl h-10"
        />
      </div>
    )
  }

  // ── textarea ──────────────────────────────────────────────────────────────
  if (normType === "textarea" || normType === ("long_text" as any)) {
    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <Textarea
          data-testid={`field-${field.id}`}
          value={String(valToUse ?? "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          disabled={disabled}
          rows={3}
          className="rounded-xl resize-none"
        />
      </div>
    )
  }

  // ── dropdown / select ─────────────────────────────────────────────────────
  if (normType === "dropdown") {
    const dropdownOptions = optionsList.map((opt) => ({ value: opt, label: opt }))
    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <SearchableSelect
          options={dropdownOptions}
          value={String(valToUse ?? "")}
          onValueChange={(val: string) => onChange(val)}
          disabled={disabled}
          placeholder="Pilih opsi..."
          searchPlaceholder={`Cari ${field.label}...`}
          threshold={15}
        />
      </div>
    )
  }

  // ── radio ─────────────────────────────────────────────────────────────────
  if (normType === "radio") {
    return (
      <div className="space-y-2">
        <FieldLabel field={field} />
        <RadioGroup
          data-testid={`field-${field.id}`}
          value={String(valToUse ?? "")}
          onValueChange={onChange}
          disabled={disabled}
          className="flex flex-wrap gap-3 pt-1"
        >
          {optionsList.map((opt) => (
            <div key={opt} className="flex items-center gap-2">
              <RadioGroupItem
                value={opt}
                id={`${field.id}-${opt}`}
                className="border-primary text-primary"
              />
              <Label
                htmlFor={`${field.id}-${opt}`}
                className="text-sm font-normal cursor-pointer"
              >
                {opt}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    )
  }

  // ── checkbox ──────────────────────────────────────────────────────────────
  if (normType === "checkbox") {
    const arr = Array.isArray(valToUse) ? (valToUse as string[]) : []
    return (
      <div className="space-y-2">
        <FieldLabel field={field} />
        <div
          data-testid={`field-${field.id}`}
          className="flex flex-col gap-2 pt-1"
        >
          {optionsList.map((opt) => (
            <div key={opt} className="flex items-center gap-2.5">
              <Checkbox
                id={`${field.id}-${opt}`}
                checked={arr.includes(opt)}
                onCheckedChange={(checked) =>
                  onChange(
                    checked
                      ? [...arr, opt]
                      : arr.filter((x) => x !== opt)
                  )
                }
                disabled={disabled}
                className="border-primary data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <Label
                htmlFor={`${field.id}-${opt}`}
                className="text-sm font-normal cursor-pointer"
              >
                {opt}
              </Label>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── file / image ──────────────────────────────────────────────────────────
  if (normType === "file" || normType === ("image" as any) || normType === ("upload" as any) || normType === ("pdf" as any)) {
    let filePath = ""
    let fileName = ""
    let localPreviewUrl = ""

    if (typeof valToUse === "object" && valToUse !== null) {
      const obj = valToUse as { filename?: string; path?: string; url?: string; name?: string; previewUrl?: string; isDraft?: boolean }
      if (obj.isDraft && obj.previewUrl) {
        localPreviewUrl = obj.previewUrl
        fileName = obj.filename || obj.name || ""
      } else {
        filePath = obj.path || obj.url || ""
        fileName = obj.filename || obj.name || ""
      }
    } else if (typeof valToUse === "string" && valToUse.trim()) {
      const trimmed = valToUse.trim()
      if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
          const parsed = JSON.parse(trimmed)
          if (typeof parsed === "object" && parsed !== null) {
            filePath = parsed.path || parsed.url || ""
            fileName = parsed.filename || parsed.name || ""
          }
        } catch {}
      }
      if (!filePath) {
        filePath = trimmed
        fileName = trimmed.split("/").pop() || "Berkas Terunggah"
      }
    }

    const initialUrl = localPreviewUrl || (filePath ? resolveImageUrl(filePath) : undefined)
    const initialFilename = fileName || (filePath ? filePath.split("/").pop() : undefined)

    const handleFilesSelected = (files: File[]) => {
      const file = files[0]
      if (!file) return
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Ukuran file maksimal 5MB")
        return
      }

      const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined
      onChange({
        file,
        filename: file.name,
        previewUrl,
        isDraft: true,
      })
      toast.success(`Berkas '${file.name}' berhasil dipilih`)
    }

    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <FileUpload
          accept="image/png, image/jpeg, image/jpg, image/webp, application/pdf"
          autoCompress={true}
          maxSizeKB={500}
          maxSizeMB={5}
          multiple={false}
          loading={isUploading || disabled}
          showProgress={false}
          initialUrl={initialUrl}
          initialFilename={initialFilename}
          fieldLabel={field.label}
          placeholder={
            field.placeholder ? (
              <span className="text-foreground">{field.placeholder}</span>
            ) : (
              <>Tarik & Lepas berkas Anda di sini, atau <span className="text-primary hover:underline font-bold">Pilih Berkas</span></>
            )
          }
          description="Format yang didukung: Khusus gambar (JPG, PNG, WebP) atau PDF • Maksimal 5MB"
          onFilesSelected={handleFilesSelected}
        />
      </div>
    )
  }

  // ── Fallback untuk tipe lain (mencegah field tersembunyi/hilang) ────────────
  return (
    <div className="space-y-1.5">
      <FieldLabel field={field} />
      <Input
        data-testid={`field-${field.id}`}
        value={String(value ?? "")}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder || `Isi ${field.label}...`}
        disabled={disabled}
        className="rounded-xl h-10"
      />
    </div>
  )
}

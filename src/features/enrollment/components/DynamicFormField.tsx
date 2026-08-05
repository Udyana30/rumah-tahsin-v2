"use client"

import * as React from "react"
import type { FormFieldSchema } from "@/features/class/types"
import { Input, NumberInput } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { Check, Upload } from "lucide-react"
import { SearchableSelect } from "@/components/ui/searchable-select"

interface DynamicFormFieldProps {
  field: FormFieldSchema
  value: unknown
  onChange: (value: unknown) => void
  disabled?: boolean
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
}: DynamicFormFieldProps) {
  const normType = field.type === ("select" as any) ? "dropdown" : field.type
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
          value={String(value ?? "")}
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
    const rawVal = value === undefined || value === null ? "" : String(value)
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
          value={String(value ?? "")}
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
          value={String(value ?? "")}
          onValueChange={(val) => onChange(val)}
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
          value={String(value ?? "")}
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
    const arr = Array.isArray(value) ? (value as string[]) : []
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
  if (normType === "file" || normType === ("image" as any) || normType === ("upload" as any)) {
    const uploadedFile = value as { filename?: string; path?: string } | null
    const accept = "image/*,.pdf,application/*"

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Ukuran file maksimal 5MB")
        return
      }
      const fd = new FormData()
      fd.append("file", file)
      try {
        const res = await fetch("/api/portal/upload", { method: "POST", body: fd })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail ?? "Gagal mengunggah")
        onChange({ filename: file.name, path: data.path })
        toast.success(`${file.name} berhasil diunggah`)
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Gagal mengunggah file")
      }
    }

    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <label
          className={cn(
            "flex items-center gap-3 border-2 border-dashed rounded-xl px-4 py-3 cursor-pointer transition-all duration-200",
            uploadedFile?.filename
              ? "border-emerald-300 bg-emerald-50/30 dark:bg-emerald-900/10"
              : "border-border hover:border-primary/50 hover:bg-primary/5"
          )}
        >
          <input
            type="file"
            accept={accept}
            data-testid={`field-${field.id}`}
            onChange={handleFileChange}
            disabled={disabled}
            className="hidden"
          />
          {uploadedFile?.filename ? (
            <>
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4 text-emerald-600" />
              </div>
              <span className="text-sm text-emerald-700 dark:text-emerald-400 font-medium truncate">
                {uploadedFile.filename}
              </span>
            </>
          ) : (
            <>
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4 text-muted-foreground" />
              </div>
              <span className="text-sm text-muted-foreground">
                {field.placeholder ?? "Klik untuk memilih berkas"}
              </span>
            </>
          )}
        </label>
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

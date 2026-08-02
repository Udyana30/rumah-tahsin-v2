"use client"

/**
 * DynamicFormField — SRP component that renders a single form field based on
 * the FormFieldSchema configured on the Class tab (admin side).
 *
 * Supports: text, textarea, number, dropdown, radio, checkbox, file, image
 * Uses global design-system components for 100% visual consistency.
 */

import * as React from "react"
import type { FormFieldSchema } from "@/features/class/types"
import { Input } from "@/components/ui/input"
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
  // ── text ──────────────────────────────────────────────────────────────────
  if (field.type === "text") {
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
  if (field.type === "number") {
    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <Input
          type="number"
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

  // ── textarea ──────────────────────────────────────────────────────────────
  if (field.type === "textarea") {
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

  // ── dropdown ──────────────────────────────────────────────────────────────
  if (field.type === "dropdown") {
    return (
      <div className="space-y-1.5">
        <FieldLabel field={field} />
        <Select
          value={String(value ?? "")}
          onValueChange={onChange}
          disabled={disabled}
        >
          <SelectTrigger
            data-testid={`field-${field.id}`}
            className="rounded-xl h-10"
          >
            <SelectValue placeholder="Pilih opsi..." />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }

  // ── radio ─────────────────────────────────────────────────────────────────
  if (field.type === "radio") {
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
          {(field.options ?? []).map((opt) => (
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
  if (field.type === "checkbox") {
    const arr = Array.isArray(value) ? (value as string[]) : []
    return (
      <div className="space-y-2">
        <FieldLabel field={field} />
        <div
          data-testid={`field-${field.id}`}
          className="flex flex-col gap-2 pt-1"
        >
          {(field.options ?? []).map((opt) => (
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

  // ── file ──────────────────────────────────────────────────────────────────
  if (field.type === "file") {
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

  return null
}
